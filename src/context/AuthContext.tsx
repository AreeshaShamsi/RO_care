import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'

import { AuthContext } from '@/context/authContextCore'
import { auth } from '@/firebase'
import {
  AdminProfileLookupError,
  getAdminProfile,
  isAuthorizedAdminProfile,
} from '@/services/adminService'
import type { AdminProfile } from '@/types/admin'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [profileLoading, setProfileLoading] = useState(false)
  const [status, setStatus] = useState<'loading' | 'unauthenticated' | 'authenticated' | 'authorized' | 'unauthorized'>('loading')
  const [authorizationError, setAuthorizationError] = useState<
    'missing-profile' | 'permission-denied' | 'network' | 'unknown' | null
  >(null)

  const refreshAdminProfile = useCallback(async () => {
    const user = auth.currentUser

    if (!user) {
      setAdminProfile(null)
      setAuthorizationError(null)
      setStatus('unauthenticated')
      return
    }

    setProfileLoading(true)
    setStatus('authenticated')
    setAuthorizationError(null)

    try {
      const profile = await getAdminProfile(user.uid)
      setAdminProfile(profile)
      if (!profile) {
        setAuthorizationError('missing-profile')
        setStatus('unauthorized')
      } else if (isAuthorizedAdminProfile(profile)) {
        setStatus('authorized')
      } else {
        setAuthorizationError('unknown')
        setStatus('unauthorized')
      }
    } catch (error) {
      setAdminProfile(null)
      setAuthorizationError(error instanceof AdminProfileLookupError ? error.kind : 'unknown')
      setStatus('unauthorized')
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
        setAuthorizationError(null)
        setStatus('unauthenticated')
        return
      }

      setStatus('authenticated')
      void refreshAdminProfile()
    })

    return unsubscribe
  }, [refreshAdminProfile])

  const value = useMemo(
    () => ({
      currentUser,
      adminProfile,
      status,
      authenticated: currentUser !== null,
      authorized: status === 'authorized',
      unauthorized: status === 'unauthorized',
      authorizationError,
      loading,
      profileLoading,
      refreshAdminProfile,
    }),
    [adminProfile, authorizationError, currentUser, loading, profileLoading, refreshAdminProfile, status],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
