export type CustomerStatus =
  | 'Active'
  | 'Service Due'
  | 'AMC Expiring'
  | 'Warranty Expiring'
  | 'Payment Due'

export type CoverageStatus = 'Active' | 'Expiring Soon' | 'Expired' | 'Not Available'

export type PaymentStatus = 'Paid' | 'Pending' | 'Partial' | 'Overdue'

export type Customer = {
  id: string
  name: string
  phone: string
  area: string
  roUnit: string
  lastService: string
  nextService: string
  technician: string
  amcStatus: CoverageStatus
  amcExpiryDate: string
  warrantyStatus: CoverageStatus
  warrantyExpiryDate: string
  paymentStatus: PaymentStatus
  paymentDueDate: string
  dueAmount: number
  status: CustomerStatus
}

export type ServiceTimelineEntry = {
  id: string
  date: string
  title: string
  technician: string
  notes: string
  amount: number
}
