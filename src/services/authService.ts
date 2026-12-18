import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'

import { auth } from '@/firebase'
import { getAdminProfile, isAuthorizedAdminProfile } from '@/services/adminService'

export class AdminAuthorizationError extends Error {
  constructor() {
    super('This account does not have full administrator access.')
    this.name = 'AdminAuthorizationError'
  }
}

export async function loginWithEmail(email: string, password: string) {
  const credential = await signInWithEmailAndPassword(auth, email, password)

  let profile
  try {
    profile = await getAdminProfile(credential.user.uid)
  } catch (error) {
    await signOut(auth)
    throw error
  }

  if (!isAuthorizedAdminProfile(profile)) {
    await signOut(auth)
    throw new AdminAuthorizationError()
  }

  return credential
}

export async function logoutUser() {
  await signOut(auth)
}

export async function sendPasswordReset(email: string) {
  await sendPasswordResetEmail(auth, email)
}

export function getCurrentUser() {
  return auth.currentUser
}
