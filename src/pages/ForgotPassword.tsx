import { type FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { sendPasswordReset } from '@/services/authService'
import { AuthField, AuthShell } from '@/pages/Login'

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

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

    try {
      setIsSubmitting(true)
      await sendPasswordReset(email)
      toast.success('Password reset email sent.')
    } catch (error) {
      toast.error('Could not send password reset email')
      console.error(error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell title="ROCARE">
      <Card>
        <CardHeader>
          <CardTitle className="text-[18px] font-semibold">Forgot Password</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">Enter your admin email to receive a reset link.</p>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <AuthField icon={Mail} label="Email" type="email" value={email} onChange={setEmail} required />
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Sending...' : 'Send Reset Email'}
            </Button>
            <Link className="block text-center text-sm font-medium text-primary" to="/login">
              Back to Login
            </Link>
          </form>
        </CardContent>
      </Card>
    </AuthShell>
  )
}
