import { type FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/context/authContextCore'
import { createAdminProfile, updateAdminProfile } from '@/services/adminService'
import type { AdminAccess, AdminProfileData, AdminRole, AdminStatus } from '@/types/admin'

type AdminProfileFormData = Omit<AdminProfileData, 'role' | 'access' | 'status'> & {
  role: AdminRole | ''
  access: AdminAccess | ''
  status: AdminStatus | ''
}

const emptyAdminProfileData: AdminProfileFormData = {
  fullName: '',
  email: '',
  phone: '',
  branch: '',
  role: '',
  access: '',
  status: '',
  passwordLastChanged: '',
  notificationsEnabled: false,
}

export function CreateAdminProfile() {
  const navigate = useNavigate()
  const { adminProfile, currentUser, refreshAdminProfile } = useAuth()
  const [formData, setFormData] = useState<AdminProfileFormData>(() =>
    adminProfile
      ? {
          fullName: adminProfile.fullName,
          email: adminProfile.email,
          phone: adminProfile.phone,
          branch: adminProfile.branch,
          role: adminProfile.role,
          access: adminProfile.access,
          status: adminProfile.status,
          passwordLastChanged: adminProfile.passwordLastChanged,
          notificationsEnabled: adminProfile.notificationsEnabled,
        }
      : emptyAdminProfileData,
  )
  const [isSaving, setIsSaving] = useState(false)

  const updateField = (field: keyof AdminProfileFormData, value: string | boolean) => {
    setFormData((currentData) => ({
      ...currentData,
      [field]: value,
    }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!currentUser) {
      toast.error('Login is required')
      return
    }

    if (
      !formData.fullName.trim() ||
      !formData.email.trim() ||
      !formData.phone.trim() ||
      !formData.role ||
      !formData.access ||
      !formData.status
    ) {
      toast.error('Full name, email, phone, role, access, and status are required')
      return
    }

    try {
      setIsSaving(true)
      const profileData: AdminProfileData = {
        ...formData,
        role: formData.role,
        access: formData.access,
        status: formData.status,
      }

      if (adminProfile) {
        await updateAdminProfile(currentUser.uid, profileData)
      } else {
        await createAdminProfile(currentUser.uid, profileData)
      }

      await refreshAdminProfile()
      toast.success(adminProfile ? 'Admin profile updated successfully' : 'Admin profile created successfully')
      navigate('/profile')
    } catch (error) {
      toast.error('Could not create admin profile')
      console.error(error)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <section>
        <h1 className="text-2xl font-semibold tracking-normal text-foreground sm:text-[28px]">
          {adminProfile ? 'Edit Admin Profile' : 'Create Admin Profile'}
        </h1>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="text-[15px] font-medium">Admin Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="grid gap-4 md:grid-cols-2">
              <AdminTextField label="Full Name" value={formData.fullName} onChange={(value) => updateField('fullName', value)} required />
              <AdminTextField label="Email" type="email" value={formData.email} onChange={(value) => updateField('email', value)} required />
              <AdminTextField label="Phone" value={formData.phone} onChange={(value) => updateField('phone', value)} required />
              <AdminTextField label="Branch" value={formData.branch} onChange={(value) => updateField('branch', value)} />
              <AdminSelectField
                label="Role"
                value={formData.role}
                options={['', 'admin', 'manager', 'staff']}
                onChange={(value) => updateField('role', value as AdminRole)}
              />
              <AdminSelectField
                label="Access"
                value={formData.access}
                options={['', 'full', 'limited']}
                onChange={(value) => updateField('access', value as AdminAccess)}
              />
              <AdminSelectField
                label="Status"
                value={formData.status}
                options={['', 'active', 'inactive']}
                onChange={(value) => updateField('status', value as AdminStatus)}
              />
              <AdminTextField label="Password Last Changed" value={formData.passwordLastChanged} onChange={(value) => updateField('passwordLastChanged', value)} />
            </div>

            <label className="flex items-center justify-between gap-4 rounded-md border bg-muted/35 px-3 py-3">
              <span className="text-sm font-medium text-foreground">Notifications Enabled</span>
              <input
                type="checkbox"
                checked={formData.notificationsEnabled}
                onChange={(event) => updateField('notificationsEnabled', event.target.checked)}
                className="h-4 w-4 accent-[#ff4961]"
              />
            </label>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => navigate('/profile')}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

function AdminTextField({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  required?: boolean
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </label>
  )
}

function AdminSelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option ? option.charAt(0).toUpperCase() + option.slice(1) : 'Select'}
          </option>
        ))}
      </select>
    </label>
  )
}
