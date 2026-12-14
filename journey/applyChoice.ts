import type { PackageId } from '../Home/data/packages'
import type { Institution, Programme } from './catalogue/types'

export function applyChoice(programmes: Programme[], institutions: Institution[], shortlist: string[]) {
  const saved = shortlist.flatMap((id) => {
    const programme = programmes.find((item) => item.id === id)
    return programme ? [programme] : []
  })
  const lines = saved.slice(0, 5).map((item) => {
    const institution = institutions.find((entry) => entry.id === item.institutionId)
    return `${institution?.name ?? 'Institution'} — ${item.name}`
  })
  const packageId: PackageId = lines.length <= 1 ? 'uni-1' : 'uni-5'
  return { packageId, detail: lines.join('\n'), count: saved.length }
}
