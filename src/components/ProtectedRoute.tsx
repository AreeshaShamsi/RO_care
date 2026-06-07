import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { useAuth } from '@/context/authContextCore'

export function ProtectedRoute() {
  const { currentUser, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-4 text-center">
        <p className="font-semibold text-foreground">Loading...</p>
      </div>
    )
  }

  if (!currentUser) {
    return <Navigate replace to="/login" state={{ from: location }} />
  }

  return <Outlet />
}
