import { getSubject, subjectName, type NscSubject } from './subjects'

/** Checked against the DBE FAQ and the gazettes below on 2026-12-13. */
export const NSC_SOURCES = {
  pass: 'https://www.education.gov.za/Curriculum/NationalSeniorCertificate(NSC)Examinations/FAQsonExams.aspx',
  policy: 'https://www.education.gov.za/Portals/0/Documents/Policies/NSCQual.pdf',
  admission: 'https://www.gov.za/sites/default/files/gcis_document/201409/gg31231nn751pg2-12.pdf',
  bachelor: 'https://www.gov.za/sites/default/files/gcis_document/201812/42100gon1369.pdf',
  verifiedOn: '2026-12-13',
} as const

export type MarkInput = { code: string; percent: number }

export type BandId = 'nsc' | 'higher-certificate' | 'diploma' | 'bachelor'

export type BandStatus = 'meets' | 'close' | 'short' | 'incomplete'

export type BandResult = {
  id: BandId
  title: string
  status: BandStatus
  summary: string
  gaps: string[]
  nextSteps: string[]
}

export type PassReport = {
  bands: BandResult[]
  languagesAt30: string[]
}

const CLOSE_POINTS = 5

type Row = MarkInput & { subject: NscSubject }

function rows(marks: MarkInput[]): Row[] {
  return marks
    .filter((mark) => Number.isFinite(mark.percent))
    .map((mark) => {
      const subject = getSubject(mark.code)
      return subject ? { ...mark, subject } : null
    })
    .filter((row): row is Row => row !== null && row.subject.credits > 0)
}

function countAt(list: Row[], min: number) {
  return list.filter((row) => row.percent >= min).length
}

function officialHome(list: Row[]) {
  return list.filter((row) => row.subject.officialLanguage && row.subject.languageRole === 'home')
}

function teachingLanguages(list: Row[]) {
  return list.filter(
    (row) =>
      row.subject.officialLanguage &&
      (row.subject.languageRole === 'home' || row.subject.languageRole === 'first-additional'),
  )
}

function credit20(list: Row[]) {
  return list.filter((row) => row.subject.credits === 20)
}

function closestShortfall(list: Row[], min: number, needed: number) {
  const sorted = [...list].sort((a, b) => b.percent - a.percent)
  const chosen = sorted.slice(0, needed)
  if (chosen.length < needed) return null
  const worst = chosen[chosen.length - 1]
  if (!worst || worst.percent >= min) return null
  return { name: worst.subject.name, percent: worst.percent, short: min - worst.percent }
}

const NEXT = [
  'A higher certificate asks for less than a diploma or a bachelor’s degree.',
  'A TVET college is another route if a university minimum is out of reach.',
  'You can rewrite or upgrade the subject that is short, then apply in a later intake.',
]

