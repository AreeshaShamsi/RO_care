import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'

import { db } from '@/firebase'
import type { AdminProfile, AdminProfileData } from '@/types/admin'

function getInitials(fullName: string) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

function toAdminProfile(uid: string, data: Partial<AdminProfile>): AdminProfile {
  return {
    uid,
    initials: data.initials ?? getInitials(data.fullName ?? ''),
    fullName: data.fullName ?? '',
    email: data.email ?? '',
    phone: data.phone ?? '',
    branch: data.branch ?? '',
    role: data.role ?? 'staff',
    access: data.access ?? 'limited',
    status: data.status ?? 'inactive',
    userType: 'Admin User',
    passwordLastChanged: data.passwordLastChanged ?? '',
    notificationsEnabled: Boolean(data.notificationsEnabled),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  }
}

export async function getAdminProfile(uid: string) {
  const adminDoc = await getDoc(doc(db, 'admins', uid))

  if (!adminDoc.exists()) {
    return null
  }

  return toAdminProfile(uid, adminDoc.data())
}

export async function createAdminProfile(uid: string, data: AdminProfileData) {
  const profile: AdminProfile = {
    uid,
    initials: getInitials(data.fullName),
    fullName: data.fullName,
    email: data.email,
    phone: data.phone,
    branch: data.branch,
    role: data.role,
    access: data.access,
    status: data.status,
    userType: 'Admin User',
    passwordLastChanged: data.passwordLastChanged,
    notificationsEnabled: data.notificationsEnabled,
  }

  await setDoc(doc(db, 'admins', uid), {
    ...profile,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })

  return profile
}

export async function updateAdminProfile(uid: string, data: Partial<AdminProfileData>) {
  await updateDoc(doc(db, 'admins', uid), {
    ...data,
    ...(data.fullName === undefined ? {} : { initials: getInitials(data.fullName) }),
    updatedAt: serverTimestamp(),
  })
}
