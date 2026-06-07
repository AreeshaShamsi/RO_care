import {
  Bell,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/authContextCore'
import { sendPasswordReset } from '@/services/authService'
import type { AdminProfile } from '@/types/admin'

export function Profile() {
  const navigate = useNavigate()
  const { adminProfile, currentUser, profileLoading } = useAuth()

  const handlePasswordReset = async () => {
    const email = currentUser?.email ?? adminProfile?.email

    if (!email) {
      toast.error('Admin email is not available')
      return
    }

    try {
      await sendPasswordReset(email)
      toast.success('Password reset email sent.')
    } catch (error) {
      toast.error('Could not send password reset email')
      console.error(error)
    }
  }

  if (profileLoading) {
    return (
      <div className="grid min-h-[260px] place-items-center rounded-md border bg-muted/35 px-4 text-center">
        <p className="font-semibold text-foreground">Loading profile...</p>
      </div>
    )
  }

  if (!adminProfile) {
    return (
      <div className="space-y-5">
        <section>
          <h1 className="text-2xl font-semibold tracking-normal text-foreground sm:text-[28px]">
            Profile
          </h1>
        </section>
        <div className="grid min-h-[260px] place-items-center rounded-md border bg-card px-4 text-center admin-card-shadow">
          <div>
            <p className="font-semibold text-foreground">Profile not configured yet</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Create an admin profile for the logged-in Firebase Auth user.
            </p>
            <Button type="button" className="mt-4" onClick={() => navigate('/profile/create')}>
              <User size={16} strokeWidth={1.75} />
              Create Admin Profile
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const profileDetails = getProfileDetails(adminProfile)

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal text-foreground sm:text-[28px]">
            Profile
          </h1>
        </div>
        <Button type="button" onClick={() => navigate('/profile/create')}>
          <User size={16} strokeWidth={1.75} />
          Edit Profile
        </Button>
      </section>

      <section className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="rounded-md border bg-card p-5 text-center admin-card-shadow">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-md bg-[#eef2ff] text-2xl font-semibold text-foreground">
            {adminProfile.initials || '--'}
          </div>
          <h2 className="mt-4 text-lg font-semibold text-foreground">{adminProfile.fullName}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{adminProfile.userType}</p>
          <div className="mt-4 inline-flex rounded-md bg-[#ecfbf6] px-3 py-1 text-xs font-semibold text-secondary">
            {formatValue(adminProfile.status)}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 text-left">
            <ProfileStat label="Role" value={formatValue(adminProfile.role)} />
            <ProfileStat label="Access" value={formatValue(adminProfile.access)} />
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-md border bg-card p-5 admin-card-shadow">
            <p className="text-[15px] font-semibold text-foreground">Basic Details</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {profileDetails.map((detail) => (
                <ProfileDetail key={detail.label} {...detail} />
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <ProfileAction
              icon={KeyRound}
              title="Password"
              text={adminProfile.passwordLastChanged || 'Password change date not set'}
              action="Change"
              onClick={() => void handlePasswordReset()}
            />
            <ProfileAction
              icon={Bell}
              title="Notifications"
              text={adminProfile.notificationsEnabled ? 'Service and payment alerts enabled' : 'Notifications disabled'}
              action="Manage"
            />
          </div>
        </div>
      </section>
    </div>
  )
}

function getProfileDetails(profile: AdminProfile) {
  return [
    { label: 'Full Name', value: profile.fullName, icon: User },
    { label: 'Email', value: profile.email, icon: Mail },
    { label: 'Phone', value: profile.phone, icon: Phone },
    { label: 'Branch', value: profile.branch, icon: MapPin },
  ]
}

function formatValue(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function ProfileStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border bg-muted/45 px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 font-semibold text-foreground">{value}</p>
    </div>
  )
}

function ProfileDetail({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon: typeof User
}) {
  return (
    <div className="flex items-start gap-3 rounded-md border bg-muted/35 px-3 py-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-card text-primary">
        <Icon size={17} strokeWidth={1.75} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {label}
        </p>
        <p className="mt-1 truncate text-sm font-semibold text-foreground">{value || 'Not set'}</p>
      </div>
    </div>
  )
}

function ProfileAction({
  icon: Icon,
  title,
  text,
  action,
  onClick,
}: {
  icon: typeof User
  title: string
  text: string
  action: string
  onClick?: () => void
}) {
  return (
    <div className="rounded-md border bg-card p-4 admin-card-shadow">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-[#fff1f3] text-primary">
          <Icon size={18} strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-foreground">{title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{text}</p>
        </div>
      </div>
      <Button type="button" size="sm" variant="outline" className="mt-4 w-full" onClick={onClick}>
        <ShieldCheck size={15} strokeWidth={1.75} />
        {action}
      </Button>
    </div>
  )
}
