export type TechnicianStatus = 'Available' | 'On Job' | 'Off Duty'

export type Technician = {
  id: string
  name: string
  phone: string
  area: string
  skill: string
  status: TechnicianStatus
  todayJobs: number
  completedJobs: number
  rating: number
  nextVisit: string
  currentTask: string
}
