import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'

import type { ServiceTimelineEntry } from '@/data/customers'
import { db } from '@/firebase'

export type ServiceTimelineData = Omit<ServiceTimelineEntry, 'id'>

function getTimelineCollection(customerId: string) {
  return collection(db, 'customers', customerId, 'serviceTimeline')
}

function toServiceTimelineEntry(
  id: string,
  data: Partial<ServiceTimelineData>,
): ServiceTimelineEntry {
  return {
    id,
    date: data.date ?? '',
    title: data.title ?? '',
    technician: data.technician ?? '',
    notes: data.notes ?? '',
    amount: Number(data.amount ?? 0),
  }
}

function getNextTimelineId(entries: ServiceTimelineEntry[]) {
  const highestId = entries.reduce((highest, entry) => {
    const match = /^SR-(\d+)$/.exec(entry.id)

    if (!match) {
      return highest
    }

    return Math.max(highest, Number(match[1]))
  }, 4102)

  return `SR-${highestId + 1}`
}

export async function getServiceTimeline(customerId: string) {
  const timelineQuery = query(getTimelineCollection(customerId), orderBy('date', 'desc'))
  const timelineSnapshot = await getDocs(timelineQuery)

  return timelineSnapshot.docs.map((timelineDoc) =>
    toServiceTimelineEntry(timelineDoc.id, timelineDoc.data()),
  )
}

export async function createServiceTimeline(
  customerId: string,
  data: ServiceTimelineData,
) {
  const existingEntries = await getServiceTimeline(customerId)
  const timelineId = getNextTimelineId(existingEntries)

  await setDoc(doc(db, 'customers', customerId, 'serviceTimeline', timelineId), {
    ...data,
    amount: Number(data.amount),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  return timelineId
}

export async function updateServiceTimeline(
  customerId: string,
  timelineId: string,
  data: ServiceTimelineData,
) {
  await updateDoc(doc(db, 'customers', customerId, 'serviceTimeline', timelineId), {
    ...data,
    amount: Number(data.amount),
    updatedAt: serverTimestamp(),
  })
}

export async function deleteServiceTimeline(customerId: string, timelineId: string) {
  await deleteDoc(doc(db, 'customers', customerId, 'serviceTimeline', timelineId))
}
