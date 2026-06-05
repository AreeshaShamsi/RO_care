import { Fragment, type FormEvent, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  ChevronDown,
  Trash2,
  Download,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  UserCog,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Popup } from '@/components/ui/popup'
import type { Customer } from '@/data/customers'
import type { Technician, TechnicianStatus } from '@/data/technicians'
import { cn } from '@/lib/utils'
import { getCustomers } from '@/services/customerService'
import {
  createAssignment,
  deleteAssignment,
  getAssignmentsByTechnicianId,
  updateAssignment,
} from '@/services/serviceAssignmentService'
import {
  createTechnician,
  deleteTechnician,
  getTechnicians,
  updateTechnician,
  type TechnicianData,
} from '@/services/technicianService'
import type {
  AssignmentPriority,
  AssignmentStatus,
  ServiceAssignment,
  ServiceAssignmentData,
} from '@/types/serviceAssignment'

const statusOptions: Array<TechnicianStatus | 'All'> = ['All', 'Available', 'On Job', 'Off Duty']

const technicianTableHeaders = [
  '',
  'Code',
  'Technician',
  'Phone',
  'Area',
  'Actions',
]

const assignmentTableHeaders = [
  'Request ID',
  'Customer Name',
  'Customer Phone',
  'Service Type',
  'Date',
  'Time Slot',
  'Area',
  'Priority',
  'Status',
  'Actions',
]

const priorityOptions: AssignmentPriority[] = ['low', 'medium', 'high', 'urgent']
const assignmentStatusOptions: AssignmentStatus[] = ['assigned', 'in-progress', 'completed', 'cancelled']
const serviceTypeOptions = ['Regular Service', 'Filter Change', 'Leakage Repair', 'Installation', 'TDS Check', 'Other']

type AssignmentState = {
  items: ServiceAssignment[]
  isLoading: boolean
}

