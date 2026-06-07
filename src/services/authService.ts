import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'

import { auth } from '@/firebase'

export async function loginWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password)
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
