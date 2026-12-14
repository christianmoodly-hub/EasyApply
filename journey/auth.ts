import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type AuthError,
} from 'firebase/auth'
import { httpsCallable } from 'firebase/functions'

import { getFirebase } from '../Home/lib/firebase'

function code(error: unknown) {
  return typeof error === 'object' && error && 'code' in error ? String((error as AuthError).code) : ''
}

export function authMessage(error: unknown) {
  const id = code(error)
  if (id === 'auth/invalid-credential' || id === 'auth/wrong-password' || id === 'auth/user-not-found') {
    return 'That email or password is not right.'
  }
  if (id === 'auth/email-already-in-use') return 'That email already has an account. Sign in instead.'
  if (id === 'auth/popup-closed-by-user') return 'The Google window was closed before it finished.'
  if (id === 'auth/operation-not-allowed') return 'This sign-in method still needs to be turned on in Firebase.'
  if (id === 'auth/weak-password') return 'Use a password of at least 6 characters.'
  if (error instanceof Error && error.message.includes('Firebase is not configured')) return error.message
  return 'Sign-in did not finish. Try again.'
}

async function linkOrSignInGoogle() {
  const { auth } = getFirebase()
  const provider = new GoogleAuthProvider()
  if (auth.currentUser?.isAnonymous) {
    try {
      await linkWithPopup(auth.currentUser, provider)
      return
    } catch (error) {
      if (code(error) === 'auth/credential-already-in-use') {
        const credential = GoogleAuthProvider.credentialFromError(error as AuthError)
        if (credential) {
          await signInWithCredential(auth, credential)
          return
        }
      }
      throw error
    }
  }
  await signInWithPopup(auth, provider)
}

export async function signInGoogle() {
  await linkOrSignInGoogle()
}

export async function signInEmail(email: string, password: string, create: boolean) {
  const { auth } = getFirebase()
  const trimmed = email.trim()
  if (auth.currentUser?.isAnonymous) {
    const credential = EmailAuthProvider.credential(trimmed, password)
    try {
      await linkWithCredential(auth.currentUser, credential)
      return
    } catch (error) {
      if (code(error) === 'auth/email-already-in-use' || code(error) === 'auth/credential-already-in-use') {
        await signInWithEmailAndPassword(auth, trimmed, password)
        return
      }
      throw error
    }
  }
  if (create) await createUserWithEmailAndPassword(auth, trimmed, password)
  else await signInWithEmailAndPassword(auth, trimmed, password)
}

export async function signOutAccount() {
  const { auth } = getFirebase()
  await signOut(auth)
}

export async function deleteMyAccount() {
  const { auth, functions } = getFirebase()
  const call = httpsCallable(functions, 'deleteAccount')
  await call({})
  await signOut(auth).catch(() => undefined)
}

export type StatementDraft = {
  subjects: { code: string; name: string; percent: number }[]
  unmatched: string[]
  note: string
}

export async function readStatement(path: string) {
  const { functions } = getFirebase()
  const call = httpsCallable<{ path: string }, StatementDraft>(functions, 'readStatement')
  const result = await call({ path })
  return result.data
}
