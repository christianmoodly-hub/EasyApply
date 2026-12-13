import { codesForName } from '../subjects'

export type SubjectNeed = {
  codes: string[]
  minPercent: number
  label: string
}

export type AdmissionPath = {
  minAps: number | null
  needs: SubjectNeed[]
}

export function parsePaths(cell: string): AdmissionPath[] {
  const raw = cell.trim()
  if (!raw) return []
  return raw.split('|').map((part) => {
    const path: AdmissionPath = { minAps: null, needs: [] }
    for (const piece of part.split(';')) {
      const token = piece.trim()
      if (!token) continue
      const aps = token.match(/^APS\s*(?:>=)?\s*(\d+)$/i)
      if (aps) {
        path.minAps = Number(aps[1])
        continue
      }
      const need = token.match(/^(.+?)\s*>=\s*(\d+)$/)
      if (!need) throw new Error(`Cannot read "${token}". Use APS 26 or English>=50.`)
      const label = need[1].trim()
      const options = label.split(/\s+or\s+/i)
      const codes = [...new Set(options.flatMap((option) => codesForName(option)))]
      if (codes.length === 0) throw new Error(`Unknown subject "${label}".`)
      path.needs.push({ codes, minPercent: Number(need[2]), label })
    }
    return path
  })
}
