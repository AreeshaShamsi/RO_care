import { type FormEvent, type MouseEvent, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import {
  CalendarClock,
  CheckCircle2,
  Download,
  SlidersHorizontal,
  IndianRupee,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
  UserCheck,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

import { ActionMenu } from '@/components/ui/ActionMenu'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Popup } from '@/components/ui/popup'
import type { CoverageStatus, Customer, CustomerStatus, PaymentStatus } from '@/data/customers'
import type { Technician } from '@/data/technicians'
import {
  calculateCustomerStatus,
  calculateNextServiceDate,
  getCustomerStatusFromFilter,
  getTodayInputDate,
  isWithinDateRange,
  normalizePhoneForWhatsApp,
  sortCustomersByServiceDue,
  type CustomerFilterKey,
  type CustomerSortKey,
} from '@/lib/customerHelpers'
import { cn } from '@/lib/utils'
import {
  createCustomer,
  deleteCustomer,
  getCustomers,
  updateCustomer,
  type CustomerData,
} from '@/services/customerService'
import { createServiceTimeline } from '@/services/serviceTimelineService'
import { getTechnicians } from '@/services/technicianService'

const coverageOptions: CoverageStatus[] = ['Active', 'Expiring Soon', 'Expired', 'Not Available']
const paymentOptions: PaymentStatus[] = ['Paid', 'Pending', 'Partial', 'Overdue']
const filterChips: Array<{ key: CustomerFilterKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'service-due', label: 'Service Due' },
  { key: 'amc-expiring', label: 'AMC Expiring' },
  { key: 'warranty-expiring', label: 'Warranty Expiring' },
  { key: 'payment-due', label: 'Payment Due' },
]
const roUnitOptions = [
  'Aquaguard RO Max',
  'Kent Supreme',
  'Pureit Copper+',
  'Livpure Smart',
  'AO Smith Z8',
  'Other',
]
const sortOptions: Array<{ value: CustomerSortKey; label: string }> = [
  { value: 'smart', label: 'Service Priority' },
  { value: 'name', label: 'Customer Name' },
  { value: 'nextService', label: 'Next Service Date' },
  { value: 'lastService', label: 'Last Service Date' },
  { value: 'paymentStatus', label: 'Payment Status' },
]
const customerTableHeaders = [
  '',
  'Customer',
  'Phone',
  'Area',
  'RO Unit',
  'Next Service',
  'Status',
  'Payment',
  'Actions',
]
const customerExportHeaders = [
  'Customer ID',
  'Name',
  'Phone',
  'Area',
  'RO Unit',
  'Last Service',
  'Next Service',
  'Technician',
  'AMC Status',
  'AMC Expiry Date',
  'Warranty Status',
  'Warranty Expiry Date',
  'Payment Status',
  'Payment Due Date',
  'Due Amount',
  'Status',
]

type DateRangeKey = 'nextService' | 'lastService' | 'amcExpiryDate' | 'warrantyExpiryDate' | 'paymentDueDate'
type DateRanges = Record<DateRangeKey, { from: string; to: string }>

const emptyDateRanges: DateRanges = {
  nextService: { from: '', to: '' },
  lastService: { from: '', to: '' },
  amcExpiryDate: { from: '', to: '' },
  warrantyExpiryDate: { from: '', to: '' },
  paymentDueDate: { from: '', to: '' },
}

