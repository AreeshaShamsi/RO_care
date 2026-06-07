import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'

import { db } from '@/firebase'
import type { Customer, ServiceTimelineEntry } from '@/data/customers'

export type CustomerData = Omit<Customer, 'id'>

const customersCollection = collection(db, 'customers')

function toCustomer(id: string, data: Partial<CustomerData>): Customer {
  return {
    id,
    name: data.name ?? '',
    phone: data.phone ?? '',
    area: data.area ?? '',
    roUnit: data.roUnit ?? '',
    lastService: data.lastService ?? '',
    nextService: data.nextService ?? '',
    technician: data.technician ?? '',
    amcStatus: data.amcStatus ?? 'Not Available',
    amcExpiryDate: data.amcExpiryDate ?? '',
    warrantyStatus: data.warrantyStatus ?? 'Not Available',
    warrantyExpiryDate: data.warrantyExpiryDate ?? '',
    paymentStatus: data.paymentStatus ?? (Number(data.dueAmount ?? 0) > 0 ? 'Pending' : 'Paid'),
    paymentDueDate: data.paymentDueDate ?? '',
    dueAmount: Number(data.dueAmount ?? 0),
    status: data.status ?? 'Active',
  }
}

function toServiceTimelineEntry(id: string, data: Partial<ServiceTimelineEntry>): ServiceTimelineEntry {
  return {
    id,
    date: data.date ?? '',
    title: data.title ?? '',
    technician: data.technician ?? '',
    notes: data.notes ?? '',
    amount: Number(data.amount ?? 0),
  }
}

function getNextCustomerId(customers: Customer[]) {
  const highestId = customers.reduce((highest, customer) => {
    const match = /^CUS-(\d+)$/.exec(customer.id)

    if (!match) {
      return highest
    }

    return Math.max(highest, Number(match[1]))
  }, 1000)

  return `CUS-${highestId + 1}`
}

export async function getCustomers() {
  const snapshot = await getDocs(customersCollection)

  return snapshot.docs
    .map((customerDoc) => toCustomer(customerDoc.id, customerDoc.data()))
    .sort((first, second) => first.id.localeCompare(second.id, undefined, { numeric: true }))
}

export async function getCustomerById(id: string) {
  const customerDoc = await getDoc(doc(db, 'customers', id))

  if (!customerDoc.exists()) {
    return null
  }

  return toCustomer(customerDoc.id, customerDoc.data())
}

export async function createCustomer(customerData: CustomerData) {
  const existingCustomers = await getCustomers()
  const customerId = getNextCustomerId(existingCustomers)

  await setDoc(doc(db, 'customers', customerId), {
    ...customerData,
    dueAmount: Number(customerData.dueAmount),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  return customerId
}

export async function updateCustomer(id: string, customerData: Partial<CustomerData>) {
  await updateDoc(doc(db, 'customers', id), {
    ...customerData,
    ...(customerData.dueAmount === undefined ? {} : { dueAmount: Number(customerData.dueAmount) }),
    updatedAt: serverTimestamp(),
  })
}

export async function deleteCustomer(id: string) {
  const timelineSnapshot = await getDocs(collection(db, 'customers', id, 'serviceTimeline'))
  const batch = writeBatch(db)

  timelineSnapshot.docs.forEach((timelineDoc) => {
    batch.delete(timelineDoc.ref)
  })

  await batch.commit()
  await deleteDoc(doc(db, 'customers', id))
}

export async function getCustomerServiceTimeline(customerId: string) {
  const timelineQuery = query(
    collection(db, 'customers', customerId, 'serviceTimeline'),
    orderBy('date', 'desc'),
  )
  const timelineSnapshot = await getDocs(timelineQuery)

  return timelineSnapshot.docs.map((timelineDoc) =>
    toServiceTimelineEntry(timelineDoc.id, timelineDoc.data()),
  )
}