export function Technicians() {
  const [technicians, setTechnicians] = useState<Technician[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [assignmentsByTechnicianId, setAssignmentsByTechnicianId] = useState<Record<string, AssignmentState>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isSavingAssignment, setIsSavingAssignment] = useState(false)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<TechnicianStatus | 'All'>('All')
  const [isAddTechnicianOpen, setIsAddTechnicianOpen] = useState(false)
  const [editingTechnician, setEditingTechnician] = useState<Technician | null>(null)
  const [expandedTechnicianId, setExpandedTechnicianId] = useState<string | null>(null)
  const [assigningTechnician, setAssigningTechnician] = useState<Technician | null>(null)
  const [editingAssignment, setEditingAssignment] = useState<ServiceAssignment | null>(null)

  useEffect(() => {
    let isMounted = true

    void getTechnicians()
      .then((loadedTechnicians) => {
        if (isMounted) {
          setTechnicians(loadedTechnicians)
        }
      })
      .catch((error: unknown) => {
        toast.error('Could not load technicians')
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
  }, [])

  useEffect(() => {
    let isMounted = true

    void getCustomers()
      .then((loadedCustomers) => {
        if (isMounted) {
          setCustomers(loadedCustomers)
        }
      })
      .catch((error: unknown) => {
        toast.error('Could not load customers for assignment')
        console.error(error)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const selectedTechnician = editingTechnician
  const isTechnicianFormOpen = isAddTechnicianOpen || selectedTechnician !== null

  const closeTechnicianForm = () => {
    setIsAddTechnicianOpen(false)
    setEditingTechnician(null)
  }

  const loadTechnicianAssignments = async (technicianId: string) => {
    setAssignmentsByTechnicianId((currentAssignments) => ({
      ...currentAssignments,
      [technicianId]: {
        items: currentAssignments[technicianId]?.items ?? [],
        isLoading: true,
      },
    }))

    try {
      const assignments = await getAssignmentsByTechnicianId(technicianId)

      setAssignmentsByTechnicianId((currentAssignments) => ({
        ...currentAssignments,
        [technicianId]: {
          items: assignments,
          isLoading: false,
        },
      }))
    } catch (error) {
      toast.error('Could not load assignments')
      console.error(error)
      setAssignmentsByTechnicianId((currentAssignments) => ({
        ...currentAssignments,
        [technicianId]: {
          items: currentAssignments[technicianId]?.items ?? [],
          isLoading: false,
        },
      }))
    }
  }

  const toggleTechnicianAssignments = (technician: Technician) => {
    const nextExpandedId = expandedTechnicianId === technician.id ? null : technician.id
    setExpandedTechnicianId(nextExpandedId)

    if (nextExpandedId && !assignmentsByTechnicianId[technician.id]) {
      void loadTechnicianAssignments(technician.id)
    }
  }

  const openAssignmentForm = (technician: Technician) => {
    setAssigningTechnician(technician)
    setEditingAssignment(null)
  }

  const openEditAssignmentForm = (technician: Technician, assignment: ServiceAssignment) => {
    setAssigningTechnician(technician)
    setEditingAssignment(assignment)
  }

  const closeAssignmentForm = () => {
    setAssigningTechnician(null)
    setEditingAssignment(null)
  }

  const handleSaveTechnician = async (technicianData: TechnicianData) => {
    try {
      setIsSaving(true)

      if (selectedTechnician) {
        await updateTechnician(selectedTechnician.id, technicianData)
        setTechnicians((currentTechnicians) =>
          currentTechnicians.map((technician) =>
            technician.id === selectedTechnician.id ? { ...technician, ...technicianData } : technician,
          ),
        )
        toast.success('Technician updated successfully')
      } else {
        const technicianId = await createTechnician(technicianData)
        setTechnicians((currentTechnicians) => [...currentTechnicians, { id: technicianId, ...technicianData }])
        toast.success('Technician created successfully')
      }

      closeTechnicianForm()
    } catch (error) {
      toast.error(selectedTechnician ? 'Could not update technician' : 'Could not create technician')
      console.error(error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteTechnician = async (technician: Technician) => {
    const confirmed = window.confirm(`Delete ${technician.name}? This cannot be undone.`)

    if (!confirmed) {
      return
    }

    try {
      await deleteTechnician(technician.id)
      setTechnicians((currentTechnicians) => currentTechnicians.filter((item) => item.id !== technician.id))
      toast.success('Technician deleted successfully')
    } catch (error) {
      toast.error('Could not delete technician')
      console.error(error)
    }
  }

  const handleSaveAssignment = async (assignmentData: ServiceAssignmentData) => {
    if (!assigningTechnician) {
      return
    }

    const validationMessage = getAssignmentValidationMessage(assignmentData)

    if (validationMessage) {
      toast.error(validationMessage)
      return
    }

    try {
      setIsSavingAssignment(true)

      if (editingAssignment) {
        await updateAssignment(editingAssignment.id, assignmentData)
        toast.success('Assignment updated successfully')
      } else {
        await createAssignment(assignmentData)
        toast.success('Assignment created successfully')
      }

      await loadTechnicianAssignments(assigningTechnician.id)
      closeAssignmentForm()
    } catch (error) {
      toast.error(editingAssignment ? 'Could not update assignment' : 'Could not create assignment')
      console.error(error)
    } finally {
      setIsSavingAssignment(false)
    }
  }

  const handleDeleteAssignment = async (technician: Technician, assignment: ServiceAssignment) => {
    const confirmed = window.confirm(`Delete assignment ${assignment.serviceRequestId}? This cannot be undone.`)

    if (!confirmed) {
      return
    }

    try {
      await deleteAssignment(assignment.id)
      await loadTechnicianAssignments(technician.id)
      toast.success('Assignment deleted successfully')
    } catch (error) {
      toast.error('Could not delete assignment')
      console.error(error)
    }
  }

  const handleMarkAssignmentCompleted = async (technician: Technician, assignment: ServiceAssignment) => {
    try {
      await updateAssignment(assignment.id, { status: 'completed' })
      await loadTechnicianAssignments(technician.id)
      toast.success('Assignment marked completed')
    } catch (error) {
      toast.error('Could not update assignment')
      console.error(error)
    }
  }

  const filteredTechnicians = useMemo(() => {
    const query = search.trim().toLowerCase()

    return technicians.filter((technician) => {
      const matchesStatus = status === 'All' || technician.status === status
      const matchesSearch =
        query.length === 0 ||
        [technician.id, technician.name, technician.phone, technician.area]
          .join(' ')
          .toLowerCase()
          .includes(query)

      return matchesStatus && matchesSearch
    })
  }, [technicians, search, status])

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal text-foreground sm:text-[28px]">
            Technicians
          </h1>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Button type="button" variant="outline" className="w-full sm:w-auto">
            <Download size={16} strokeWidth={1.75} />
            Export
          </Button>
          <Button type="button" className="w-full sm:w-auto" onClick={() => setIsAddTechnicianOpen(true)}>
            <Plus size={16} strokeWidth={1.75} />
            Add Technician
          </Button>
        </div>
      </section>

      <Card>
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle className="text-[15px] font-medium">Technician List</CardTitle>
            <p className="mt-2 text-sm text-muted-foreground">
              Showing {filteredTechnicians.length} of {technicians.length} technicians
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative block sm:w-[320px]">
              <Search
                size={17}
                strokeWidth={1.75}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search code, name, phone, area"
                className="h-10 w-full rounded-md border bg-card pl-10 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as TechnicianStatus | 'All')}
              className="h-10 rounded-md border bg-card px-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
            >
              {statusOptions.map((option) => (
                <option key={option} value={option}>
                  {option === 'All' ? 'All Status' : option}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid min-h-[220px] place-items-center rounded-md border bg-muted/35 px-4 text-center">
              <p className="font-semibold text-foreground">Loading technicians...</p>
            </div>
          ) : filteredTechnicians.length > 0 ? (
            <>
              <TechniciansTable
                technicians={filteredTechnicians}
                assignmentsByTechnicianId={assignmentsByTechnicianId}
                expandedTechnicianId={expandedTechnicianId}
                onToggleAssignments={toggleTechnicianAssignments}
                onAssignTechnician={openAssignmentForm}
                onEditTechnician={setEditingTechnician}
                onDeleteTechnician={(technician) => void handleDeleteTechnician(technician)}
                onEditAssignment={openEditAssignmentForm}
                onDeleteAssignment={(technician, assignment) => void handleDeleteAssignment(technician, assignment)}
                onMarkAssignmentCompleted={(technician, assignment) =>
                  void handleMarkAssignmentCompleted(technician, assignment)
                }
              />
              <TechniciansCards
                technicians={filteredTechnicians}
                onAssignTechnician={openAssignmentForm}
                onEditTechnician={setEditingTechnician}
                onDeleteTechnician={(technician) => void handleDeleteTechnician(technician)}
              />
            </>
          ) : (
            <div className="grid min-h-[220px] place-items-center rounded-md border bg-muted/35 px-4 text-center">
              <div>
                <p className="font-semibold text-foreground">No technicians found</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Try another name, area, skill, or status.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      <Popup
        open={isTechnicianFormOpen}
        title={selectedTechnician ? 'Edit Technician' : 'Add Technician'}
        description="Enter technician contact, skill, schedule, and workload details."
        onClose={closeTechnicianForm}
        footer={
          <>
            <Button type="button" variant="outline" onClick={closeTechnicianForm} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" form="technician-form" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save Technician'}
            </Button>
          </>
        }
      >
        <TechnicianForm
          key={selectedTechnician?.id ?? 'new-technician'}
          technician={selectedTechnician}
          onSubmit={(data) => void handleSaveTechnician(data)}
        />
      </Popup>
      <Popup
        open={assigningTechnician !== null}
        title={editingAssignment ? 'Edit Assignment' : 'Assign Service'}
        description="Enter service request, customer, schedule, and priority details."
        onClose={closeAssignmentForm}
        footer={
          <>
            <Button type="button" variant="outline" onClick={closeAssignmentForm} disabled={isSavingAssignment}>
              Cancel
            </Button>
            <Button type="submit" form="assignment-form" disabled={isSavingAssignment}>
              {isSavingAssignment ? 'Saving...' : 'Save Assignment'}
            </Button>
          </>
        }
      >
        {assigningTechnician ? (
          <AssignmentForm
            key={editingAssignment?.id ?? assigningTechnician.id}
            technician={assigningTechnician}
            assignment={editingAssignment}
            customers={customers}
            onSubmit={(data) => void handleSaveAssignment(data)}
          />
        ) : null}
      </Popup>
    </div>
  )
}

type TechnicianListProps = {
  technicians: Technician[]
  onAssignTechnician: (technician: Technician) => void
  onEditTechnician: (technician: Technician) => void
  onDeleteTechnician: (technician: Technician) => void
}

type TechnicianTableProps = TechnicianListProps & {
  assignmentsByTechnicianId: Record<string, AssignmentState>
  expandedTechnicianId: string | null
  onToggleAssignments: (technician: Technician) => void
  onEditAssignment: (technician: Technician, assignment: ServiceAssignment) => void
  onDeleteAssignment: (technician: Technician, assignment: ServiceAssignment) => void
  onMarkAssignmentCompleted: (technician: Technician, assignment: ServiceAssignment) => void
}

function TechniciansTable({
  technicians: tableTechnicians,
  assignmentsByTechnicianId,
  expandedTechnicianId,
  onToggleAssignments,
  onAssignTechnician,
  onEditTechnician,
  onDeleteTechnician,
  onEditAssignment,
  onDeleteAssignment,
  onMarkAssignmentCompleted,
}: TechnicianTableProps) {
  return (
    <div className="hidden overflow-x-auto rounded-md border lg:block">
      <table className="w-full min-w-[760px] border-collapse text-left text-sm">
        <thead className="bg-muted">
          <tr>
            {technicianTableHeaders.map((header) => (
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
          {tableTechnicians.map((technician) => {
            const isExpanded = expandedTechnicianId === technician.id
            const assignmentState = assignmentsByTechnicianId[technician.id]

            return (
              <Fragment key={technician.id}>
                <tr className="bg-card transition-colors hover:bg-muted/55">
                  <td className="border-b px-4 py-4">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={isExpanded ? `Hide ${technician.id} assignments` : `Show ${technician.id} assignments`}
                      onClick={() => onToggleAssignments(technician)}
                    >
                      <ChevronDown
                        size={16}
                        strokeWidth={1.75}
                        className={cn('transition-transform', isExpanded && 'rotate-180')}
                      />
                    </Button>
                  </td>
                  <td className="border-b px-4 py-4 font-medium text-muted-foreground">{technician.id}</td>
                  <td className="border-b px-4 py-4">
                    <p className="font-semibold text-foreground">{technician.name}</p>
                  </td>
                  <td className="border-b px-4 py-4 text-muted-foreground">{technician.phone}</td>
                  <td className="border-b px-4 py-4 text-muted-foreground">{technician.area}</td>
                  <td className="border-b px-4 py-4">
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" variant="outline">
                        <Phone size={15} strokeWidth={1.75} />
                        Call
                      </Button>
                      <Button type="button" size="sm" variant="secondary" onClick={() => onAssignTechnician(technician)}>
                        <UserCog size={15} strokeWidth={1.75} />
                        Assign
                      </Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => onEditTechnician(technician)}>
                        <Pencil size={15} strokeWidth={1.75} />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="text-primary hover:text-primary"
                        onClick={() => onDeleteTechnician(technician)}
                      >
                        <Trash2 size={15} strokeWidth={1.75} />
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
                {isExpanded ? (
                  <tr className="bg-muted/25">
                    <td colSpan={technicianTableHeaders.length} className="border-b px-4 py-4">
                      <AssignmentsSubTable
                        technician={technician}
                        assignments={assignmentState?.items ?? []}
                        isLoading={assignmentState?.isLoading ?? false}
                        onEditAssignment={onEditAssignment}
                        onDeleteAssignment={onDeleteAssignment}
                        onMarkAssignmentCompleted={onMarkAssignmentCompleted}
                      />
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function TechniciansCards({
  technicians: cardTechnicians,
  onAssignTechnician,
  onEditTechnician,
  onDeleteTechnician,
}: TechnicianListProps) {
  const [expandedTechnicianId, setExpandedTechnicianId] = useState<string | null>(null)

  return (
    <div className="space-y-3 lg:hidden">
      {cardTechnicians.map((technician) => {
        const isExpanded = expandedTechnicianId === technician.id

        return (
          <div
            key={technician.id}
            className={cn(
              'rounded-md border p-4',
              technician.status === 'Available' && 'border-[#c8f3e4] bg-[#f3fdf9]',
              technician.status === 'On Job' && 'border-[#ffe2b8] bg-[#fffbf2]',
              technician.status === 'Off Duty' && 'border-[#e4e7ed] bg-[#f8f8fb]',
            )}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/70 pb-3">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-foreground">{technician.name}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="rounded bg-card/70 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    {technician.id}
                  </span>
                  <TechnicianStatusBadge status={technician.status} />
                </div>
              </div>
              <span
                className={cn(
                  'grid h-9 w-9 shrink-0 place-items-center rounded-md',
                  technician.status === 'Available' && 'bg-[#ecfbf6] text-secondary',
                  technician.status === 'On Job' && 'bg-[#fff6e7] text-[#ff9f43]',
                  technician.status === 'Off Duty' && 'bg-muted text-muted-foreground',
                )}
              >
                <UserCog size={18} strokeWidth={1.75} />
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <TechnicianQuickFact icon={Phone} label="Phone" value={technician.phone} />
              <TechnicianQuickFact icon={MapPin} label="Area" value={technician.area} />
            </div>

            <button
              type="button"
              onClick={() => setExpandedTechnicianId(isExpanded ? null : technician.id)}
              className="mt-3 flex w-full cursor-pointer items-center justify-between gap-3 rounded-md border bg-card/75 px-3 py-2 text-left transition-colors hover:bg-card"
            >
              <span>
                <span className="block text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  {isExpanded ? 'Hide details' : 'Details'}
                </span>
                <span className="mt-0.5 block text-sm font-semibold text-foreground">
                  {technician.currentTask}
                </span>
              </span>
              <ChevronDown
                size={16}
                strokeWidth={1.75}
                className={cn('shrink-0 text-muted-foreground transition-transform', isExpanded && 'rotate-180')}
              />
            </button>

            {isExpanded ? (
              <>
                <div className="mt-3 grid gap-2 rounded-md border bg-card/75 p-3 text-sm">
                  <TechnicianInfoLine icon={UserCog} label="Skill" text={technician.skill} strong />
                  <TechnicianInfoLine icon={Plus} label="Next Visit" text={technician.nextVisit} />
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="rounded-md bg-muted/70 px-2 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        Jobs
                      </p>
                      <p className="mt-1 font-semibold text-foreground">{technician.todayJobs}</p>
                    </div>
                    <div className="rounded-md bg-muted/70 px-2 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        Done
                      </p>
                      <p className="mt-1 font-semibold text-foreground">{technician.completedJobs}</p>
                    </div>
                    <div className="rounded-md bg-muted/70 px-2 py-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                        Rating
                      </p>
                      <p className="mt-1 font-semibold text-foreground">{technician.rating}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Button type="button" size="sm" variant="outline" className="w-full">
                    <Phone size={15} strokeWidth={1.75} />
                    Call
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="w-full"
                    onClick={() => onAssignTechnician(technician)}
                  >
                    <UserCog size={15} strokeWidth={1.75} />
                    Assign
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => onEditTechnician(technician)}
                  >
                    <Pencil size={15} strokeWidth={1.75} />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-full text-primary hover:text-primary"
                    onClick={() => onDeleteTechnician(technician)}
                  >
                    <Trash2 size={15} strokeWidth={1.75} />
                    Delete
                  </Button>
                </div>
              </>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

function AssignmentsSubTable({
  technician,
  assignments,
  isLoading,
  onEditAssignment,
  onDeleteAssignment,
  onMarkAssignmentCompleted,
}: {
  technician: Technician
  assignments: ServiceAssignment[]
  isLoading: boolean
  onEditAssignment: (technician: Technician, assignment: ServiceAssignment) => void
  onDeleteAssignment: (technician: Technician, assignment: ServiceAssignment) => void
  onMarkAssignmentCompleted: (technician: Technician, assignment: ServiceAssignment) => void
}) {
  if (isLoading) {
    return (
      <div className="grid min-h-[120px] place-items-center rounded-md border bg-card px-4 text-center">
        <p className="font-semibold text-foreground">Loading assignments...</p>
      </div>
    )
  }

  if (assignments.length === 0) {
    return (
      <div className="grid min-h-[120px] place-items-center rounded-md border bg-card px-4 text-center">
        <p className="font-semibold text-foreground">No assignments found</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-md border bg-card">
      <table className="w-full min-w-[1180px] border-collapse text-left text-xs">
        <thead className="bg-muted">
          <tr>
            {assignmentTableHeaders.map((header) => (
              <th
                key={header}
                className="border-b px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {assignments.map((assignment) => (
            <tr key={assignment.id} className="transition-colors hover:bg-muted/45">
              <td className="border-b px-3 py-3 font-medium text-muted-foreground">{assignment.serviceRequestId}</td>
              <td className="border-b px-3 py-3">
                <p className="font-semibold text-foreground">{assignment.customerName}</p>
              </td>
              <td className="border-b px-3 py-3 text-muted-foreground">{assignment.customerPhone}</td>
              <td className="border-b px-3 py-3 text-muted-foreground">{assignment.serviceType}</td>
              <td className="border-b px-3 py-3 text-muted-foreground">{assignment.serviceDate}</td>
              <td className="border-b px-3 py-3 text-muted-foreground">{assignment.timeSlot}</td>
              <td className="border-b px-3 py-3 text-muted-foreground">{assignment.area}</td>
              <td className="border-b px-3 py-3">
                <AssignmentPriorityBadge priority={assignment.priority} />
              </td>
              <td className="border-b px-3 py-3">
                <AssignmentStatusBadge status={assignment.status} />
              </td>
              <td className="border-b px-3 py-3">
                <div className="flex min-w-[260px] flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onEditAssignment(technician, assignment)}
                  >
                    <Pencil size={14} strokeWidth={1.75} />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={assignment.status === 'completed'}
                    onClick={() => onMarkAssignmentCompleted(technician, assignment)}
                  >
                    Complete
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-primary hover:text-primary"
                    onClick={() => onDeleteAssignment(technician, assignment)}
                  >
                    <Trash2 size={14} strokeWidth={1.75} />
                    Delete
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const emptyTechnicianData: TechnicianData = {
  name: '',
  phone: '',
  area: '',
  skill: '',
  status: 'Available',
  todayJobs: 0,
  completedJobs: 0,
  rating: 0,
  nextVisit: '',
  currentTask: '',
}

function getTechnicianFormData(technician: Technician | null): TechnicianData {
  if (!technician) {
    return emptyTechnicianData
  }

  return {
    name: technician.name,
    phone: technician.phone,
    area: technician.area,
    skill: technician.skill,
    status: technician.status,
    todayJobs: technician.todayJobs,
    completedJobs: technician.completedJobs,
    rating: technician.rating,
    nextVisit: technician.nextVisit,
    currentTask: technician.currentTask,
  }
}

function TechnicianForm({
  technician,
  onSubmit,
}: {
  technician: Technician | null
  onSubmit: (technicianData: TechnicianData) => void
}) {
  const [formData, setFormData] = useState<TechnicianData>(() => getTechnicianFormData(technician))

  const updateField = (field: keyof TechnicianData, value: string) => {
    setFormData((currentData) => ({
      ...currentData,
      [field]: ['todayJobs', 'completedJobs', 'rating'].includes(field) ? Number(value) : value,
    }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(formData)
  }

  return (
    <form id="technician-form" className="space-y-5" onSubmit={handleSubmit}>
      <div className="grid gap-4 md:grid-cols-2">
        <TechnicianFormField label="Technician Name" value={formData.name} onChange={(value) => updateField('name', value)} required />
        <TechnicianFormField label="Phone Number" value={formData.phone} onChange={(value) => updateField('phone', value)} required />
        <TechnicianFormField label="Area" value={formData.area} onChange={(value) => updateField('area', value)} required />
        <TechnicianFormField label="Skill" value={formData.skill} onChange={(value) => updateField('skill', value)} required />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-muted-foreground">Status</span>
          <select
            value={formData.status}
            onChange={(event) => updateField('status', event.target.value as TechnicianStatus)}
            className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          >
            {statusOptions
              .filter((option) => option !== 'All')
              .map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
          </select>
        </label>
        <TechnicianFormField label="Next Visit" value={formData.nextVisit} onChange={(value) => updateField('nextVisit', value)} required />
        <TechnicianFormField label="Current Task" value={formData.currentTask} onChange={(value) => updateField('currentTask', value)} required />
        <TechnicianFormField label="Rating" type="number" value={formData.rating.toString()} onChange={(value) => updateField('rating', value)} min="0" step="0.1" />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <TechnicianFormField label="Today's Jobs" type="number" value={formData.todayJobs.toString()} onChange={(value) => updateField('todayJobs', value)} min="0" />
        <TechnicianFormField label="Completed Jobs" type="number" value={formData.completedJobs.toString()} onChange={(value) => updateField('completedJobs', value)} min="0" />
      </div>
    </form>
  )
}

function TechnicianFormField({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
  min,
  step,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  required?: boolean
  min?: string
  step?: string
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        min={min}
        step={step}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
    </label>
  )
}

const emptyAssignmentData: ServiceAssignmentData = {
  technicianId: '',
  technicianCode: '',
  technicianName: '',
  customerMode: 'existing',
  customerId: '',
  customerName: '',
  customerPhone: '',
  serviceRequestId: '',
  serviceType: serviceTypeOptions[0],
  serviceDate: '',
  timeSlot: '',
  area: '',
  address: '',
  priority: 'medium',
  status: 'assigned',
  notes: '',
}

function getAssignmentFormData(
  technician: Technician,
  assignment: ServiceAssignment | null,
): ServiceAssignmentData {
  if (assignment) {
    return {
      technicianId: assignment.technicianId,
      technicianCode: assignment.technicianCode,
      technicianName: assignment.technicianName,
      customerMode: assignment.customerMode,
      customerId: assignment.customerId,
      customerName: assignment.customerName,
      customerPhone: assignment.customerPhone,
      serviceRequestId: assignment.serviceRequestId,
      serviceType: assignment.serviceType,
      serviceDate: assignment.serviceDate,
      timeSlot: assignment.timeSlot,
      area: assignment.area,
      address: assignment.address,
      priority: assignment.priority,
      status: assignment.status,
      notes: assignment.notes,
    }
  }

  return {
    ...emptyAssignmentData,
    technicianId: technician.id,
    technicianCode: technician.id,
    technicianName: technician.name,
  }
}

function AssignmentForm({
  technician,
  assignment,
  customers,
  onSubmit,
}: {
  technician: Technician
  assignment: ServiceAssignment | null
  customers: Customer[]
  onSubmit: (assignmentData: ServiceAssignmentData) => void
}) {
  const [formData, setFormData] = useState<ServiceAssignmentData>(() =>
    getAssignmentFormData(technician, assignment),
  )

  const updateField = (field: keyof ServiceAssignmentData, value: string) => {
    setFormData((currentData) => ({
      ...currentData,
      [field]: value,
    }))
  }

  const handleCustomerModeChange = (customerMode: ServiceAssignmentData['customerMode']) => {
    setFormData((currentData) => ({
      ...currentData,
      customerMode,
      customerId: customerMode === 'manual' ? '' : currentData.customerId,
      customerName: customerMode === 'manual' ? '' : currentData.customerName,
      customerPhone: customerMode === 'manual' ? '' : currentData.customerPhone,
      area: customerMode === 'manual' ? '' : currentData.area,
      address: customerMode === 'manual' ? '' : currentData.address,
    }))
  }

  const handleCustomerChange = (customerId: string) => {
    const selectedCustomer = customers.find((customer) => customer.id === customerId)
    const customerWithAddress = selectedCustomer as (Customer & { address?: string }) | undefined

    setFormData((currentData) => ({
      ...currentData,
      customerMode: 'existing',
      customerId,
      customerName: selectedCustomer?.name ?? '',
      customerPhone: selectedCustomer?.phone ?? '',
      area: selectedCustomer?.area ?? '',
      address: customerWithAddress?.address ?? currentData.address,
    }))
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit(formData)
  }

  return (
    <form id="assignment-form" className="space-y-5" onSubmit={handleSubmit}>
      <div className="grid gap-4 md:grid-cols-3">
        <ReadonlyFormField label="Technician ID" value={formData.technicianId} />
        <ReadonlyFormField label="Technician Code" value={formData.technicianCode} />
        <ReadonlyFormField label="Technician Name" value={formData.technicianName} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-muted-foreground">Customer Mode</span>
          <select
            value={formData.customerMode}
            onChange={(event) => handleCustomerModeChange(event.target.value as ServiceAssignmentData['customerMode'])}
            className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          >
            <option value="existing">Existing Customer</option>
            <option value="manual">Manual Entry</option>
          </select>
        </label>

        {formData.customerMode === 'existing' ? (
          <label className="block">
            <span className="text-sm font-medium text-muted-foreground">Customer</span>
            <select
              value={formData.customerId}
              onChange={(event) => handleCustomerChange(event.target.value)}
              className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            >
              <option value="">Select Customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} ({customer.id})
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <TechnicianFormField label="Customer Name" value={formData.customerName} onChange={(value) => updateField('customerName', value)} required />
        <TechnicianFormField label="Customer Phone" value={formData.customerPhone} onChange={(value) => updateField('customerPhone', value)} required />
        <TechnicianFormField label="Area" value={formData.area} onChange={(value) => updateField('area', value)} required />
        <TechnicianFormField label="Address" value={formData.address} onChange={(value) => updateField('address', value)} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <TechnicianFormField label="Service Request ID" value={formData.serviceRequestId} onChange={(value) => updateField('serviceRequestId', value)} />
        <label className="block">
          <span className="text-sm font-medium text-muted-foreground">Service Type</span>
          <select
            value={formData.serviceType}
            required
            onChange={(event) => updateField('serviceType', event.target.value)}
            className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          >
            {serviceTypeOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <TechnicianFormField label="Service Date" type="date" value={formData.serviceDate} onChange={(value) => updateField('serviceDate', value)} required />
        <TechnicianFormField label="Time Slot" value={formData.timeSlot} onChange={(value) => updateField('timeSlot', value)} required />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-muted-foreground">Priority</span>
          <select
            value={formData.priority}
            onChange={(event) => updateField('priority', event.target.value as AssignmentPriority)}
            className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          >
            {priorityOptions.map((option) => (
              <option key={option} value={option}>
                {formatAssignmentLabel(option)}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-medium text-muted-foreground">Status</span>
          <select
            value={formData.status}
            onChange={(event) => updateField('status', event.target.value as AssignmentStatus)}
            className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          >
            {assignmentStatusOptions.map((option) => (
              <option key={option} value={option}>
                {formatAssignmentLabel(option)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="text-sm font-medium text-muted-foreground">Notes</span>
        <textarea
          value={formData.notes}
          onChange={(event) => updateField('notes', event.target.value)}
          className="mt-2 min-h-24 w-full rounded-md border bg-card px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
      </label>
    </form>
  )
}

function ReadonlyFormField({ label, value }: { label: string; value: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <input
        type="text"
        value={value}
        readOnly
        className="mt-2 h-10 w-full rounded-md border bg-muted/45 px-3 text-sm text-foreground outline-none"
      />
    </label>
  )
}

function isValidIndianMobileNumber(phone: string) {
  const digits = phone.replace(/\D/g, '')
  const normalizedPhone =
    digits.length === 12 && digits.startsWith('91')
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith('0')
        ? digits.slice(1)
        : digits

  return /^[6-9]\d{9}$/.test(normalizedPhone)
}

function getAssignmentValidationMessage(data: ServiceAssignmentData) {
  if (!data.technicianId.trim()) {
    return 'Technician is required'
  }

  if (!data.customerName.trim()) {
    return 'Customer name is required'
  }

  if (!data.customerPhone.trim()) {
    return 'Customer phone is required'
  }

  if (!isValidIndianMobileNumber(data.customerPhone)) {
    return 'Enter a valid Indian mobile number'
  }

  if (!data.serviceType.trim()) {
    return 'Service type is required'
  }

  if (!data.serviceDate.trim()) {
    return 'Service date is required'
  }

  if (!data.timeSlot.trim()) {
    return 'Time slot is required'
  }

  if (!data.area.trim()) {
    return 'Area is required'
  }

  if (!data.priority) {
    return 'Priority is required'
  }

  if (!data.status) {
    return 'Status is required'
  }

  return ''
}

function TechnicianQuickFact({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Phone
  label: string
  value: string
}) {
  return (
    <div className="min-w-0 rounded-md border bg-card/70 px-3 py-2">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        <Icon size={13} strokeWidth={1.75} />
        {label}
      </div>
      <p className="mt-1 truncate text-sm font-semibold text-foreground">{value}</p>
    </div>
  )
}

function TechnicianInfoLine({
  icon: Icon,
  label,
  text,
  strong = false,
}: {
  icon: typeof Phone
  label: string
  text: string
  strong?: boolean
}) {
  return (
    <div className="flex items-start gap-2">
      <Icon size={15} strokeWidth={1.75} className="mt-0.5 shrink-0 text-muted-foreground" />
      <p className="min-w-0">
        <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {label}
        </span>
        <span className={cn('mt-0.5 block truncate', strong ? 'font-semibold text-foreground' : 'text-foreground')}>
          {text}
        </span>
      </p>
    </div>
  )
}

function formatAssignmentLabel(value: string) {
  return value
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function AssignmentPriorityBadge({ priority }: { priority: AssignmentPriority }) {
  return (
    <span
      className={cn(
        'inline-flex rounded-md px-2.5 py-1 text-xs font-semibold',
        priority === 'low' && 'bg-muted text-muted-foreground',
        priority === 'medium' && 'bg-[#ecfbf6] text-secondary',
        priority === 'high' && 'bg-[#fff6e7] text-[#ff9f43]',
        priority === 'urgent' && 'bg-[#fff1f3] text-primary',
      )}
    >
      {formatAssignmentLabel(priority)}
    </span>
  )
}

function AssignmentStatusBadge({ status }: { status: AssignmentStatus }) {
  return (
    <span
      className={cn(
        'inline-flex rounded-md px-2.5 py-1 text-xs font-semibold',
        status === 'assigned' && 'bg-muted text-muted-foreground',
        status === 'in-progress' && 'bg-[#fff6e7] text-[#ff9f43]',
        status === 'completed' && 'bg-[#ecfbf6] text-secondary',
        status === 'cancelled' && 'bg-[#fff1f3] text-primary',
      )}
    >
      {formatAssignmentLabel(status)}
    </span>
  )
}

function TechnicianStatusBadge({ status }: { status: TechnicianStatus }) {
  return (
    <span
      className={cn(
        'inline-flex rounded-md px-2.5 py-1 text-xs font-semibold',
        status === 'Available' && 'bg-[#ecfbf6] text-secondary',
        status === 'On Job' && 'bg-[#fff6e7] text-[#ff9f43]',
        status === 'Off Duty' && 'bg-muted text-muted-foreground',
      )}
    >
      {status}
    </span>
  )
}
