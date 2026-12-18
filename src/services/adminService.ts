import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'

import { db } from '@/firebase'
import type { AdminProfile, AdminProfileData } from '@/types/admin'

export type AdminProfileLookupFailure = 'permission-denied' | 'network' | 'unknown'

export class AdminProfileLookupError extends Error {
  readonly kind: AdminProfileLookupFailure

  constructor(kind: AdminProfileLookupFailure, cause?: unknown) {
    super(`Could not verify administrator profile (${kind}).`)
    this.name = 'AdminProfileLookupError'
    this.kind = kind
    this.cause = cause
  }
}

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
  let adminDoc

  try {
    adminDoc = await getDoc(doc(db, 'admins', uid))
  } catch (error) {
    const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : ''

    if (code === 'permission-denied') {
      throw new AdminProfileLookupError('permission-denied', error)
    }

    if (code === 'unavailable' || code === 'deadline-exceeded' || code === 'network-request-failed') {
      throw new AdminProfileLookupError('network', error)
    }

    throw new AdminProfileLookupError('unknown', error)
  }

  if (!adminDoc.exists()) {
    return null
  }

  return toAdminProfile(uid, adminDoc.data())
}

export function isAuthorizedAdminProfile(profile: AdminProfile | null) {
  return Boolean(
    profile &&
      profile.role === 'admin' &&
      profile.access === 'full' &&
      profile.status === 'active',
  )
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
  const safeData = {
    ...(data.fullName === undefined ? {} : { fullName: data.fullName }),
    ...(data.email === undefined ? {} : { email: data.email }),
    ...(data.phone === undefined ? {} : { phone: data.phone }),
    ...(data.branch === undefined ? {} : { branch: data.branch }),
    ...(data.passwordLastChanged === undefined ? {} : { passwordLastChanged: data.passwordLastChanged }),
    ...(data.notificationsEnabled === undefined ? {} : { notificationsEnabled: data.notificationsEnabled }),
  }

  await updateDoc(doc(db, 'admins', uid), {
    ...safeData,
    ...(safeData.fullName === undefined ? {} : { initials: getInitials(safeData.fullName) }),
    updatedAt: serverTimestamp(),
  })
}
