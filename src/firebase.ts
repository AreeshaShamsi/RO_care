import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

function requiredFirebaseEnv(name: string) {
  const value = import.meta.env[name]

  if (!value) {
    throw new Error(`Missing Firebase configuration: ${name}. Add it to the Vite environment file.`)
  }

  return value
}

const firebaseConfig = {
  apiKey: requiredFirebaseEnv('VITE_FIREBASE_API_KEY'),
  authDomain: requiredFirebaseEnv('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: requiredFirebaseEnv('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: requiredFirebaseEnv('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: requiredFirebaseEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: requiredFirebaseEnv('VITE_FIREBASE_APP_ID'),
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

if (firebaseConfig.projectId !== 'rocare-2d287') {
  throw new Error(`Unexpected Firebase project: ${firebaseConfig.projectId}. Expected rocare-2d287.`)
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db = getFirestore(app)

export default app



