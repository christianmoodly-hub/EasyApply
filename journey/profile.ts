import { doc, serverTimestamp, setDoc, type DocumentData } from 'firebase/firestore'

import { getFirebase } from '../Home/lib/firebase'

export const PRIVACY_VERSION = '2026-12-13'

export type Audience = 'school-leaver' | 'university-student' | 'job-seeker'
export type Stage = 'grade11' | 'waiting' | 'final' | 'upgrading'
export type MarksKind = 'grade11-final' | 'preliminary' | 'nsc-final'
export type PlanStatus = 'todo' | 'submitted' | 'offer' | 'declined'

export type SubjectMark = { code: string; percent: number }

export type LearnerProfile = {
  audience: Audience
  dateOfBirth: string
  displayName?: string
  stage?: Stage
  consent?: {
    privacyNoticeVersion: string
    guardian?: { name: string; relationship: string }
  }
  marks?: {
    kind: MarksKind
    provisional: boolean
    subjects: SubjectMark[]
    statementName?: string
  }
  questionnaire?: { answers: Record<string, string>; skipped: boolean }
  shortlist?: string[]
  location?: { source: 'browser' | 'town'; latitude: number; longitude: number; town?: string }
  plan?: Record<string, PlanStatus>
}

export function isUnder18(dateOfBirth: string, today = new Date()) {
  const [year, month, day] = dateOfBirth.split('-').map(Number)
  if (!year || !month || !day) return true
  const adult = new Date(year + 18, month - 1, day)
  const current = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return current < adult
}

export function marksForStage(stage: Stage): { kind: MarksKind; provisional: boolean; label: string } {
  if (stage === 'grade11') return { kind: 'grade11-final', provisional: true, label: 'Grade 11 final marks' }
  if (stage === 'waiting') return { kind: 'preliminary', provisional: true, label: 'Preliminary results' }
  if (stage === 'upgrading') return { kind: 'nsc-final', provisional: true, label: 'Marks while you upgrade' }
  return { kind: 'nsc-final', provisional: false, label: 'Final NSC results' }
}

function text(value: unknown) {
  return typeof value === 'string' ? value : ''
}

export function parseProfile(data: DocumentData | undefined): LearnerProfile | null {
  if (!data) return null
  const subjects = Array.isArray(data.marks?.subjects)
    ? data.marks.subjects
        .filter((item: SubjectMark) => item && typeof item.code === 'string' && typeof item.percent === 'number')
        .map((item: SubjectMark) => ({ code: item.code, percent: item.percent }))
    : []
  const profile: LearnerProfile = {
    audience: data.audience === 'university-student' || data.audience === 'job-seeker' ? data.audience : 'school-leaver',
    dateOfBirth: text(data.dateOfBirth),
    displayName: text(data.displayName) || undefined,
  }
  if (data.stage === 'grade11' || data.stage === 'waiting' || data.stage === 'final' || data.stage === 'upgrading') {
    profile.stage = data.stage
  }
  if (data.consent && typeof data.consent.privacyNoticeVersion === 'string') {
    profile.consent = { privacyNoticeVersion: data.consent.privacyNoticeVersion }
    if (typeof data.consent.guardian?.name === 'string' && data.consent.guardian.name) {
      profile.consent.guardian = {
        name: data.consent.guardian.name,
        relationship: text(data.consent.guardian.relationship) || 'guardian',
      }
    }
  }
  if (data.marks && subjects.length > 0) {
    profile.marks = {
      kind: data.marks.kind === 'grade11-final' || data.marks.kind === 'preliminary' ? data.marks.kind : 'nsc-final',
      provisional: Boolean(data.marks.provisional),
      subjects,
      statementName: text(data.marks.statementName) || undefined,
    }
  }
  if (data.questionnaire && typeof data.questionnaire.answers === 'object') {
    profile.questionnaire = {
      answers: data.questionnaire.answers as Record<string, string>,
      skipped: Boolean(data.questionnaire.skipped),
    }
  }
  if (Array.isArray(data.shortlist)) profile.shortlist = data.shortlist.filter((id: unknown) => typeof id === 'string')
  if (typeof data.location?.latitude === 'number' && typeof data.location?.longitude === 'number') {
    profile.location = {
      source: data.location.source === 'browser' ? 'browser' : 'town',
      latitude: data.location.latitude,
      longitude: data.location.longitude,
      town: text(data.location.town) || undefined,
    }
  }
  if (data.plan && typeof data.plan === 'object') {
    const plan: Record<string, PlanStatus> = {}
    for (const [id, status] of Object.entries(data.plan as Record<string, string>)) {
      if (status === 'todo' || status === 'submitted' || status === 'offer' || status === 'declined') plan[id] = status
    }
    profile.plan = plan
  }
  return profile
}

export async function saveProfile(uid: string, patch: Record<string, unknown>) {
  const { db } = getFirebase()
  await setDoc(doc(db, 'users', uid), { ...patch, audience: 'school-leaver', updatedAt: serverTimestamp() }, { merge: true })
}

export function nextPath(profile: LearnerProfile | null) {
  if (!profile?.dateOfBirth || !profile.consent) return '/journey/account'
  if (isUnder18(profile.dateOfBirth) && !profile.consent.guardian) return '/journey/consent'
  if (!profile.stage) return '/journey/stage'
  if (!profile.marks?.subjects.length) return '/journey/marks'
  return '/journey/pass'
}
