import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { Customer } from '@/data/customers'
import type { Technician } from '@/data/technicians'
import { db } from '@/firebase'
import { getCustomers } from '@/services/customerService'
import type {
  ServiceRequest,
  ServiceRequestFormData,
  ServiceRequestPriority,
  ServiceRequestStatus,
} from '@/services/serviceRequestService'
import { getTechnicians } from '@/services/technicianService'

const priorityOptions: ServiceRequestPriority[] = ['High', 'Medium', 'Low']
const statusOptions: ServiceRequestStatus[] = ['New', 'Assigned', 'In Progress', 'Done']

const emptyForm: ServiceRequestFormData = {
  title: '',
  productName: '',
  customerId: '',
  customerName: '',
  phonePrimary: '',
  phoneAlternate: '',
  area: '',
  visitTime: '',
  requestedDate: '',
  technician: '',
  technicianId: '',
  priority: 'Medium',
  status: 'New',
  note: '',
}

type ServiceRequestModalProps = {
  request?: ServiceRequest | null
  isSubmitting?: boolean
  onClose: () => void
  onSubmit: (data: ServiceRequestFormData) => Promise<void> | void
}

export function ServiceRequestModal({
  request = null,
  isSubmitting = false,
  onClose,
  onSubmit,
}: ServiceRequestModalProps) {
  const [formData, setFormData] = useState<ServiceRequestFormData>(() => getInitialFormData(request))
  const [customers, setCustomers] = useState<Customer[]>([])
  const [technicians, setTechnicians] = useState<Technician[]>([])
  const [productNames, setProductNames] = useState<string[]>([])
  const [showAlternatePhone, setShowAlternatePhone] = useState(() => Boolean(request?.phoneAlternate))
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadFormOptions() {
      try {
        const [nextCustomers, nextTechnicians, nextProductNames] = await Promise.all([
          getCustomers(),
          getTechnicians(),
          getProductNames(),
        ])

        if (!isMounted) return

        setCustomers(nextCustomers)
        setTechnicians(nextTechnicians)
        setProductNames(nextProductNames)
      } catch (error) {
        if (!isMounted) return

        setLoadError(error instanceof Error ? error.message : 'Unable to load customers or technicians.')
      }
    }

    void loadFormOptions()

    return () => {
      isMounted = false
    }
  }, [])

  const customerOptions = useMemo(() => customers.map((customer) => ({ customer, name: getCustomerName(customer) })), [customers])

  const selectedCustomer = customers.find((customer) => customer.id === formData.customerId)
  const isPrimaryPhoneReadonly = Boolean(selectedCustomer && formData.phonePrimary)
  const isAreaReadonly = Boolean(selectedCustomer && getCustomerArea(selectedCustomer))

  const updateField = (field: keyof ServiceRequestFormData, value: string) => {
    setFormData((current) => ({ ...current, [field]: value }))
  }

  const handleCustomerChange = (value: string) => {
    const matchedOption = customerOptions.find((option) => normalizeText(option.name) === normalizeText(value))

    if (matchedOption) {
      applyCustomer(matchedOption.customer)
      return
    }

    setFormData((current) => ({
      ...current,
      customerId: '',
      customerName: value,
      phonePrimary: current.customerId ? '' : current.phonePrimary,
      area: current.customerId ? '' : current.area,
    }))
  }

  const applyCustomer = (customer: Customer) => {
    setFormData((current) => ({
      ...current,
      customerId: customer.id,
      customerName: getCustomerName(customer),
      phonePrimary: getCustomerPrimaryPhone(customer),
      area: getCustomerArea(customer),
    }))
  }

  const handleTechnicianChange = (value: string) => {
    const technician = technicians.find((option) => option.name.toLowerCase() === value.trim().toLowerCase())

    setFormData((current) => ({
      ...current,
      technician: value,
      technicianId: technician?.id ?? '',
    }))
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!formData.customerName.trim()) {
      setLoadError('Customer is required.')
      return
    }

    await onSubmit({
      ...formData,
      customerName: formData.customerName.trim(),
      phonePrimary: formData.phonePrimary.trim(),
      phoneAlternate: showAlternatePhone ? formData.phoneAlternate.trim() : '',
      area: formData.area.trim(),
      technician: formData.technician.trim(),
      technicianId: formData.technicianId,
    })
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/35 px-4 py-6">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-md border bg-card admin-card-shadow">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-card px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {request ? 'Edit Service Request' : 'New Service Request'}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Request ID is generated automatically when a request is created.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close modal"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto scroll-smooth p-5">
            {loadError ? (
              <p className="mb-4 rounded-md border border-[#ffd0d7] bg-[#fff6f7] px-3 py-2 text-sm font-medium text-primary">
                {loadError}
              </p>
            ) : null}

            <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Title" value={formData.title} onChange={(value) => updateField('title', value)} required />
            <label>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Product Name
              </span>
              <input
                list="service-request-products"
                value={formData.productName}
                onChange={(event) => updateField('productName', event.target.value)}
                placeholder="Select or type product"
                className="h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
              <datalist id="service-request-products">
                {productNames.map((productName) => (
                  <option key={productName} value={productName} />
                ))}
              </datalist>
            </label>

            <label className="md:col-span-2">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Customer <span className="text-primary">*</span>
              </span>
              <input
                list="service-request-customers"
                value={formData.customerName}
                required
                onChange={(event) => handleCustomerChange(event.target.value)}
                placeholder="Select or type customer"
                className="h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
              <datalist id="service-request-customers">
                {customerOptions.map((option) => (
                  <option key={option.customer.id} value={option.name} />
                ))}
              </datalist>
            </label>

            <FormField
              wrapperClassName="md:col-span-2"
              label="Primary Phone"
              value={formData.phonePrimary}
              onChange={(value) => updateField('phonePrimary', value)}
              readOnly={isPrimaryPhoneReadonly}
            />
            <div className="md:col-span-2">
              {showAlternatePhone ? (
                <div className="space-y-2">
                  <FormField
                    label="Alternate Phone"
                    value={formData.phoneAlternate}
                    onChange={(value) => updateField('phoneAlternate', value)}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updateField('phoneAlternate', '')
                      setShowAlternatePhone(false)
                    }}
                    className="cursor-pointer text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
                  >
                    Remove alternate phone
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAlternatePhone(true)}
                  className="inline-flex h-9 cursor-pointer items-center rounded-md border bg-card px-3 text-sm font-medium text-primary transition-colors hover:bg-muted"
                >
                  + Add alternate phone
                </button>
              )}
            </div>
            <FormField
              wrapperClassName="md:col-span-2"
              label="Area"
              value={formData.area}
              onChange={(value) => updateField('area', value)}
              readOnly={isAreaReadonly}
            />
            <FormField
              label="Requested Date"
              type="date"
              value={formData.requestedDate}
              onChange={(value) => updateField('requestedDate', value)}
              required
            />
            <FormField
              label="Visit Time"
              type="time"
              value={formData.visitTime}
              onChange={(value) => updateField('visitTime', value)}
              required
            />

            <label>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Technician
              </span>
              <input
                list="service-request-technicians"
                value={formData.technician}
                onChange={(event) => handleTechnicianChange(event.target.value)}
                placeholder="Select or type technician"
                className="h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
              <datalist id="service-request-technicians">
                {technicians.map((technician) => (
                  <option key={technician.id} value={technician.name} />
                ))}
              </datalist>
            </label>

            <SelectField
              label="Priority"
              value={formData.priority}
              options={priorityOptions}
              onChange={(value) => updateField('priority', value)}
            />
            <SelectField
              wrapperClassName="md:col-span-2"
              label="Status"
              value={formData.status}
              options={statusOptions}
              onChange={(value) => updateField('status', value)}
            />
            <label className="md:col-span-2">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Note
              </span>
              <textarea
                value={formData.note}
                onChange={(event) => updateField('note', event.target.value)}
                rows={4}
                className="w-full resize-none rounded-md border bg-card px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </label>
            </div>
          </div>

          <div className="sticky bottom-0 z-10 flex flex-col-reverse gap-2 border-t bg-card px-5 py-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : request ? 'Update Request' : 'Create Request'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

