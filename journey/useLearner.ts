import { onAuthStateChanged, type User } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'

import { getFirebase } from '../Home/lib/firebase'
import { parseProfile, type LearnerProfile } from './profile'

export function useLearner() {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [profile, setProfile] = useState<LearnerProfile | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let auth
    try {
      auth = getFirebase().auth
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Firebase is not configured.')
      setUser(null)
      setReady(true)
      return
    }
    return onAuthStateChanged(auth, (next) => {
      setUser(next)
      if (!next || next.isAnonymous) {
        setProfile(null)
        setReady(true)
      }
    })
  }, [])

  useEffect(() => {
    if (!user || user.isAnonymous) return
    const { db } = getFirebase()
    return onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        setProfile(snap.exists() ? parseProfile(snap.data()) : null)
        setReady(true)
      },
      () => {
        setError('Your saved progress could not be loaded.')
        setReady(true)
      },
    )
  }, [user])

  const signedIn = Boolean(user && !user.isAnonymous)
  return { user: signedIn ? user ?? null : null, profile, ready, error }
}
