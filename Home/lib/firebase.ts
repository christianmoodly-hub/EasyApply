import { initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions'
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage'

type Services = {
  app: FirebaseApp
  auth: Auth
  db: Firestore
  storage: FirebaseStorage
  functions: Functions
}

let services: Services | null = null

function useEmulators() {
  return import.meta.env.VITE_USE_EMULATORS === 'true'
}

function readConfig() {
  if (useEmulators()) {
    return {
      apiKey: 'demo-api-key',
      authDomain: 'demo-easyapply.firebaseapp.com',
      projectId: 'demo-easyapply',
      storageBucket: 'demo-easyapply.appspot.com',
      messagingSenderId: '0',
      appId: 'demo-app-id',
    }
  }
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  }
}

export function getFirebase(): Services {
  if (services) return services
  const config = readConfig()
  if (!config.apiKey || !config.projectId || !config.appId) {
    throw new Error('Firebase is not configured. Add the web app keys before placing an order.')
  }
  const app: FirebaseApp = initializeApp(config)
  const auth = getAuth(app)
  const db = getFirestore(app)
  const storage = getStorage(app)
  const functions = getFunctions(app)
  if (useEmulators()) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
    connectStorageEmulator(storage, '127.0.0.1', 9199)
    connectFunctionsEmulator(functions, '127.0.0.1', 5001)
  }
  services = { app, auth, db, storage, functions }
  return services
}
