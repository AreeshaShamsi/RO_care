import { createContext, useContext } from 'react'
import type { User } from 'firebase/auth'

import type { AdminProfile } from '@/types/admin'

export type AuthContextValue = {
  currentUser: User | null
  adminProfile: AdminProfile | null
  loading: boolean
  profileLoading: boolean
  refreshAdminProfile: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
