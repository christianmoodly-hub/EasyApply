import type { Programme, ScoringMethod } from './catalogue/types'
import type { AdmissionPath } from './catalogue/paths'
import { assessPass, band, type BandId, type MarkInput } from './nscPass'
import { getSubject, subjectName } from './subjects'

export type MatchStatus = 'meets' | 'close' | 'short' | 'unchecked'

export type MatchResult = {
  status: MatchStatus
  score: number | null
  summary: string
  gaps: string[]
  nextSteps: string[]
}

const APS_CLOSE = 2
const MARK_CLOSE = 5

const NEXT = [
  'A higher certificate asks for less than a diploma or a bachelor’s degree.',
  'A TVET college is another route.',
  'You can rewrite or upgrade the subject that is short.',
]

function level(percent: number) {
  if (percent >= 80) return 7
  if (percent >= 70) return 6
  if (percent >= 60) return 5
  if (percent >= 50) return 4
  if (percent >= 40) return 3
  if (percent >= 30) return 2
  return 1
}

type Scored = { code: string; percent: number; points: number }

function pool(marks: MarkInput[], method: ScoringMethod): Scored[] {
  const rows: Scored[] = []
  for (const mark of marks) {
    const subject = getSubject(mark.code)
    if (!subject || subject.credits === 0) continue
    const points = level(mark.percent)
    if (subject.credits === 10 || subject.name === 'Life Orientation') continue
    if (method === 'tut' && points <= 1) continue
    if (method === 'unisa' && subject.credits !== 20) continue
    rows.push({ code: mark.code, percent: mark.percent, points })
  }
  return rows
}

function apsTotal(rows: Scored[], path: AdmissionPath) {
  const required = new Set(path.needs.flatMap((need) => need.codes))
  const must = rows.filter((row) => required.has(row.code))
  const rest = rows.filter((row) => !required.has(row.code)).sort((a, b) => b.points - a.points)
  const counted = [...must, ...rest].slice(0, 6)
  const unique = new Map<string, Scored>()
  for (const row of counted) if (!unique.has(row.code)) unique.set(row.code, row)
  const used = [...unique.values()].slice(0, 6)
  return {
    total: used.reduce((sum, row) => sum + row.points, 0),
    complete: used.length >= 6,
  }
}

function bestMark(rows: Scored[], codes: string[]) {
  return rows
    .filter((row) => codes.includes(row.code))
    .sort((a, b) => b.percent - a.percent)[0]
}

function judgePath(rows: Scored[], path: AdmissionPath): MatchResult {
  const gaps: string[] = []
  let near = true
  for (const need of path.needs) {
    const found = bestMark(rows, need.codes)
    if (!found) {
      near = false
      gaps.push(`${need.label} is not in your subjects. This programme asks for ${need.minPercent}%.`)
      continue
    }
    if (found.percent < need.minPercent) {
      const short = need.minPercent - found.percent
      if (short > MARK_CLOSE) near = false
      gaps.push(`${subjectName(found.code)} is ${found.percent}%. This programme asks for ${need.minPercent}%.`)
    }
  }
  const score = apsTotal(rows, path)
  if (path.minAps != null) {
    if (!score.complete) {
      near = false
      gaps.push('A points score uses six subjects, not counting Life Orientation. Add any that are missing.')
    } else if (score.total < path.minAps) {
      const short = path.minAps - score.total
      if (short > APS_CLOSE) near = false
      gaps.push(`Your points score is ${score.total}. This programme asks for ${path.minAps}.`)
    }
  }
  if (gaps.length === 0) {
    return {
      status: 'meets',
      score: score.total,
      summary: 'You meet the published minimum. Places are limited. This is not an offer.',
      gaps: [],
      nextSteps: [],
    }
  }
  const status = near ? 'close' : 'short'
  return {
    status,
    score: score.complete ? score.total : null,
    summary: status === 'close' ? 'You are close. Here is what is still short.' : 'You do not meet the published minimum yet.',
    gaps,
    nextSteps: NEXT,
  }
}

const LEVEL_BAND: Record<Programme['level'], BandId> = {
  'higher-certificate': 'higher-certificate',
  diploma: 'diploma',
  bachelor: 'bachelor',
}

export function matchProgramme(programme: Programme, marks: MarkInput[]): MatchResult {
  if (programme.scoringMethod === 'unchecked' || programme.paths.length === 0) {
    return {
      status: 'unchecked',
      score: null,
      summary: 'Not yet checked. The published minimum for this course is not in the sheet.',
      gaps: [],
      nextSteps: ['Open the official page and compare your marks there.'],
    }
  }
  const rows = pool(marks, programme.scoringMethod)
  let best: MatchResult = {
    status: 'short',
    score: null,
    summary: 'You do not meet the published minimum yet.',
    gaps: ['None of the published subject options match these marks.'],
    nextSteps: NEXT,
  }
  const rank = { meets: 3, close: 2, short: 1, unchecked: 0 }
  for (const path of programme.paths) {
    const result = judgePath(rows, path)
    if (rank[result.status] > rank[best.status]) best = result
  }
  const national = band(assessPass(marks), LEVEL_BAND[programme.level])
  if (national.status === 'meets' || best.status === 'short' || best.status === 'unchecked') return best
  const close = national.status === 'close' && (best.status === 'meets' || best.status === 'close')
  return {
    status: close ? 'close' : 'short',
    score: best.score,
    summary: close
      ? 'You are close on the national pass level for this qualification.'
      : 'The national pass level for this qualification is not met yet.',
    gaps: [...national.gaps, ...best.gaps],
    nextSteps: national.nextSteps.length > 0 ? national.nextSteps : NEXT,
  }
}

export function isClosed(closingDate: string | null, today: string) {
  if (!closingDate) return false
  return closingDate < today
}
