import { type FormEvent, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ArrowLeft,
  CalendarClock,
  IndianRupee,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  UserCog,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Popup } from '@/components/ui/popup'
import type { Customer, ServiceTimelineEntry } from '@/data/customers'
import { getCustomerById } from '@/services/customerService'
import {
  createServiceTimeline,
  deleteServiceTimeline,
  getServiceTimeline,
  updateServiceTimeline,
  type ServiceTimelineData,
} from '@/services/serviceTimelineService'

export function CustomerServiceTimeline() {
  const navigate = useNavigate()
  const { customerId } = useParams()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [entries, setEntries] = useState<ServiceTimelineEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isServiceFormOpen, setIsServiceFormOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editingEntry, setEditingEntry] = useState<ServiceTimelineEntry | null>(null)

  useEffect(() => {
    let isMounted = true

    if (!customerId) {
      Promise.resolve().then(() => {
        if (isMounted) {
          setIsLoading(false)
        }
      })

      return () => {
        isMounted = false
      }
    }

    Promise.resolve()
      .then(async () => {
        if (isMounted) {
          setIsLoading(true)
        }

        const [customerData, timelineData] = await Promise.all([
          getCustomerById(customerId),
          getServiceTimeline(customerId),
        ])

        if (isMounted) {
          setCustomer(customerData)
          setEntries(timelineData)
        }
      })
      .catch((error: unknown) => {
        toast.error('Could not load customer details')
        console.error(error)
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [customerId])

  const closeServiceForm = () => {
    setIsServiceFormOpen(false)
    setEditingEntry(null)
  }

  const handleSaveServiceRecord = async (data: ServiceTimelineData) => {
    if (!customerId) {
      return
    }

    try {
      setIsSaving(true)

      if (editingEntry) {
        await updateServiceTimeline(customerId, editingEntry.id, data)
        setEntries((currentEntries) =>
          currentEntries.map((entry) =>
            entry.id === editingEntry.id ? { ...entry, ...data } : entry,
          ),
        )
        toast.success('Service record updated successfully')
      } else {
        const timelineId = await createServiceTimeline(customerId, data)
        setEntries((currentEntries) => [{ id: timelineId, ...data }, ...currentEntries])
        toast.success('Service record added successfully')
      }

      closeServiceForm()
    } catch (error) {
      toast.error(editingEntry ? 'Could not update service record' : 'Could not add service record')
      console.error(error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteServiceRecord = async (entry: ServiceTimelineEntry) => {
    if (!customerId) {
      return
    }

    const confirmed = window.confirm(`Delete service record ${entry.id}? This cannot be undone.`)

    if (!confirmed) {
      return
    }

    try {
      await deleteServiceTimeline(customerId, entry.id)
      setEntries((currentEntries) => currentEntries.filter((item) => item.id !== entry.id))
      toast.success('Service record deleted successfully')
    } catch (error) {
      toast.error('Could not delete service record')
      console.error(error)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-5">
        <Button type="button" variant="outline" onClick={() => navigate('/customers')}>
          <ArrowLeft size={16} strokeWidth={1.75} />
          Back to Customers
        </Button>
        <Card>
          <CardContent className="grid min-h-[260px] place-items-center p-5 text-center">
            <p className="font-semibold text-foreground">Loading customer details...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="space-y-5">
        <Button type="button" variant="outline" onClick={() => navigate('/customers')}>
          <ArrowLeft size={16} strokeWidth={1.75} />
          Back to Customers
        </Button>
        <Card>
          <CardContent className="grid min-h-[260px] place-items-center p-5 text-center">
            <div>
              <p className="font-semibold text-foreground">Customer not found</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Please select a customer from the customer list.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Button type="button" variant="outline" onClick={() => navigate('/customers')}>
            <ArrowLeft size={16} strokeWidth={1.75} />
            Back
          </Button>
          <h1 className="mt-4 text-2xl font-semibold tracking-normal text-foreground sm:text-[28px]">
            Service Timeline
          </h1>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <InfoCard title="Customer" value={customer.name} subText={customer.id} icon={UserCog} />
        <InfoCard title="Phone" value={customer.phone} subText={customer.area} icon={Phone} />
        <InfoCard title="RO Unit" value={customer.roUnit} subText={customer.amcStatus} icon={ShieldCheck} />
        <InfoCard title="Next Service" value={customer.nextService} subText={`Last: ${customer.lastService}`} icon={CalendarClock} />
      </section>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-[15px] font-medium">Horizontal Service Timeline</CardTitle>
            <p className="mt-2 text-sm text-muted-foreground">
              Showing {entries.length} completed service records.
            </p>
          </div>
          <Button type="button" className="w-full sm:w-auto" onClick={() => setIsServiceFormOpen(true)}>
            <Plus size={16} strokeWidth={1.75} />
            Add Service Record
          </Button>
        </CardHeader>
        <CardContent>
          {entries.length > 0 ? (
            <>
              <div className="rounded-md border bg-muted/20 p-4">
                <div className="overflow-x-auto pb-2">
                  <div className="flex min-w-max items-start py-4">
                    {entries.map((entry, index) => (
                      <div key={entry.id} className="w-[280px]">
                        <div className="flex items-center">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                            {index + 1}
                          </span>
                          {index < entries.length - 1 ? (
                            <span className="h-px flex-1 bg-border" />
                          ) : null}
                        </div>
                        <div className="mt-4 mr-4 rounded-md border bg-card p-4 transition-colors hover:bg-muted/35">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
                              {entry.date}
                            </p>
                            <div className="flex shrink-0 gap-1">
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                aria-label={`Edit ${entry.id}`}
                                onClick={() => setEditingEntry(entry)}
                              >
                                <Pencil size={15} strokeWidth={1.75} />
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                aria-label={`Delete ${entry.id}`}
                                onClick={() => void handleDeleteServiceRecord(entry)}
                              >
                                <Trash2 size={15} strokeWidth={1.75} />
                              </Button>
                            </div>
                          </div>
                          <p className="mt-2 font-semibold text-foreground">{entry.title}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {entry.id} | {entry.technician}
                          </p>
                          <p className="mt-3 text-sm leading-6 text-muted-foreground">{entry.notes}</p>
                          <p className="mt-3 inline-flex rounded-md bg-[#ecfbf6] px-2.5 py-1 text-xs font-semibold text-secondary">
                            {entry.amount > 0 ? `₹${entry.amount}` : 'AMC'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto rounded-md border">
                <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                  <thead className="bg-muted">
                    <tr>
                      {['Date', 'Service', 'Technician', 'Amount', 'Notes', 'Actions'].map((header) => (
                        <th
                          key={header}
                          className="border-b px-4 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => (
                      <tr key={entry.id} className="bg-card transition-colors hover:bg-muted/55">
                        <td className="border-b px-4 py-4">
                          <p className="font-medium text-foreground">{entry.date}</p>
                          <p className="mt-1 text-xs text-muted-foreground">{entry.id}</p>
                        </td>
                        <td className="border-b px-4 py-4 font-semibold text-foreground">{entry.title}</td>
                        <td className="border-b px-4 py-4 text-muted-foreground">{entry.technician}</td>
                        <td className="border-b px-4 py-4">
                          <span className="inline-flex items-center gap-1 font-semibold text-secondary">
                            {entry.amount > 0 ? (
                              <IndianRupee size={14} strokeWidth={1.75} />
                            ) : null}
                            {entry.amount > 0 ? entry.amount : 'AMC'}
                          </span>
                        </td>
                        <td className="border-b px-4 py-4 text-muted-foreground">{entry.notes}</td>
                        <td className="border-b px-4 py-4">
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingEntry(entry)}
                            >
                              <Pencil size={15} strokeWidth={1.75} />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void handleDeleteServiceRecord(entry)}
                            >
                              <Trash2 size={15} strokeWidth={1.75} />
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="grid min-h-[260px] place-items-center rounded-md border bg-muted/35 px-4 text-center">
              <div>
                <p className="font-semibold text-foreground">No service timeline found</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Completed service records will appear here.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      <Popup
        open={isServiceFormOpen || editingEntry !== null}
        title={editingEntry ? 'Edit Service Record' : 'Add Service Record'}
        description="Enter service date, work details, technician, notes, and amount."
        onClose={closeServiceForm}
        footer={
          <>
            <Button type="button" variant="outline" disabled={isSaving} onClick={closeServiceForm}>
              Cancel
            </Button>
            <Button type="submit" form="service-timeline-form" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Service Record'}
            </Button>
          </>
        }
      >
        <ServiceTimelineForm
          key={editingEntry?.id ?? 'new-service-record'}
          entry={editingEntry}
          onSubmit={(data) => void handleSaveServiceRecord(data)}
        />
      </Popup>
    </div>
  )
}

const emptyServiceTimelineData: ServiceTimelineData = {
  date: '',
  title: '',
  technician: '',
  notes: '',
  amount: 0,
}

function getServiceTimelineFormData(entry: ServiceTimelineEntry | null): ServiceTimelineData {
  if (!entry) {
    return emptyServiceTimelineData
  }

  return {
    date: entry.date,
    title: entry.title,
    technician: entry.technician,
    notes: entry.notes,
    amount: entry.amount,
  }
}

function ServiceTimelineForm({
  entry,
  onSubmit,
}: {
  entry: ServiceTimelineEntry | null
  onSubmit: (data: ServiceTimelineData) => void
}) {
  const [formData, setFormData] = useState<ServiceTimelineData>(() =>
    getServiceTimelineFormData(entry),
  )

  const updateField = (field: keyof ServiceTimelineData, value: string) => {
    setFormData((currentData) => ({
      ...currentData,
      [field]: field === 'amount' ? Number(value) : value,
    }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(formData)
  }

  return (
    <form id="service-timeline-form" className="space-y-5" onSubmit={handleSubmit}>
      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Date" value={formData.date} onChange={(value) => updateField('date', value)} required />
        <FormField label="Service Title" value={formData.title} onChange={(value) => updateField('title', value)} required />
        <FormField label="Technician" value={formData.technician} onChange={(value) => updateField('technician', value)} required />
        <FormField
          label="Amount"
          type="number"
          value={formData.amount.toString()}
          onChange={(value) => updateField('amount', value)}
          min="0"
        />
      </div>
      <label className="block">
        <span className="text-sm font-medium text-muted-foreground">Notes</span>
        <textarea
          value={formData.notes}
          required
          onChange={(event) => updateField('notes', event.target.value)}
          className="mt-2 min-h-24 w-full rounded-md border bg-card px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </label>
    </form>
  )
}

function FormField({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
  min,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  required?: boolean
  min?: string
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        min={min}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </label>
  )
}

function InfoCard({
  title,
  value,
  subText,
  icon: Icon,
}: {
  title: string
  value: string
  subText: string
  icon: typeof UserCog
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-4 p-5">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="mt-2 truncate font-semibold text-foreground">{value}</p>
          <p className="mt-1 truncate text-xs text-muted-foreground">{subText}</p>
        </div>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-[#fff1f3] text-primary">
          <Icon size={22} strokeWidth={1.75} />
        </span>
      </CardContent>
    </Card>
  )
}
