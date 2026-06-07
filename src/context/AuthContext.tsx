import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'

import { AuthContext } from '@/context/authContextCore'
import { auth } from '@/firebase'
import { getAdminProfile } from '@/services/adminService'
import type { AdminProfile } from '@/types/admin'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [profileLoading, setProfileLoading] = useState(false)

  const refreshAdminProfile = useCallback(async () => {
    if (!auth.currentUser) {
      setAdminProfile(null)
      return
    }

    setProfileLoading(true)

    try {
      const profile = await getAdminProfile(auth.currentUser.uid)
      setAdminProfile(profile)
    } finally {
      setProfileLoading(false)
    }
  }, [])

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user)
      setLoading(false)

      if (!user) {
        setAdminProfile(null)
        return
      }

      void refreshAdminProfile()
    })

    return unsubscribe
  }, [refreshAdminProfile])

  const value = useMemo(
    () => ({
      currentUser,
      adminProfile,
      loading,
      profileLoading,
      refreshAdminProfile,
    }),
    [adminProfile, currentUser, loading, profileLoading, refreshAdminProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
