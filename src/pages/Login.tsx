import { type FormEvent, type ReactNode, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { LockKeyhole, Mail } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/context/authContextCore'
import { AdminAuthorizationError, loginWithEmail } from '@/services/authService'

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { currentUser, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/dashboard'

  if (!loading && currentUser) {
    return <Navigate replace to="/dashboard" />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!email.trim()) {
      toast.error('Email is required')
      return
    }

    if (!isValidEmail(email)) {
      toast.error('Enter a valid email address')
      return
    }

    if (!password) {
      toast.error('Password is required')
      return
    }

    try {
      setIsSubmitting(true)
      await loginWithEmail(email, password)
      navigate(from, { replace: true })
    } catch (error) {
      if (error instanceof AdminAuthorizationError) {
        toast.error('Access denied: this account is not an active full-access administrator.')
      } else if (typeof error === 'object' && error !== null && 'kind' in error) {
        toast.error('Could not verify administrator access. Please try again.')
      } else {
        toast.error('Invalid email or password')
      }
      console.error(error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell title="ROCARE">
      <Card>
        <CardHeader>
          <CardTitle className="text-[18px] font-semibold">Admin Login</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">Sign in with your admin email and password.</p>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <AuthField
              icon={Mail}
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              required
            />
            <AuthField
              icon={LockKeyhole}
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              required
            />
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Logging in...' : 'Login'}
            </Button>
            <Link className="block text-center text-sm font-medium text-primary" to="/forgot-password">
              Forgot Password?
            </Link>
          </form>
        </CardContent>
      </Card>
    </AuthShell>
  )
}

export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-8">
      <div className="w-full max-w-md">
        <div className="mb-5 flex items-center justify-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-md bg-primary text-sm font-bold text-white shadow-sm">
            RO
          </span>
          <span className="text-[22px] font-semibold tracking-normal text-foreground">{title}</span>
        </div>
        {children}
      </div>
    </div>
  )
}

export function AuthField({
  icon: Icon,
  label,
  value,
  onChange,
  type = 'text',
  required = false,
}: {
  icon: typeof Mail
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  required?: boolean
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <span className="relative mt-2 block">
        <Icon
          size={17}
          strokeWidth={1.75}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type={type}
          value={value}
          required={required}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-full rounded-md border bg-card pl-10 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </span>
    </label>
  )
}
