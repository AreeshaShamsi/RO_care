export type AdminRole = 'admin' | 'manager' | 'staff'

export type AdminAccess = 'full' | 'limited'

export type AdminStatus = 'active' | 'inactive'

export type AdminProfile = {
  uid: string
  initials: string
  fullName: string
  email: string
  phone: string
  branch: string
  role: AdminRole
  access: AdminAccess
  status: AdminStatus
  userType: 'Admin User'
  passwordLastChanged: string
  notificationsEnabled: boolean
  createdAt?: unknown
  updatedAt?: unknown
}

export type AdminProfileData = Omit<AdminProfile, 'uid' | 'initials' | 'userType' | 'createdAt' | 'updatedAt'>