function escapeCsvValue(value: string | number) {
  const text = String(value)
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

function downloadCsv(filename: string, rows: string[][]) {
  const csvContent = rows.map((row) => row.map(escapeCsvValue).join(',')).join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function Customers() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialFilter = searchParams.get('filter') as CustomerFilterKey | null
  const [customers, setCustomers] = useState<Customer[]>([])
  const [technicians, setTechnicians] = useState<Technician[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<CustomerFilterKey>(() =>
    initialFilter && filterChips.some((chip) => chip.key === initialFilter) ? initialFilter : 'all',
  )
  const [technicianFilter, setTechnicianFilter] = useState('All')
  const [areaFilter, setAreaFilter] = useState('All')
  const [sortKey, setSortKey] = useState<CustomerSortKey>('smart')
  const [dateRanges, setDateRanges] = useState<DateRanges>(emptyDateRanges)
  const [draftDateRanges, setDraftDateRanges] = useState<DateRanges>(emptyDateRanges)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false)
  const [isAdvancedFiltersOpen, setIsAdvancedFiltersOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null)

  useEffect(() => {
    let isMounted = true

    Promise.all([getCustomers(), getTechnicians()])
      .then(([loadedCustomers, loadedTechnicians]) => {
        if (isMounted) {
          setCustomers(loadedCustomers.map(normalizeCustomerStatus))
          setTechnicians(loadedTechnicians)
        }
      })
      .catch((error: unknown) => {
        toast.error('Could not load customers')
        console.error(error)
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  const selectedCustomer = editingCustomer
  const isCustomerFormOpen = isAddCustomerOpen || selectedCustomer !== null

  const areaOptions = useMemo(
    () => ['All', ...Array.from(new Set(customers.map((customer) => customer.area).filter(Boolean))).sort()],
    [customers],
  )
  const technicianOptions = useMemo(() => {
    console.log('Raw technician data', technicians)

    const generatedOptions = buildTechnicianOptions(technicians, customers)

    console.log('Generated technician dropdown options', generatedOptions)
    console.log('Final rendered technician options', ['All', ...generatedOptions])

    return ['All', ...generatedOptions]
  }, [customers, technicians])

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase()
    const expectedStatus = getCustomerStatusFromFilter(activeFilter)
    const filtered = customers.filter((customer) => {
      const matchesStatus = expectedStatus === 'All' || customer.status === expectedStatus
      const matchesSearch =
        query.length === 0 ||
        [customer.name, customer.phone, customer.area, customer.roUnit, customer.id]
          .join(' ')
          .toLowerCase()
          .includes(query)
      const matchesTechnician =
        technicianFilter === 'All' ||
        getTechnicianOptionKey(customer.technician, technicians) === getTechnicianOptionKey(technicianFilter, technicians)
      const matchesArea = areaFilter === 'All' || customer.area === areaFilter
      const matchesDates =
        isWithinDateRange(customer.nextService, dateRanges.nextService.from, dateRanges.nextService.to, 'Next Service') &&
        isWithinDateRange(customer.lastService, dateRanges.lastService.from, dateRanges.lastService.to, 'Last Service') &&
        isWithinDateRange(customer.amcExpiryDate, dateRanges.amcExpiryDate.from, dateRanges.amcExpiryDate.to, 'AMC Expiry') &&
        isWithinDateRange(customer.warrantyExpiryDate, dateRanges.warrantyExpiryDate.from, dateRanges.warrantyExpiryDate.to, 'Warranty Expiry') &&
        isWithinDateRange(customer.paymentDueDate, dateRanges.paymentDueDate.from, dateRanges.paymentDueDate.to, 'Payment Due')

      return matchesStatus && matchesSearch && matchesTechnician && matchesArea && matchesDates
    })

    return sortCustomersByServiceDue(filtered, sortKey)
  }, [activeFilter, areaFilter, customers, dateRanges, search, sortKey, technicianFilter, technicians])

  const totalDue = customers.reduce((sum, customer) => sum + customer.dueAmount, 0)
  const serviceDue = customers.filter((customer) => customer.status === 'Service Due').length
  const amcExpiring = customers.filter((customer) => customer.status === 'AMC Expiring').length
  const paymentDue = customers.filter((customer) => customer.status === 'Payment Due').length

  const closeCustomerForm = () => {
    setIsAddCustomerOpen(false)
    setEditingCustomer(null)
  }

  const handleFilterChange = (filter: CustomerFilterKey) => {
    setActiveFilter(filter)

    if (filter === 'all') {
      setDateRanges(emptyDateRanges)
      setDraftDateRanges(emptyDateRanges)
    }

    setSearchParams(filter === 'all' ? {} : { filter })
  }

  const handleSaveCustomer = async (customerData: CustomerData) => {
    const status = calculateCustomerStatus(customerData)
    const dataWithStatus = { ...customerData, status }

    try {
      setIsSaving(true)

      if (selectedCustomer) {
        await updateCustomer(selectedCustomer.id, dataWithStatus)
        setCustomers((currentCustomers) =>
          currentCustomers.map((customer) =>
            customer.id === selectedCustomer.id ? { ...customer, ...dataWithStatus } : customer,
          ),
        )
        toast.success('Customer updated successfully')
      } else {
        const customerId = await createCustomer(dataWithStatus)
        setCustomers((currentCustomers) => [...currentCustomers, { id: customerId, ...dataWithStatus }])
        toast.success('Customer created successfully')
      }

      closeCustomerForm()
    } catch (error) {
      toast.error(selectedCustomer ? 'Could not update customer' : 'Could not create customer')
      console.error(error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteCustomer = async (customer: Customer) => {
    const confirmed = window.confirm(`Delete ${customer.name}? This cannot be undone.`)
    if (!confirmed) return

    try {
      await deleteCustomer(customer.id)
      setCustomers((currentCustomers) => currentCustomers.filter((item) => item.id !== customer.id))
      setSelectedIds((currentIds) => currentIds.filter((id) => id !== customer.id))
      toast.success('Customer deleted successfully')
    } catch (error) {
      toast.error('Could not delete customer')
      console.error(error)
    }
  }

  const handleMarkAsServiced = async (customer: Customer) => {
    const today = getTodayInputDate()
    const nextService = calculateNextServiceDate(today)
    const updatedCustomer = {
      ...customer,
      lastService: today,
      nextService,
      status: calculateCustomerStatus({ ...customer, nextService }),
    }

    try {
      await updateCustomer(customer.id, updatedCustomer)
      await createServiceTimeline(customer.id, {
        date: today,
        title: 'Regular service completed',
        technician: customer.technician,
        notes: 'Marked as serviced from customer table',
        amount: customer.dueAmount || 0,
      })
      setCustomers((currentCustomers) =>
        currentCustomers.map((item) => (item.id === customer.id ? updatedCustomer : item)),
      )
      toast.success('Customer marked as serviced')
    } catch (error) {
      toast.error('Could not mark customer as serviced')
      console.error(error)
    }
  }

  const handleExportCustomers = (mode: 'filtered' | 'selected' | 'all') => {
    const exportCustomers =
      mode === 'all'
        ? customers
        : mode === 'selected'
          ? filteredCustomers.filter((customer) => selectedIds.includes(customer.id))
          : filteredCustomers

    if (exportCustomers.length === 0) {
      toast.info('No customers to export')
      return
    }

    downloadCsv('customers.csv', [customerExportHeaders, ...exportCustomers.map(getCustomerExportRow)])
    toast.success('Customers exported successfully')
  }

  const toggleSelectedCustomer = (customerId: string) => {
    setSelectedIds((currentIds) =>
      currentIds.includes(customerId)
        ? currentIds.filter((id) => id !== customerId)
        : [...currentIds, customerId],
    )
  }

  const toggleAllFiltered = () => {
    const filteredIds = filteredCustomers.map((customer) => customer.id)
    const allSelected = filteredIds.length > 0 && filteredIds.every((id) => selectedIds.includes(id))
    setSelectedIds((currentIds) =>
      allSelected
        ? currentIds.filter((id) => !filteredIds.includes(id))
        : Array.from(new Set([...currentIds, ...filteredIds])),
    )
  }

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal text-foreground sm:text-[28px]">
            Customers
          </h1>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <details className="relative">
            <summary className="list-none">
              <Button type="button" variant="outline" className="w-full sm:w-auto">
                <Download size={16} strokeWidth={1.75} />
                Export
              </Button>
            </summary>
            <div className="absolute right-0 z-20 mt-2 w-44 rounded-md border bg-card p-1 shadow-lg">
              <MenuButton label="Filtered customers" onClick={() => handleExportCustomers('filtered')} />
              <MenuButton label="Selected rows" onClick={() => handleExportCustomers('selected')} />
              <MenuButton label="All customers" onClick={() => handleExportCustomers('all')} />
            </div>
          </details>
          <Button type="button" className="w-full sm:w-auto" onClick={() => setIsAddCustomerOpen(true)}>
            <Plus size={16} strokeWidth={1.75} />
            Add Customer
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <SummaryCard title="Total Customers" value={customers.length.toString()} icon={Users} />
        <SummaryCard title="Service Due" value={serviceDue.toString()} icon={Wrench} tone="primary" />
        <SummaryCard title="AMC Expiring" value={amcExpiring.toString()} icon={ShieldCheck} tone="warning" />
        <SummaryCard title="Payment Due" value={`${paymentDue} / Rs. ${totalDue}`} icon={IndianRupee} tone="secondary" />
      </section>

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-[15px] font-medium">Customer List</CardTitle>
              <p className="mt-2 text-sm text-muted-foreground">
                Showing {filteredCustomers.length} of {customers.length} customers
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="relative block sm:w-[300px]">
                <Search
                  size={17}
                  strokeWidth={1.75}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search customer, phone, area, RO, technician"
                  className="h-9 w-full rounded-md border bg-card pl-10 pr-9 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                    aria-label="Clear search"
                  >
                    <X size={14} strokeWidth={1.75} />
                  </button>
                ) : null}
              </label>
              <SelectField label="Technician" value={technicianFilter} onChange={setTechnicianFilter} options={technicianOptions} />
              <SelectField label="Area" value={areaFilter} onChange={setAreaFilter} options={areaOptions} />
              <SelectField
                label="Sort"
                value={sortKey}
                onChange={(value) => setSortKey(value as CustomerSortKey)}
                options={sortOptions.map((option) => option.value)}
                labels={Object.fromEntries(sortOptions.map((option) => [option.value, option.label]))}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setDraftDateRanges(dateRanges)
                  setIsAdvancedFiltersOpen(true)
                }}
              >
                <SlidersHorizontal size={15} strokeWidth={1.75} />
                Advanced Filters
              </Button>
            </div>
          </div>

          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {filterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => handleFilterChange(chip.key)}
                className={cn(
                  'h-7 shrink-0 rounded-md border px-2.5 text-[11px] font-semibold transition-colors',
                  activeFilter === chip.key ? 'border-primary bg-[#fff1f3] text-primary shadow-sm' : 'bg-card text-muted-foreground hover:bg-muted',
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid min-h-[220px] place-items-center rounded-md border bg-muted/35 px-4 text-center">
              <p className="font-semibold text-foreground">Loading customers...</p>
            </div>
          ) : filteredCustomers.length > 0 ? (
            <>
              <CustomersTable
                customers={filteredCustomers}
                selectedIds={selectedIds}
                onToggleSelected={toggleSelectedCustomer}
                onToggleAll={toggleAllFiltered}
                onViewCustomer={setViewingCustomer}
                onEditCustomer={setEditingCustomer}
                onDeleteCustomer={(customer) => void handleDeleteCustomer(customer)}
                onMarkAsServiced={(customer) => void handleMarkAsServiced(customer)}
              />
              <CustomersCards
                customers={filteredCustomers}
                onViewCustomer={setViewingCustomer}
                onEditCustomer={setEditingCustomer}
                onDeleteCustomer={(customer) => void handleDeleteCustomer(customer)}
                onMarkAsServiced={(customer) => void handleMarkAsServiced(customer)}
              />
            </>
          ) : (
            <div className="grid min-h-[220px] place-items-center rounded-md border bg-muted/35 px-4 text-center">
              <div>
                <p className="font-semibold text-foreground">No customers found</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Try another name, phone number, area, or filter.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Popup
        open={isCustomerFormOpen}
        title={selectedCustomer ? 'Edit Customer' : 'Add Customer'}
        description="Enter customer, RO, service, AMC, warranty, and payment details."
        onClose={closeCustomerForm}
        footer={
          <>
            <Button type="button" variant="outline" onClick={closeCustomerForm} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" form="customer-form" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Customer'}
            </Button>
          </>
        }
      >
        <CustomerForm
          key={selectedCustomer?.id ?? 'new-customer'}
          customer={selectedCustomer}
          technicians={technicians}
          onSubmit={(data) => void handleSaveCustomer(data)}
        />
      </Popup>

      <Popup
        open={viewingCustomer !== null}
        title="Customer Details"
        onClose={() => setViewingCustomer(null)}
      >
        {viewingCustomer ? <CustomerDetails customer={viewingCustomer} /> : null}
      </Popup>

      <Popup
        open={isAdvancedFiltersOpen}
        title="Advanced Filters"
        description="Filter customers by service, AMC, warranty, and payment dates."
        onClose={() => setIsAdvancedFiltersOpen(false)}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setDraftDateRanges(emptyDateRanges)}>
              Reset Filters
            </Button>
            <Button
              type="button"
              onClick={() => {
                setDateRanges(draftDateRanges)
                setIsAdvancedFiltersOpen(false)
              }}
            >
              Apply Filters
            </Button>
          </>
        }
      >
        <DateRangeFilters dateRanges={draftDateRanges} setDateRanges={setDraftDateRanges} />
      </Popup>
    </div>
  )
}

function normalizeCustomerStatus(customer: Customer): Customer {
  return {
    ...customer,
    status: calculateCustomerStatus(customer),
  }
}

function buildTechnicianOptions(technicians: Technician[], customers: Customer[]) {
  const optionMap = new Map<string, string>()

  technicians.forEach((technician) => {
    if (!technician.name) {
      return
    }

    optionMap.set(technician.id, getTechnicianLabel(technician))
  })

  customers.forEach((customer) => {
    const technicianValue = customer.technician.trim()

    if (!technicianValue) {
      return
    }

    const technicianKey = getTechnicianOptionKey(technicianValue, technicians)

    if (!optionMap.has(technicianKey)) {
      optionMap.set(technicianKey, technicianValue)
    }
  })

  return Array.from(optionMap.values()).sort((first, second) => first.localeCompare(second))
}

function getTechnicianLabel(technician: Technician) {
  return technician.name
}

function getTechnicianOptionKey(value: string, technicians: Technician[]) {
  const trimmedValue = value.trim()
  const codeMatch = /\((TECH-\d+)\)|\b(TECH-\d+)\b/i.exec(trimmedValue)
  const code = (codeMatch?.[1] ?? codeMatch?.[2])?.toUpperCase()

  if (code) {
    return code
  }

  const normalizedName = normalizeTechnicianName(trimmedValue)
  const matchingTechnician = technicians.find(
    (technician) => normalizeTechnicianName(technician.name) === normalizedName,
  )

  return matchingTechnician?.id ?? normalizedName
}

function normalizeTechnicianName(value: string) {
  return value
    .replace(/\(TECH-\d+\)/gi, '')
    .trim()
    .toLowerCase()
}

function getCustomerExportRow(customer: Customer) {
  return [
    customer.id,
    customer.name,
    customer.phone,
    customer.area,
    customer.roUnit,
    customer.lastService,
    customer.nextService,
    customer.technician,
    customer.amcStatus,
    customer.amcExpiryDate,
    customer.warrantyStatus,
    customer.warrantyExpiryDate,
    customer.paymentStatus,
    customer.paymentDueDate,
    customer.dueAmount.toString(),
    customer.status,
  ]
}

type SummaryCardProps = {
  title: string
  value: string
  icon: typeof Users
  tone?: 'default' | 'primary' | 'secondary' | 'warning'
}

function SummaryCard({ title, value, icon: Icon, tone = 'default' }: SummaryCardProps) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-3 p-4 sm:p-5">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="mt-2 text-xl font-semibold text-foreground sm:text-2xl">{value}</p>
        </div>
        <span
          className={cn(
            'grid h-10 w-10 shrink-0 place-items-center rounded-md sm:h-11 sm:w-11',
            tone === 'default' && 'bg-muted text-muted-foreground',
            tone === 'primary' && 'bg-[#fff1f3] text-primary',
            tone === 'secondary' && 'bg-[#ecfbf6] text-secondary',
            tone === 'warning' && 'bg-[#fff6e7] text-[#ff9f43]',
          )}
        >
          <Icon size={22} strokeWidth={1.75} />
        </span>
      </CardContent>
    </Card>
  )
}

