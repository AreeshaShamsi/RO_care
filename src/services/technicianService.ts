import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'

import type { Technician } from '@/data/technicians'
import { db } from '@/firebase'

export type TechnicianData = Omit<Technician, 'id'>

const techniciansCollection = collection(db, 'technicians')

function toTechnician(id: string, data: Partial<TechnicianData>): Technician {
  return {
    id,
    name: data.name ?? '',
    phone: data.phone ?? '',
    area: data.area ?? '',
    skill: data.skill ?? '',
    status: data.status ?? 'Available',
    todayJobs: Number(data.todayJobs ?? 0),
    completedJobs: Number(data.completedJobs ?? 0),
    rating: Number(data.rating ?? 0),
    nextVisit: data.nextVisit ?? '',
    currentTask: data.currentTask ?? '',
  }
}

function getNextTechnicianId(technicians: Technician[]) {
  const highestId = technicians.reduce((highest, technician) => {
    const match = /^TECH-(\d+)$/.exec(technician.id)

    if (!match) {
      return highest
    }

    return Math.max(highest, Number(match[1]))
  }, 100)

  return `TECH-${highestId + 1}`
}

export async function getTechnicians() {
  const snapshot = await getDocs(techniciansCollection)

  return snapshot.docs
    .map((technicianDoc) => toTechnician(technicianDoc.id, technicianDoc.data()))
    .sort((first, second) => first.id.localeCompare(second.id, undefined, { numeric: true }))
}

export async function getTechnicianById(id: string) {
  const technicianDoc = await getDoc(doc(db, 'technicians', id))

  if (!technicianDoc.exists()) {
    return null
  }

  return toTechnician(technicianDoc.id, technicianDoc.data())
}

export async function createTechnician(data: TechnicianData) {
  const existingTechnicians = await getTechnicians()
  const technicianId = getNextTechnicianId(existingTechnicians)

  await setDoc(doc(db, 'technicians', technicianId), {
    ...data,
    todayJobs: Number(data.todayJobs),
    completedJobs: Number(data.completedJobs),
    rating: Number(data.rating),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  return technicianId
}

export async function updateTechnician(id: string, data: Partial<TechnicianData>) {
  await updateDoc(doc(db, 'technicians', id), {
    ...data,
    ...(data.todayJobs === undefined ? {} : { todayJobs: Number(data.todayJobs) }),
    ...(data.completedJobs === undefined ? {} : { completedJobs: Number(data.completedJobs) }),
    ...(data.rating === undefined ? {} : { rating: Number(data.rating) }),
    updatedAt: serverTimestamp(),
  })
}

export async function deleteTechnician(id: string) {
  await deleteDoc(doc(db, 'technicians', id))
}
