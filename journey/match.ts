import type { Career, MinimumBand, Programme, ScoringMethod } from './catalogue/types'
import type { AdmissionPath } from './catalogue/paths'
import { assessPass, band, type BandId, type BandStatus, type MarkInput } from './nscPass'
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

const LEVEL_BAND: Partial<Record<Programme['level'], BandId>> = {
  'higher-certificate': 'higher-certificate',
  diploma: 'diploma',
  bachelor: 'bachelor',
}

const NCV_SUMMARY = 'The published minimum is a Grade 9 certificate or an NQF level 1 qualification. A college can add its own requirements. Places are limited. This is not an offer.'
const N4_SUMMARY = 'The published minimum for N4 Business or Engineering Studies is Grade 12 or NC(V) Level 4. A college can add its own requirements. Places are limited. This is not an offer.'

export function todayISO(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function matchProgramme(programme: Programme, marks: MarkInput[]): MatchResult {
  if (programme.scoringMethod === 'ncv') {
    return { status: 'meets', score: null, summary: NCV_SUMMARY, gaps: [], nextSteps: [] }
  }
  if (programme.scoringMethod === 'report191') {
    const nsc = band(assessPass(marks), 'nsc')
    if (nsc.status === 'meets') return { status: 'meets', score: null, summary: N4_SUMMARY, gaps: [], nextSteps: [] }
    if (nsc.status === 'close' || nsc.status === 'incomplete') {
      return {
        status: 'close',
        score: null,
        summary: nsc.status === 'incomplete' ? 'Add the rest of your subjects. N4 study asks for Grade 12 or NC(V) Level 4.' : 'You are close to the Grade 12 minimum published for N4 study.',
        gaps: nsc.gaps,
        nextSteps: nsc.nextSteps,
      }
    }
    return {
      status: 'short',
      score: null,
      summary: 'N4 Business or Engineering Studies asks for Grade 12 or NC(V) Level 4. These marks do not meet the NSC mark rules yet.',
      gaps: nsc.gaps,
      nextSteps: nsc.nextSteps,
    }
  }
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
  const levelBand = LEVEL_BAND[programme.level]
  if (!levelBand) return best
  const national = band(assessPass(marks), levelBand)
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

export type CareerGroupId = 'bachelor' | 'diploma' | 'higher-certificate' | 'college'

export type CareerGroup = {
  id: CareerGroupId
  title: string
  status: BandStatus | 'available'
  summary: string
  gaps: string[]
  nextSteps: string[]
  careers: Career[]
}

const GROUP_BAND: Record<Exclude<CareerGroupId, 'college'>, MinimumBand> = {
  bachelor: 'bachelor',
  diploma: 'diploma',
  'higher-certificate': 'higher-certificate',
}

export function groupCareers(careers: Career[], marks: MarkInput[]): CareerGroup[] {
  const report = assessPass(marks)
  const groups: CareerGroup[] = (Object.keys(GROUP_BAND) as Exclude<CareerGroupId, 'college'>[]).map((id) => {
    const result = band(report, id)
    return {
      id,
      title: result.title,
      status: result.status,
      summary: result.summary,
      gaps: result.gaps,
      nextSteps: result.nextSteps,
      careers: careers.filter((item) => item.minimumBand === GROUP_BAND[id]),
    }
  })
  groups.push({
    id: 'college',
    title: 'College programmes',
    status: 'available',
    summary: 'Public TVET colleges offer these routes. NC(V) publishes a Grade 9 minimum. N4 publishes a Grade 12 minimum. A college can add its own requirements. This is not an offer.',
    gaps: [],
    nextSteps: [],
    careers: careers.filter((item) => item.minimumBand === 'grade-9' || item.minimumBand === 'nsc'),
  })
  return groups
}
