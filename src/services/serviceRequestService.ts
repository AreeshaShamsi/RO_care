import {
  addDoc,
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore'

import { db } from '@/firebase'

const SERVICE_REQUESTS_COLLECTION = 'serviceRequests'

export type ServiceRequestPriority = 'High' | 'Medium' | 'Low'
export type ServiceRequestStatus = 'New' | 'Assigned' | 'In Progress' | 'Done' | 'Closed'

export type ServiceRequestFormData = {
  title: string
  productName: string
  customerId: string
  customerName: string
  phonePrimary: string
  phoneAlternate: string
  area: string
  visitTime: string
  requestedDate: string
  technician: string
  technicianId: string
  priority: ServiceRequestPriority
  status: ServiceRequestStatus
  note: string
}

export type ServiceRequest = ServiceRequestFormData & {
  id: string
  requestId: string
  createdAt?: unknown
  updatedAt?: unknown
  closedAt?: unknown
}

const serviceRequestsRef = collection(db, SERVICE_REQUESTS_COLLECTION)

function mapServiceRequest(id: string, data: Record<string, unknown>): ServiceRequest {
  return {
    id,
    title: String(data.title ?? ''),
    requestId: String(data.requestId ?? ''),
    productName: String(data.productName ?? ''),
    customerId: String(data.customerId ?? ''),
    customerName: String(data.customerName ?? ''),
    phonePrimary: String(data.phonePrimary ?? data.phone ?? ''),
    phoneAlternate: String(data.phoneAlternate ?? ''),
    area: String(data.area ?? ''),
    visitTime: String(data.visitTime ?? ''),
    requestedDate: String(data.requestedDate ?? ''),
    technician: String(data.technician ?? ''),
    technicianId: String(data.technicianId ?? ''),
    priority: isServiceRequestPriority(data.priority) ? data.priority : 'Medium',
    status: isServiceRequestStatus(data.status) ? data.status : 'New',
    note: String(data.note ?? ''),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    closedAt: data.closedAt,
  }
}

export async function createServiceRequest(data: ServiceRequestFormData) {
  const requestId = await getNextServiceRequestId()

  return addDoc(serviceRequestsRef, {
    ...data,
    requestId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function getNextServiceRequestId() {
  const snapshot = await getDocs(serviceRequestsRef)
  const highestRequestNumber = snapshot.docs.reduce((highest, requestDoc) => {
    const requestId = String(requestDoc.data().requestId ?? '')
    const match = /^SR-(\d+)$/.exec(requestId)

    if (!match) {
      return highest
    }

    return Math.max(highest, Number(match[1]))
  }, 5000)

  return `SR-${highestRequestNumber + 1}`
}

export async function getServiceRequests() {
  const requestsQuery = query(serviceRequestsRef, orderBy('createdAt', 'desc'))
  const snapshot = await getDocs(requestsQuery)

  return snapshot.docs.map((requestDoc) => mapServiceRequest(requestDoc.id, requestDoc.data()))
}

export function subscribeServiceRequests(
  callback: (requests: ServiceRequest[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const requestsQuery = query(serviceRequestsRef, orderBy('createdAt', 'desc'))

  return onSnapshot(
    requestsQuery,
    (snapshot) => {
      callback(snapshot.docs.map((requestDoc) => mapServiceRequest(requestDoc.id, requestDoc.data())))
    },
    onError,
  )
}

export async function updateServiceRequest(id: string, data: Partial<ServiceRequestFormData>) {
  const requestRef = doc(db, SERVICE_REQUESTS_COLLECTION, id)

  return updateDoc(requestRef, {
    ...data,
    updatedAt: serverTimestamp(),
  })
}

export async function closeServiceRequest(id: string) {
  const requestRef = doc(db, SERVICE_REQUESTS_COLLECTION, id)

  return updateDoc(requestRef, {
    status: 'Closed',
    closedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

function isServiceRequestPriority(value: unknown): value is ServiceRequestPriority {
  return value === 'High' || value === 'Medium' || value === 'Low'
}

function isServiceRequestStatus(value: unknown): value is ServiceRequestStatus {
  return value === 'New' || value === 'Assigned' || value === 'In Progress' || value === 'Done' || value === 'Closed'
}
