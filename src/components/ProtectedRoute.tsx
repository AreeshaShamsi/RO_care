import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { useAuth } from '@/context/authContextCore'

export function ProtectedRoute() {
  const { currentUser, loading, profileLoading, authorized, unauthorized } = useAuth()
  const location = useLocation()

  if (loading || profileLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4 text-center">
        <p className="font-semibold text-foreground">Loading...</p>
      </div>
    )
  }

  if (!currentUser) {
    return <Navigate replace to="/login" state={{ from: location }} />
  }

  if (unauthorized || !authorized) {
    return <Navigate replace to="/unauthorized" state={{ from: location }} />
  }

  return <Outlet />
}
