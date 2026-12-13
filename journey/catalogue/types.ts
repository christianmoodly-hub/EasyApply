import type { AdmissionPath } from './paths'

export type InstitutionType = 'university' | 'university-of-technology' | 'tvet' | 'distance'

export type LateApplication = 'open' | 'closed' | 'not-published'

export type QualificationLevel = 'higher-certificate' | 'diploma' | 'bachelor'

export type ScoringMethod = 'uj' | 'tut' | 'unisa' | 'unchecked'

export type Campus = {
  id: string
  name: string
  town: string
  province: string
  latitude: number | null
  longitude: number | null
}

export type Institution = {
  id: string
  name: string
  type: InstitutionType
  campuses: Campus[]
  applicationUrl: string
  fee: number | null
  feeNote: string
  closingDate: string | null
  lateApplication: LateApplication
  lateApplicationNote: string
  sourceUrl: string
  verifiedOn: string
}

export type Programme = {
  id: string
  institutionId: string
  campusId: string
  name: string
  level: QualificationLevel
  field: string
  occupationCodes: string[]
  scoringMethod: ScoringMethod
  paths: AdmissionPath[]
  extraTests: string[]
  closingDate: string | null
  sourceUrl: string
  verifiedOn: string
  documentsNote: string
}

export type Bursary = {
  id: string
  title: string
  field: string
  sponsor: string
  closingDate: string | null
  open: boolean
  facts: string[]
  sourceUrl: string
  verifiedOn: string
  applicationUrl: string
}