export function assessPass(marks: MarkInput[]): PassReport {
  const list = rows(marks)
  const home = officialHome(list)
  const homeAt40 = home.filter((row) => row.percent >= 40)
  const at40 = countAt(list, 40)
  const at30 = countAt(list, 30)
  const languages = teachingLanguages(list).filter((row) => row.percent >= 30)
  const twenty = credit20(list)
  const twentyAt40 = twenty.filter((row) => row.percent >= 40)
  const twentyAt50 = twenty.filter((row) => row.percent >= 50)

  const incomplete = list.length < 7
  const nscGaps: string[] = []
  if (incomplete) nscGaps.push('Enter all seven subjects. The NSC is a seven-subject certificate.')
  if (homeAt40.length < 1) {
    const best = [...home].sort((a, b) => b.percent - a.percent)[0]
    nscGaps.push(
      best
        ? `${best.subject.name} is ${best.percent}%. An NSC needs 40% in an official home language.`
        : 'Add an official home language. An NSC needs 40% in one.',
    )
  }
  if (at40 < 3) nscGaps.push(`You have ${at40} subject${at40 === 1 ? '' : 's'} at 40% or more. An NSC needs three, including an official home language.`)
  if (at30 < 6) nscGaps.push(`You have ${at30} subject${at30 === 1 ? '' : 's'} at 30% or more. The mark rules need six subjects at 30% or more (three of those at 40%).`)

  let nscStatus: BandStatus = 'meets'
  if (incomplete) nscStatus = 'incomplete'
  else if (nscGaps.length === 0) nscStatus = 'meets'
  else if (nscGaps.length === 1 && home[0] && home[0].percent >= 40 - CLOSE_POINTS && at40 >= 2 && at30 >= 5) nscStatus = 'close'
  else nscStatus = 'short'

  const nsc: BandResult = {
    id: 'nsc',
    title: 'NSC pass',
    status: nscStatus,
    summary:
      nscStatus === 'meets'
        ? 'These marks meet the published NSC mark rules. Umalusi also checks school-based assessment, which these percentages cannot show.'
        : nscStatus === 'incomplete'
          ? 'There are not enough subjects yet to check the NSC mark rules.'
          : nscStatus === 'close'
            ? 'You are close to the published NSC mark rules.'
            : 'These marks do not meet the published NSC mark rules yet.',
    gaps: nscStatus === 'meets' ? [] : nscGaps,
    nextSteps: nscStatus === 'meets' ? [] : NEXT,
  }

  const languageGap =
    languages.length > 0
      ? []
      : ['No official home or first additional language is at 30% yet. Higher certificate, diploma, and bachelor’s study each need 30% in the institution’s language of teaching.']

  function endorsement(id: BandId, title: string, have: number, needPercent: number, pool: Row[]): BandResult {
    const gaps = [...languageGap]
    if (nscStatus !== 'meets') gaps.push('This level also needs the NSC mark rules above.')
    if (have < 4) {
      const near = closestShortfall(pool, needPercent, 4)
      gaps.push(
        near
          ? `${near.name} is ${near.percent}%. You need four 20-credit subjects at ${needPercent}% or more, not counting Life Orientation. This one is ${near.short} point${near.short === 1 ? '' : 's'} short.`
          : `You need four 20-credit subjects at ${needPercent}% or more. Life Orientation does not count. You have ${have}.`,
      )
    }
    const subjectClose = have < 4 && closestShortfall(pool, needPercent, 4)?.short != null && (closestShortfall(pool, needPercent, 4)?.short ?? 99) <= CLOSE_POINTS && have >= 3
    const languageClose =
      languages.length === 0 &&
      teachingLanguages(list).some((row) => row.percent >= 30 - CLOSE_POINTS && row.percent < 30)
    let status: BandStatus = 'meets'
    if (incomplete) status = 'incomplete'
    else if (nscStatus === 'meets' && languages.length > 0 && have >= 4) status = 'meets'
    else if (subjectClose || languageClose || nscStatus === 'close') status = 'close'
    else status = 'short'
    if (id === 'higher-certificate') {
      const hcGaps = [...languageGap]
      if (nscStatus !== 'meets') hcGaps.push('A higher certificate also needs the NSC mark rules above.')
      let hcStatus: BandStatus = 'meets'
      if (incomplete) hcStatus = 'incomplete'
      else if (nscStatus === 'meets' && languages.length > 0) hcStatus = 'meets'
      else if (nscStatus === 'close' || languageClose) hcStatus = 'close'
      else hcStatus = 'short'
      return {
        id,
        title,
        status: hcStatus,
        summary:
          hcStatus === 'meets'
            ? 'You meet the published minimum for higher certificate study, if the institution teaches in a language you passed at 30% or more. Places are limited. This is not an offer.'
            : hcStatus === 'close'
              ? 'You are close to the published higher certificate minimum.'
              : 'You do not meet the published higher certificate minimum yet.',
        gaps: hcStatus === 'meets' ? [] : hcGaps,
        nextSteps: hcStatus === 'meets' ? [] : NEXT,
      }
    }
    return {
      id,
      title,
      status,
      summary:
        status === 'meets'
          ? `You meet the published minimum for ${title.toLowerCase()} study. Places are limited. This is not an offer.`
          : status === 'incomplete'
            ? `Add the rest of your subjects before this ${title.toLowerCase()} check can be finished.`
            : status === 'close'
              ? `You are close to the published ${title.toLowerCase()} minimum.`
              : `You do not meet the published ${title.toLowerCase()} minimum yet.`,
      gaps: status === 'meets' ? [] : gaps,
      nextSteps: status === 'meets' ? [] : NEXT,
    }
  }

  return {
    bands: [
      nsc,
      endorsement('higher-certificate', 'Higher certificate', 0, 30, []),
      endorsement('diploma', 'Diploma', twentyAt40.length, 40, twenty),
      endorsement('bachelor', "Bachelor's degree", twentyAt50.length, 50, twenty),
    ],
    languagesAt30: languages.map((row) => subjectName(row.code)),
  }
}

export function band(report: PassReport, id: BandId) {
  const found = report.bands.find((item) => item.id === id)
  if (!found) throw new Error(`Missing band ${id}`)
  return found
}
