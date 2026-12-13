import type { PackageId } from '../data/packages'

export type CartFile = {
  uploadId: string
  label: string
  file: File
}

export type StoredFile = {
  uploadId: string
  name: string
}

export type CartLine = {
  lineId: string
  packageId: PackageId
  applicantName: string
  detail: string
  cvDetails?: Record<string, string>
  files: CartFile[]
  /** Files named in a previous visit. The bytes are gone after a refresh. */
  storedFiles: StoredFile[]
}

export type StoredCartLine = {
  lineId: string
  packageId: PackageId
  applicantName: string
  detail: string
  cvDetails?: Record<string, string>
  storedFiles: StoredFile[]
}
