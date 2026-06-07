import type { CoverageStatus, Customer, CustomerStatus, PaymentStatus } from '@/data/customers'

export type CustomerFilterKey = 'all' | 'service-due' | 'amc-expiring' | 'warranty-expiring' | 'payment-due'

export type CustomerSortKey = 'smart' | 'name' | 'nextService' | 'lastService' | 'paymentStatus'

const filterStatusMap: Record<Exclude<CustomerFilterKey, 'all'>, CustomerStatus> = {
  'service-due': 'Service Due',
  'amc-expiring': 'AMC Expiring',
  'warranty-expiring': 'Warranty Expiring',
  'payment-due': 'Payment Due',
}

const paymentSortOrder: Record<PaymentStatus, number> = {
  Overdue: 0,
  Partial: 1,
  Pending: 2,
  Paid: 3,
}

export function getCustomerStatusFromFilter(filter: CustomerFilterKey) {
  return filter === 'all' ? 'All' : filterStatusMap[filter]
}

export function getFilterFromCustomerStatus(status: CustomerStatus): CustomerFilterKey {
  if (status === 'Service Due') {
    return 'service-due'
  }

  if (status === 'AMC Expiring') {
    return 'amc-expiring'
  }

  if (status === 'Warranty Expiring') {
    return 'warranty-expiring'
  }

  if (status === 'Payment Due') {
    return 'payment-due'
  }

  return 'all'
}

export function getTodayInputDate() {
  return new Date().toISOString().slice(0, 10)
}

export function calculateNextServiceDate(lastServiceDate: string) {
  if (!lastServiceDate) {
    return ''
  }

  const date = new Date(`${lastServiceDate}T00:00:00`)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  date.setMonth(date.getMonth() + 1)
  return date.toISOString().slice(0, 10)
}

export function calculateCustomerStatus({
  nextService,
  amcStatus,
  warrantyStatus,
  paymentStatus,
}: {
  nextService: string
  amcStatus: CoverageStatus
  warrantyStatus: CoverageStatus
  paymentStatus: PaymentStatus
}): CustomerStatus {
  if (paymentStatus === 'Overdue') {
    return 'Payment Due'
  }

  if (isTodayOrPast(nextService)) {
    return 'Service Due'
  }

  if (amcStatus === 'Expiring Soon' || amcStatus === 'Expired') {
    return 'AMC Expiring'
  }

  if (warrantyStatus === 'Expiring Soon' || warrantyStatus === 'Expired') {
    return 'Warranty Expiring'
  }

  return 'Active'
}

export function sortCustomersByServiceDue(customers: Customer[], sortKey: CustomerSortKey) {
  return [...customers].sort((first, second) => {
    if (sortKey === 'name') {
      return first.name.localeCompare(second.name)
    }

    if (sortKey === 'nextService') {
      return getDateValue(first.nextService) - getDateValue(second.nextService)
    }

    if (sortKey === 'lastService') {
      return getDateValue(first.lastService) - getDateValue(second.lastService)
    }

    if (sortKey === 'paymentStatus') {
      return paymentSortOrder[first.paymentStatus] - paymentSortOrder[second.paymentStatus]
    }

    return getSmartSortRank(first) - getSmartSortRank(second)
  })
}

export function normalizePhoneForWhatsApp(phone: string) {
  const digits = phone.replace(/\D/g, '')

  if (digits.length === 10) {
    return `91${digits}`
  }

  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`
  }

  return digits
}

export function isWithinDateRange(value: unknown, from: string, to: string, label = 'date') {
  if (!from && !to) {
    return true
  }

  const customerDate = normalizeToDate(value)
  const fromDate = from ? normalizeToDate(from) : null
  const toDate = to ? normalizeToDate(to) : null

  if (!customerDate) {
    console.log(`[${label} filter]`, {
      customerDate: value,
      fromDate,
      toDate,
      result: false,
    })
    return false
  }

  const customerTime = startOfDay(customerDate).getTime()
  const fromTime = fromDate ? startOfDay(fromDate).getTime() : Number.NEGATIVE_INFINITY
  const toTime = toDate ? startOfDay(toDate).getTime() : Number.POSITIVE_INFINITY
  const result = customerTime >= fromTime && customerTime <= toTime

  console.log(`[${label} filter]`, {
    customerDate: startOfDay(customerDate),
    fromDate: fromDate ? startOfDay(fromDate) : null,
    toDate: toDate ? startOfDay(toDate) : null,
    result,
  })

  return result
}

function getSmartSortRank(customer: Customer) {
  if (isTodayOrPast(customer.nextService)) {
    return 0
  }

  if (customer.paymentStatus === 'Overdue') {
    return 2
  }

  if (customer.nextService) {
    return 1 + getDateDayValue(customer.nextService) / 100000000000000
  }

  return 4
}

function isTodayOrPast(value: string) {
  const dateValue = getDateDayValue(value)

  if (!Number.isFinite(dateValue)) {
    return false
  }

  return dateValue <= getDateDayValue(getTodayInputDate())
}

function getDateValue(value: string) {
  return getDateDayValue(value)
}

function getDateDayValue(value: unknown) {
  const date = normalizeToDate(value)

  if (!date) {
    return Number.NaN
  }

  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
}

function normalizeToDate(value: unknown) {
  if (!value) {
    return null
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }

  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    const timestampDate = value.toDate()
    return timestampDate instanceof Date && !Number.isNaN(timestampDate.getTime()) ? timestampDate : null
  }

  if (
    typeof value === 'object' &&
    'seconds' in value &&
    typeof value.seconds === 'number'
  ) {
    const timestampDate = new Date(value.seconds * 1000)
    return Number.isNaN(timestampDate.getTime()) ? null : timestampDate
  }

  if (typeof value !== 'string') {
    return null
  }

  const text = value.trim()

  if (!text) {
    return null
  }

  const yyyyMmDdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)

  if (yyyyMmDdMatch) {
    return buildDate(
      Number(yyyyMmDdMatch[1]),
      Number(yyyyMmDdMatch[2]),
      Number(yyyyMmDdMatch[3]),
    )
  }

  const ddMmYyyyMatch = /^(\d{2})-(\d{2})-(\d{4})$/.exec(text)

  if (ddMmYyyyMatch) {
    return buildDate(
      Number(ddMmYyyyMatch[3]),
      Number(ddMmYyyyMatch[2]),
      Number(ddMmYyyyMatch[1]),
    )
  }

  const parsedDate = new Date(text)
  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate
}

function buildDate(year: number, month: number, day: number) {
  const date = new Date(year, month - 1, day)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }

  return date
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}
