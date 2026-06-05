export type AssignmentPriority = 'low' | 'medium' | 'high' | 'urgent'

export type AssignmentStatus = 'assigned' | 'in-progress' | 'completed' | 'cancelled'

export type AssignmentCustomerMode = 'existing' | 'manual'

export type ServiceAssignment = {
  id: string
  technicianId: string
  technicianCode: string
  technicianName: string
  customerMode: AssignmentCustomerMode
  customerId: string
  customerName: string
  customerPhone: string
  serviceRequestId: string
  serviceType: string
  serviceDate: string
  timeSlot: string
  area: string
  address: string
  priority: AssignmentPriority
  status: AssignmentStatus
  notes: string
  createdAt?: unknown
  updatedAt?: unknown
}

export type ServiceAssignmentData = Omit<ServiceAssignment, 'id' | 'createdAt' | 'updatedAt'>