function getInitialFormData(request: ServiceRequest | null): ServiceRequestFormData {
  if (!request) return emptyForm

  return {
    title: request.title,
    productName: request.productName,
    customerId: request.customerId,
    customerName: request.customerName,
    phonePrimary: request.phonePrimary,
    phoneAlternate: request.phoneAlternate,
    area: request.area,
    visitTime: request.visitTime,
    requestedDate: request.requestedDate,
    technician: request.technician,
    technicianId: request.technicianId,
    priority: request.priority,
    status: request.status === 'Closed' ? 'Done' : request.status,
    note: request.note,
  }
}

function getCustomerName(customer: Customer) {
  const rawCustomer = customer as Customer & { customerName?: string }
  return rawCustomer.name || rawCustomer.customerName || ''
}

function getCustomerPrimaryPhone(customer: Customer) {
  const rawCustomer = customer as Customer & { phonePrimary?: string }
  return rawCustomer.phone || rawCustomer.phonePrimary || ''
}

function getCustomerArea(customer: Customer) {
  const rawCustomer = customer as Customer & { address?: string }
  return rawCustomer.area || rawCustomer.address || ''
}

async function getProductNames() {
  try {
    const snapshot = await getDocs(collection(db, 'products'))
    const productNames = snapshot.docs
      .map((productDoc) => {
        const data = productDoc.data()
        return String(data.productName ?? data.name ?? data.title ?? data.model ?? '').trim()
      })
      .filter(Boolean)

    return Array.from(new Set(productNames)).sort((first, second) => first.localeCompare(second))
  } catch {
    return []
  }
}

function normalizeText(value: string) {
  return value.trim().toLowerCase()
}

type FormFieldProps = {
  label: string
  value: string
  type?: string
  required?: boolean
  readOnly?: boolean
  wrapperClassName?: string
  onChange: (value: string) => void
}

function FormField({
  label,
  value,
  type = 'text',
  required = false,
  readOnly = false,
  wrapperClassName,
  onChange,
}: FormFieldProps) {
  return (
    <label className={wrapperClassName}>
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {label}
        {required ? <span className="text-primary"> *</span> : null}
      </span>
      <input
        type={type}
        value={value}
        required={required}
        readOnly={readOnly}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground read-only:bg-muted/45 focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </label>
  )
}

type SelectFieldProps = {
  label: string
  value: string
  options: string[]
  wrapperClassName?: string
  onChange: (value: string) => void
}

function SelectField({ label, value, options, wrapperClassName, onChange }: SelectFieldProps) {
  return (
    <label className={wrapperClassName}>
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {label} <span className="text-primary">*</span>
      </span>
      <select
        value={value}
        required
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}