type CustomerListProps = {
  customers: Customer[]
  onViewCustomer: (customer: Customer) => void
  onEditCustomer: (customer: Customer) => void
  onDeleteCustomer: (customer: Customer) => void
  onMarkAsServiced: (customer: Customer) => void
}

type CustomersTableProps = CustomerListProps & {
  selectedIds: string[]
  onToggleSelected: (customerId: string) => void
  onToggleAll: () => void
}

function CustomersTable({
  customers: tableCustomers,
  selectedIds,
  onToggleSelected,
  onToggleAll,
  onViewCustomer,
  onEditCustomer,
  onDeleteCustomer,
  onMarkAsServiced,
}: CustomersTableProps) {
  const allSelected = tableCustomers.length > 0 && tableCustomers.every((customer) => selectedIds.includes(customer.id))

  return (
    <div className="hidden overflow-x-auto rounded-md border lg:block">
      <table className="w-full min-w-[1180px] border-collapse text-left text-sm">
        <thead className="bg-muted">
          <tr>
            {customerTableHeaders.map((header, index) => (
              <th
                key={`${header}-${index}`}
                className="border-b px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground"
              >
                {index === 0 ? (
                  <input type="checkbox" checked={allSelected} onChange={onToggleAll} className="h-4 w-4 accent-[#ff4961]" />
                ) : (
                  header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tableCustomers.map((customer) => (
            <tr
              key={customer.id}
              className="cursor-pointer bg-card transition-colors hover:bg-muted/55"
              onClick={() => onViewCustomer(customer)}
            >
              <td className="border-b px-4 py-4">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(customer.id)}
                  onClick={(event) => event.stopPropagation()}
                  onChange={() => onToggleSelected(customer.id)}
                  className="h-4 w-4 accent-[#ff4961]"
                />
              </td>
              <td className="border-b px-4 py-4">
                <button
                  type="button"
                  onClick={() => onViewCustomer(customer)}
                  className="cursor-pointer text-left font-semibold text-primary hover:underline"
                >
                  {customer.name}
                </button>
                <p className="mt-1 text-xs text-muted-foreground">{customer.id}</p>
              </td>
              <td className="border-b px-4 py-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <span>{customer.phone}</span>
                  <PhoneLink phone={customer.phone} />
                  <WhatsAppLink phone={customer.phone} />
                </div>
              </td>
              <td className="border-b px-4 py-4 text-muted-foreground">{customer.area}</td>
              <td className="border-b px-4 py-4 text-muted-foreground">{customer.roUnit}</td>
              <td className="border-b px-4 py-4">
                <p className="font-medium text-foreground">{customer.nextService}</p>
                <p className="mt-1 text-xs text-muted-foreground">Last: {customer.lastService}</p>
              </td>
              <td className="border-b px-4 py-4">
                <StatusBadge status={customer.status} />
              </td>
              <td className="border-b px-4 py-4">
                <PaymentBadge status={customer.paymentStatus} />
                <p className="mt-1 text-xs text-muted-foreground">
                  {customer.dueAmount > 0 ? `Rs. ${customer.dueAmount}` : 'No due'}
                </p>
              </td>
              <td className="border-b px-4 py-4">
                <ActionMenu
                  ariaLabel={`Actions for ${customer.name}`}
                  actions={[
                    { label: 'Edit', icon: UserCheck, onClick: () => onEditCustomer(customer) },
                    { label: 'Mark as Serviced', icon: CheckCircle2, variant: 'success', onClick: () => onMarkAsServiced(customer) },
                    {
                      label: 'Delete',
                      icon: Trash2,
                      variant: 'danger',
                      dividerBefore: true,
                      onClick: () => onDeleteCustomer(customer),
                    },
                  ]}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CustomersCards({
  customers: cardCustomers,
  onViewCustomer,
  onEditCustomer,
  onDeleteCustomer,
  onMarkAsServiced,
}: CustomerListProps) {
  return (
    <div className="space-y-3 lg:hidden">
      {cardCustomers.map((customer) => (
        <div key={customer.id} className="rounded-md border p-4">
          <div className="flex items-start justify-between gap-3 border-b pb-3">
            <div className="min-w-0">
              <button type="button" onClick={() => onViewCustomer(customer)} className="truncate text-base font-semibold text-primary">
                {customer.name}
              </button>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="rounded bg-card/70 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  {customer.id}
                </span>
                <StatusBadge status={customer.status} />
              </div>
            </div>
            <ActionMenu
              ariaLabel={`Actions for ${customer.name}`}
              actions={[
                { label: 'Edit', icon: UserCheck, onClick: () => onEditCustomer(customer) },
                { label: 'Mark as Serviced', icon: CheckCircle2, variant: 'success', onClick: () => onMarkAsServiced(customer) },
                {
                  label: 'Delete',
                  icon: Trash2,
                  variant: 'danger',
                  dividerBefore: true,
                  onClick: () => onDeleteCustomer(customer),
                },
              ]}
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <QuickFact icon={Phone} label="Phone" value={customer.phone} />
            <QuickFact icon={MapPin} label="Area" value={customer.area} />
            <QuickFact icon={CalendarClock} label="Next" value={customer.nextService} />
            <QuickFact icon={ShieldCheck} label="Payment" value={customer.paymentStatus} />
          </div>
        </div>
      ))}
    </div>
  )
}

const emptyCustomerData: CustomerData = {
  name: '',
  phone: '',
  area: '',
  roUnit: '',
  lastService: getTodayInputDate(),
  nextService: calculateNextServiceDate(getTodayInputDate()),
  technician: '',
  amcStatus: 'Not Available',
  amcExpiryDate: '',
  warrantyStatus: 'Not Available',
  warrantyExpiryDate: '',
  paymentStatus: 'Paid',
  paymentDueDate: '',
  dueAmount: 0,
  status: 'Active',
}

function getCustomerFormData(customer: Customer | null): CustomerData {
  if (!customer) return emptyCustomerData
  return {
    name: customer.name,
    phone: customer.phone,
    area: customer.area,
    roUnit: customer.roUnit,
    lastService: customer.lastService || getTodayInputDate(),
    nextService: customer.nextService || calculateNextServiceDate(customer.lastService || getTodayInputDate()),
    technician: customer.technician,
    amcStatus: customer.amcStatus,
    amcExpiryDate: customer.amcExpiryDate,
    warrantyStatus: customer.warrantyStatus,
    warrantyExpiryDate: customer.warrantyExpiryDate,
    paymentStatus: customer.paymentStatus,
    paymentDueDate: customer.paymentDueDate,
    dueAmount: customer.dueAmount,
    status: customer.status,
  }
}

function CustomerForm({
  customer,
  technicians,
  onSubmit,
}: {
  customer: Customer | null
  technicians: Technician[]
  onSubmit: (customerData: CustomerData) => void
}) {
  const [formData, setFormData] = useState<CustomerData>(() => getCustomerFormData(customer))
  const calculatedStatus = calculateCustomerStatus(formData)
  const technicianOptionsForForm = useMemo(() => {
    const generatedOptions = buildTechnicianOptions(technicians, [])

    console.log('Generated customer form technician options', generatedOptions)

    return generatedOptions
  }, [technicians])

  const updateField = (field: keyof CustomerData, value: string) => {
    setFormData((currentData) => {
      const nextData = {
        ...currentData,
        [field]: field === 'dueAmount' ? Number(value) : value,
      }

      if (field === 'lastService') {
        nextData.nextService = calculateNextServiceDate(value)
      }

      return nextData
    })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit({ ...formData, status: calculatedStatus })
  }

  return (
    <form id="customer-form" className="space-y-5" onSubmit={handleSubmit}>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Customer Name" value={formData.name} onChange={(value) => updateField('name', value)} required />
        <FormField label="Phone" value={formData.phone} onChange={(value) => updateField('phone', value)} required />
        <FormField label="Area" value={formData.area} onChange={(value) => updateField('area', value)} required />
        <SearchableField label="Technician" value={formData.technician} options={technicianOptionsForForm} onChange={(value) => updateField('technician', value)} required />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <SearchableField label="RO Unit" value={formData.roUnit} options={roUnitOptions} onChange={(value) => updateField('roUnit', value)} required />
        <FormField label="Last Service Date" type="date" value={formData.lastService} onChange={(value) => updateField('lastService', value)} required />
        <FormField label="Next Service Date" type="date" value={formData.nextService} onChange={(value) => updateField('nextService', value)} required readOnly />
        <ReadonlyField label="Calculated Status" value={calculatedStatus} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <SelectLabel label="AMC Status" value={formData.amcStatus} options={coverageOptions} onChange={(value) => updateField('amcStatus', value)} required />
        <FormField label="AMC Expiry Date" type="date" value={formData.amcExpiryDate} onChange={(value) => updateField('amcExpiryDate', value)} />
        <SelectLabel label="Warranty Status" value={formData.warrantyStatus} options={coverageOptions} onChange={(value) => updateField('warrantyStatus', value)} required />
        <FormField label="Warranty Expiry Date" type="date" value={formData.warrantyExpiryDate} onChange={(value) => updateField('warrantyExpiryDate', value)} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <SelectLabel label="Payment Status" value={formData.paymentStatus} options={paymentOptions} onChange={(value) => updateField('paymentStatus', value)} required />
        <FormField label="Payment Due Date" type="date" value={formData.paymentDueDate} onChange={(value) => updateField('paymentDueDate', value)} />
        <FormField label="Due Amount" type="number" value={formData.dueAmount.toString()} onChange={(value) => updateField('dueAmount', value)} min="0" />
      </div>
    </form>
  )
}

function DateRangeFilters({
  dateRanges,
  setDateRanges,
}: {
  dateRanges: DateRanges
  setDateRanges: (dateRanges: DateRanges) => void
}) {
  const updateRange = (key: DateRangeKey, side: 'from' | 'to', value: string) => {
    setDateRanges({ ...dateRanges, [key]: { ...dateRanges[key], [side]: value } })
  }

  const clearRange = (key: DateRangeKey) => {
    setDateRanges({ ...dateRanges, [key]: { from: '', to: '' } })
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Select start and end date to filter records between dates.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
      {([
        ['nextService', 'Next Service'],
        ['lastService', 'Last Service'],
        ['amcExpiryDate', 'AMC Expiry'],
        ['warrantyExpiryDate', 'Warranty Expiry'],
        ['paymentDueDate', 'Payment Due'],
      ] as Array<[DateRangeKey, string]>).map(([key, label]) => (
        <div key={key} className="rounded-md border bg-muted/25 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">{label}</span>
            <button type="button" className="text-xs font-semibold text-primary" onClick={() => clearRange(key)}>
              Clear
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">From</span>
              <input type="date" aria-label={`${label} from`} value={dateRanges[key].from} onChange={(event) => updateRange(key, 'from', event.target.value)} className="h-9 w-full rounded-md border bg-card px-2 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">To</span>
              <input type="date" aria-label={`${label} to`} value={dateRanges[key].to} onChange={(event) => updateRange(key, 'to', event.target.value)} className="h-9 w-full rounded-md border bg-card px-2 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
            </label>
          </div>
        </div>
      ))}
      </div>
    </div>
  )
}

function CustomerDetails({ customer }: { customer: Customer }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {[
        ['Customer ID', customer.id],
        ['Name', customer.name],
        ['Phone', customer.phone],
        ['Area', customer.area],
        ['RO Unit', customer.roUnit],
        ['Technician', customer.technician],
        ['Last Service', customer.lastService],
        ['Next Service', customer.nextService],
        ['AMC', customer.amcStatus],
        ['Warranty', customer.warrantyStatus],
        ['Payment', customer.paymentStatus],
        ['Due Amount', `Rs. ${customer.dueAmount}`],
      ].map(([label, value]) => (
        <div key={label} className="rounded-md border bg-muted/35 px-3 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
          <p className="mt-1 font-semibold text-foreground">{value || 'Not set'}</p>
        </div>
      ))}
    </div>
  )
}

function QuickFact({ icon: Icon, label, value }: { icon: typeof Phone; label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-md border bg-card/70 px-3 py-2">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        <Icon size={13} strokeWidth={1.75} />
        {label}
      </div>
      <p className="mt-1 truncate text-sm font-semibold text-foreground">{value}</p>
    </div>
  )
}

function MenuButton({ label, onClick, icon: Icon, danger = false }: { label: string; onClick: (event: MouseEvent<HTMLButtonElement>) => void; icon?: LucideIcon; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-xs font-medium transition-colors',
        danger ? 'text-primary hover:bg-[#fff1f3]' : 'text-foreground hover:bg-muted',
      )}
    >
      {Icon ? (
        <span
          className={cn(
            'grid h-6 w-6 shrink-0 place-items-center rounded-md',
            danger ? 'bg-[#fff1f3] text-primary' : 'bg-muted text-muted-foreground',
          )}
        >
          <Icon size={13} strokeWidth={1.75} />
        </span>
      ) : null}
      {label}
    </button>
  )
}

function PhoneLink({ phone }: { phone: string }) {
  return (
    <a
      href={`tel:${phone}`}
      onClick={(event) => event.stopPropagation()}
      className="grid h-7 w-7 place-items-center rounded-md border bg-card text-primary"
      aria-label="Call customer"
    >
      <Phone size={14} strokeWidth={1.75} />
    </a>
  )
}

function WhatsAppLink({ phone }: { phone: string }) {
  return (
    <a
      href={`https://wa.me/${normalizePhoneForWhatsApp(phone)}`}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => event.stopPropagation()}
      className="grid h-7 w-7 place-items-center rounded-md border bg-card text-secondary"
      aria-label="WhatsApp customer"
    >
      <MessageCircle size={14} strokeWidth={1.75} />
    </a>
  )
}

function SelectField({
  label,
  value,
  onChange,
  options,
  labels = {},
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: string[]
  labels?: Record<string, string>
}) {
  return (
    <label className="flex items-center gap-2 rounded-md border bg-card px-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-9 min-w-[120px] bg-transparent text-sm font-medium text-foreground outline-none">
        {options.map((option) => (
          <option key={option} value={option}>{labels[option] ?? option}</option>
        ))}
      </select>
    </label>
  )
}

function SelectLabel({ label, value, options, onChange, required = false }: { label: string; value: string; options: string[]; onChange: (value: string) => void; required?: boolean }) {
  return (
    <label className="block">
      <FieldLabel label={label} required={required} />
      <select value={value} required={required} onChange={(event) => onChange(event.target.value)} className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15">
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}

function SearchableField({ label, value, options, onChange, required = false }: { label: string; value: string; options: string[]; onChange: (value: string) => void; required?: boolean }) {
  const wrapperRef = useRef<HTMLLabelElement | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState(value)
  const [activeIndex, setActiveIndex] = useState(0)
  const filteredOptions = options.filter((option) => option.toLowerCase().includes(query.trim().toLowerCase()))

  useEffect(() => {
    const handleClickOutside = (event: globalThis.MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectOption = (option: string) => {
    onChange(option)
    setQuery(option)
    setIsOpen(false)
  }

  return (
    <label ref={wrapperRef} className="relative block">
      <FieldLabel label={label} required={required} />
      <div className="relative mt-2">
        <Search size={15} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          required={required}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value)
            onChange(event.target.value)
            setActiveIndex(0)
            setIsOpen(true)
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              setActiveIndex((current) => Math.min(current + 1, Math.max(filteredOptions.length - 1, 0)))
            }

            if (event.key === 'ArrowUp') {
              event.preventDefault()
              setActiveIndex((current) => Math.max(current - 1, 0))
            }

            if (event.key === 'Enter' && isOpen && filteredOptions[activeIndex]) {
              event.preventDefault()
              selectOption(filteredOptions[activeIndex])
            }

            if (event.key === 'Escape') {
              setIsOpen(false)
            }
          }}
          className="h-10 w-full rounded-md border bg-white pl-10 pr-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </div>
      {isOpen ? (
        <div className="absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-md border bg-white p-1 shadow-lg">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option, index) => (
              <button
                key={option}
                type="button"
                onClick={() => selectOption(option)}
                className={cn(
                  'flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors',
                  option === value && 'bg-[#fff1f3] font-semibold text-primary',
                  option !== value && index === activeIndex && 'bg-muted text-foreground',
                  option !== value && index !== activeIndex && 'text-foreground hover:bg-muted',
                )}
              >
                <span className="truncate">{option}</span>
                {option === value ? <CheckCircle2 size={15} strokeWidth={1.75} /> : null}
              </button>
            ))
          ) : (
            <p className="px-3 py-2 text-sm text-muted-foreground">No options found</p>
          )}
        </div>
      ) : null}
    </label>
  )
}

