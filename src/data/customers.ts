export type CustomerStatus = 'Active' | 'Service Due' | 'AMC Expiring'

export type Customer = {
  id: string
  name: string
  phone: string
  area: string
  roUnit: string
  lastService: string
  nextService: string
  technician: string
  amcStatus: string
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
