import { ShieldAlert } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { AuthShell } from '@/pages/Login'
import { useAuth } from '@/context/authContextCore'
import { logoutUser } from '@/services/authService'

export function Unauthorized() {
  const navigate = useNavigate()
  const { currentUser } = useAuth()

  const handleReturnToLogin = async () => {
    if (currentUser) {
      await handleLogout()
      return
    }

    navigate('/login', { replace: true })
  }

  const handleLogout = async () => {
    try {
      await logoutUser()
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error('Could not log out')
      console.error(error)
    }
  }

  return (
    <AuthShell title="ROCARE">
      <div className="rounded-lg border bg-card p-6 text-center admin-card-shadow">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#fff1f3] text-primary">
          <ShieldAlert size={24} strokeWidth={1.75} />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-foreground">Access denied</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This account does not have permission to access the Ro Care administrator dashboard.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Button type="button" variant="outline" onClick={() => void handleReturnToLogin()}>
            Return to login
          </Button>
          {currentUser ? (
            <Button type="button" onClick={() => void handleLogout()}>
              Logout
            </Button>
          ) : null}
        </div>
      </div>
    </AuthShell>
  )
}
