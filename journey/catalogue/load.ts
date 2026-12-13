import { collection, getDocs } from 'firebase/firestore'

import { getFirebase } from '../../Home/lib/firebase'
import type { AdmissionPath } from './paths'
import type { Bursary, Institution, Programme } from './types'

function paths(value: unknown): AdmissionPath[] {
  if (!Array.isArray(value)) return []
  return value as AdmissionPath[]
}

export async function loadCatalogue() {
  const { db } = getFirebase()
  const [institutionSnap, programmeSnap, bursarySnap] = await Promise.all([
    getDocs(collection(db, 'institutions')),
    getDocs(collection(db, 'programmes')),
    getDocs(collection(db, 'bursaries')),
  ])
  const institutions = institutionSnap.docs.map((item) => item.data() as Institution)
  const programmes = programmeSnap.docs.map((item) => {
    const data = item.data() as Programme
    return { ...data, id: item.id, paths: paths(data.paths) }
  })
  const bursaries = bursarySnap.docs.map((item) => ({ ...(item.data() as Bursary), id: item.id }))
  return { institutions, programmes, bursaries }
}