function FormField({ label, value, onChange, type = 'text', required = false, min, readOnly = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; min?: string; readOnly?: boolean }) {
  return (
    <label className="block">
      <FieldLabel label={label} required={required} />
      <input type={type} value={value} min={min} required={required} readOnly={readOnly} onChange={(event) => onChange(event.target.value)} className={cn('mt-2 h-10 w-full rounded-md border px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15', readOnly ? 'bg-muted/45' : 'bg-card')} />
    </label>
  )
}

function ReadonlyField({ label, value }: { label: string; value: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <input value={value} readOnly className="mt-2 h-10 w-full rounded-md border bg-muted/45 px-3 text-sm text-foreground outline-none" />
    </label>
  )
}

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <span className="text-sm font-medium text-muted-foreground">
      {label}
      {required ? <span className="ml-1 text-primary">*</span> : null}
    </span>
  )
}

function StatusBadge({ status }: { status: CustomerStatus }) {
  return (
    <span
      className={cn(
        'inline-flex rounded-md px-2.5 py-1 text-xs font-semibold',
        status === 'Active' && 'bg-[#ecfbf6] text-secondary',
        status === 'Service Due' && 'bg-[#fff1f3] text-primary',
        status === 'AMC Expiring' && 'bg-[#fff6e7] text-[#ff9f43]',
        status === 'Warranty Expiring' && 'bg-[#fff6e7] text-[#ff9f43]',
        status === 'Payment Due' && 'bg-[#fff1f3] text-primary',
      )}
    >
      {status}
    </span>
  )
}

function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={cn(
        'inline-flex rounded-md px-2.5 py-1 text-xs font-semibold',
        status === 'Paid' && 'bg-[#ecfbf6] text-secondary',
        status === 'Pending' && 'bg-muted text-muted-foreground',
        status === 'Partial' && 'bg-[#fff6e7] text-[#ff9f43]',
        status === 'Overdue' && 'bg-[#fff1f3] text-primary',
      )}
    >
      {status}
    </span>
  )
}
