export type PackageId = 'cv-revamp' | 'cv-cover' | 'bundle' | 'uni-1' | 'uni-5'

export type PackageGroup = 'cv' | 'university'

export type UploadSpec = {
  id: string
  label: string
  required: boolean
  accept: string
}

export type PackageDef = {
  id: PackageId
  name: string
  description: string
  price: number
  priceLabel: string
  compareAtLabel?: string
  featured: boolean
  group: PackageGroup
  detailLabel: string
  detailPlaceholder: string
  detailRequired: boolean
  uploads: UploadSpec[]
}

const CV_ACCEPT = '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const DOC_ACCEPT = `${CV_ACCEPT},.jpg,.jpeg,.png,image/jpeg,image/png`

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

export const packages: PackageDef[] = [
  {
    id: 'cv-revamp',
    name: 'CV revamp',
    description: 'Tailored, ATS-friendly CV. Word + PDF.',
    price: 25,
    priceLabel: 'R25',
    featured: false,
    group: 'cv',
    detailLabel: 'Job or role',
    detailPlaceholder: 'Optional. The role you want this CV aimed at.',
    detailRequired: false,
    uploads: [{ id: 'cv', label: 'Current CV', required: true, accept: CV_ACCEPT }],
  },
  {
    id: 'cv-cover',
    name: 'CV + cover letter',
    description: 'Revamped CV plus a cover letter for one job ad.',
    price: 50,
    priceLabel: 'R50',
    featured: false,
    group: 'cv',
    detailLabel: 'Job posting',
    detailPlaceholder: 'Paste the job title, link, or the ad itself.',
    detailRequired: true,
    uploads: [{ id: 'cv', label: 'Current CV', required: true, accept: CV_ACCEPT }],
  },
  {
    id: 'bundle',
    name: 'Application bundle',
    description: 'Master CV plus tailored versions for different roles. Best value.',
    price: 100,
    priceLabel: 'R100',
    featured: true,
    group: 'cv',
    detailLabel: 'Roles or job ads',
    detailPlaceholder: 'List the roles, or paste the ads you want versions for.',
    detailRequired: true,
    uploads: [{ id: 'cv', label: 'Current CV', required: true, accept: CV_ACCEPT }],
  },
  {
    id: 'uni-1',
    name: '1 application',
    description: 'We complete one university or college application for you.',
    price: 20,
    priceLabel: 'R20',
    featured: false,
    group: 'university',
    detailLabel: 'Institution and course',
    detailPlaceholder: 'e.g. University of Cape Town, BCom',
    detailRequired: true,
    uploads: [{ id: 'documents', label: 'Results or ID document', required: true, accept: DOC_ACCEPT }],
  },
  {
    id: 'uni-5',
    name: '5 applications',
    description: 'Five applications. Save R20 compared with buying them one by one.',
    price: 80,
    priceLabel: 'R80',
    compareAtLabel: 'R100',
    featured: true,
    group: 'university',
    detailLabel: 'Institutions and courses',
    detailPlaceholder: 'List up to 5, one per line.',
    detailRequired: true,
    uploads: [{ id: 'documents', label: 'Results or ID document', required: true, accept: DOC_ACCEPT }],
  },
]

export const cvPackages = packages.filter((pkg) => pkg.group === 'cv')
export const universityPackages = packages.filter((pkg) => pkg.group === 'university')

export function getPackage(id: PackageId) {
  const pkg = packages.find((item) => item.id === id)
  if (!pkg) throw new Error(`Unknown package: ${id}`)
  return pkg
}

export function formatRand(amount: number) {
  return `R${amount}`
}
