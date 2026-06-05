import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'

import { db } from '@/firebase'
import type { ServiceAssignment, ServiceAssignmentData } from '@/types/serviceAssignment'

const serviceAssignmentsCollection = collection(db, 'serviceAssignments')

function toServiceAssignment(
  id: string,
  data: Partial<ServiceAssignmentData>,
): ServiceAssignment {
  return {
    id,
    technicianId: data.technicianId ?? '',
    technicianCode: data.technicianCode ?? '',
    technicianName: data.technicianName ?? '',
    customerMode: data.customerMode ?? 'existing',
    customerId: data.customerId ?? '',
    customerName: data.customerName ?? '',
    customerPhone: data.customerPhone ?? '',
    serviceRequestId: data.serviceRequestId ?? '',
    serviceType: data.serviceType ?? '',
    serviceDate: data.serviceDate ?? '',
    timeSlot: data.timeSlot ?? '',
    area: data.area ?? '',
    address: data.address ?? '',
    priority: data.priority ?? 'medium',
    status: data.status ?? 'assigned',
    notes: data.notes ?? '',
  }
}

export async function getAssignmentsByTechnicianId(technicianId: string) {
  const assignmentsQuery = query(
    serviceAssignmentsCollection,
    where('technicianId', '==', technicianId),
  )
  const snapshot = await getDocs(assignmentsQuery)

  return snapshot.docs
    .map((assignmentDoc) => toServiceAssignment(assignmentDoc.id, assignmentDoc.data()))
    .sort((first, second) => first.serviceDate.localeCompare(second.serviceDate))
}

export async function createAssignment(data: ServiceAssignmentData) {
  const assignmentRef = doc(serviceAssignmentsCollection)

  await setDoc(assignmentRef, {
    id: assignmentRef.id,
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  return assignmentRef.id
}

export async function updateAssignment(id: string, data: Partial<ServiceAssignmentData>) {
  await updateDoc(doc(db, 'serviceAssignments', id), {
    ...data,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteAssignment(id: string) {
  await deleteDoc(doc(db, 'serviceAssignments', id))
}
