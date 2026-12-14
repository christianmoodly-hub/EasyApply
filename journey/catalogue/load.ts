import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore'

import { getFirebase } from '../../Home/lib/firebase'
import type { AdmissionPath } from './paths'
import type { Bursary, Career, Institution, Programme } from './types'

function paths(value: unknown): AdmissionPath[] {
  if (!Array.isArray(value)) return []
  return value as AdmissionPath[]
}

function asList(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

function programmeFrom(id: string, data: Programme): Programme {
  return {
    ...data,
    id,
    paths: paths(data.paths),
    careerIds: asList(data.careerIds),
    occupationCodes: asList(data.occupationCodes),
    extraTests: asList(data.extraTests),
    rulesId: data.rulesId || null,
  }
}

export async function loadCatalogue() {
  const summary = await loadOptionsCatalogue()
  const { db } = getFirebase()
  const programmeSnap = await getDocs(collection(db, 'programmes'))
  const programmes = programmeSnap.docs.map((item) => programmeFrom(item.id, item.data() as Programme))
  return { ...summary, programmes }
}

export async function loadOptionsCatalogue() {
  const { db } = getFirebase()
  const [institutionSnap, careerSnap, bursarySnap] = await Promise.all([
    getDocs(collection(db, 'institutions')),
    getDocs(collection(db, 'careers')),
    getDocs(collection(db, 'bursaries')),
  ])
  const institutions = institutionSnap.docs.map((item) => item.data() as Institution)
  const careers = careerSnap.docs.map((item) => ({ ...(item.data() as Career), id: item.id }))
  const bursaries = bursarySnap.docs.map((item) => {
    const data = item.data() as Bursary
    return { ...data, id: item.id, provinces: asList(data.provinces) }
  })
  return { institutions, careers, bursaries }
}

export async function loadProgrammesForCareer(careerId: string) {
  const { db } = getFirebase()
  const snap = await getDocs(query(collection(db, 'programmes'), where('careerIds', 'array-contains', careerId)))
  return snap.docs.map((item) => programmeFrom(item.id, item.data() as Programme))
}

export async function loadProgrammesByIds(ids: string[]) {
  const { db } = getFirebase()
  const docs = await Promise.all(ids.map((id) => getDoc(doc(db, 'programmes', id))))
  return docs.filter((item) => item.exists()).map((item) => programmeFrom(item.id, item.data() as Programme))
}
