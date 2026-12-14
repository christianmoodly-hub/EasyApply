import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import type { CareerDomain } from '../questionnaires/domains'
import { parsePaths } from './paths'
import type { AdmissionRule, Bursary, Career, Institution, InstitutionType, LateApplication, LocationPin, MinimumBand, Programme, QualificationLevel, ScoringMethod } from './types'

const DOMAINS = new Set<CareerDomain>(['stem', 'health', 'business', 'education', 'creative', 'trades', 'agriculture', 'law_security', 'services', 'digital'])
const BANDS = new Set<MinimumBand>(['bachelor', 'diploma', 'higher-certificate', 'grade-9', 'nsc'])

export function parseCsv(text: string) {
  const rows: string[][] = []
  let cell = ''
  let row: string[] = []
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i += 1
        } else quoted = false
      } else cell += char
      continue
    }
    if (char === '"') quoted = true
    else if (char === ',') {
      row.push(cell)
      cell = ''
    } else if (char === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else if (char !== '\r') cell += char
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  const [header, ...body] = rows.filter((item) => item.some((value) => value.trim()))
  if (!header) throw new Error('The sheet is empty.')
  return body.map((values) => {
    const record: Record<string, string> = {}
    header.forEach((key, index) => {
      record[key.trim()] = (values[index] ?? '').trim()
    })
    return record
  })
}

function required(row: Record<string, string>, fields: string[]) {
  for (const field of fields) {
    if (!row[field]) throw new Error(`${row.id || 'A row'} is missing ${field}.`)
  }
}

function numberOrNull(value: string) {
  if (!value) return null
  const number = Number(value)
  if (!Number.isFinite(number)) throw new Error(`Expected a number, got "${value}".`)
  return number
}

function splitList(value: string, separator: string) {
  if (!value) return []
  return value.split(separator).map((item) => item.trim()).filter(Boolean)
}

function pin(value: string): LocationPin | null {
  if (!value) return null
  if (value === 'town' || value === 'published') return value
  throw new Error(`Unknown pin "${value}". Use town or published.`)
}

export function cataloguesFromCsv(
  institutionsCsv: string,
  programmesCsv: string,
  bursariesCsv: string,
  careersCsv = '',
  rulesCsv = '',
) {
  const institutionRows = parseCsv(institutionsCsv)
  const institutions = new Map<string, Institution>()
  for (const row of institutionRows) {
    required(row, ['id', 'name', 'type', 'campusId', 'campusName', 'applicationUrl', 'sourceUrl', 'verifiedOn', 'lateApplication'])
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.verifiedOn)) throw new Error(`${row.id} needs a verifiedOn date.`)
    let institution = institutions.get(row.id)
    if (!institution) {
      institution = {
        id: row.id,
        name: row.name,
        type: row.type as InstitutionType,
        campuses: [],
        applicationUrl: row.applicationUrl,
        fee: numberOrNull(row.fee),
        feeNote: row.feeNote,
        closingDate: row.closingDate || null,
        lateApplication: row.lateApplication as LateApplication,
        lateApplicationNote: row.lateApplicationNote,
        sourceUrl: row.sourceUrl,
        verifiedOn: row.verifiedOn,
      }
      institutions.set(row.id, institution)
    }
    institution.campuses.push({
      id: row.campusId,
      name: row.campusName,
      town: row.town,
      province: row.province,
      latitude: numberOrNull(row.latitude),
      longitude: numberOrNull(row.longitude),
      pin: pin(row.pin ?? ''),
    })
  }

  const rules = new Map<string, AdmissionRule>()
  if (rulesCsv.trim()) {
    for (const row of parseCsv(rulesCsv)) {
      required(row, ['id', 'scoringMethod', 'sourceUrl', 'verifiedOn'])
      rules.set(row.id, {
        id: row.id,
        scoringMethod: row.scoringMethod as ScoringMethod,
        paths: parsePaths(row.paths ?? ''),
        sourceUrl: row.sourceUrl,
        verifiedOn: row.verifiedOn,
        note: row.note ?? '',
      })
    }
  }

  const careers: Career[] = careersCsv.trim()
    ? parseCsv(careersCsv).map((row) => {
        required(row, ['id', 'name', 'minimumBand', 'field', 'summary', 'sourceUrl', 'verifiedOn'])
        if (!BANDS.has(row.minimumBand as MinimumBand)) throw new Error(`${row.id} has an unknown minimum band.`)
        if (!DOMAINS.has(row.field as CareerDomain)) throw new Error(`${row.id} has an unknown field.`)
        return {
          id: row.id,
          name: row.name,
          minimumBand: row.minimumBand as MinimumBand,
          field: row.field as CareerDomain,
          summary: row.summary,
          sourceUrl: row.sourceUrl,
          verifiedOn: row.verifiedOn,
        }
      })
    : []
  const careerIds = new Set(careers.map((item) => item.id))

  const programmes: Programme[] = parseCsv(programmesCsv).map((row) => {
    required(row, ['id', 'institutionId', 'campusId', 'name', 'level', 'field', 'scoringMethod', 'sourceUrl', 'verifiedOn', 'documentsNote'])
    if (!institutions.has(row.institutionId)) throw new Error(`${row.id} uses an unknown institution.`)
    const institution = institutions.get(row.institutionId)
    if (!institution?.campuses.some((campus) => campus.id === row.campusId)) throw new Error(`${row.id} uses an unknown campus.`)
    const linked = splitList(row.careerIds ?? '', ';')
    for (const id of linked) {
      if (careerIds.size > 0 && !careerIds.has(id)) throw new Error(`${row.id} uses an unknown career ${id}.`)
    }
    const rule = row.rulesId ? rules.get(row.rulesId) : undefined
    if (row.rulesId && !rule) throw new Error(`${row.id} uses an unknown admission rule.`)
    const scoringMethod = (rule?.scoringMethod ?? row.scoringMethod) as ScoringMethod
    const paths = row.paths ? parsePaths(row.paths) : (rule?.paths ?? [])
    return {
      id: row.id,
      institutionId: row.institutionId,
      campusId: row.campusId,
      name: row.name,
      level: row.level as QualificationLevel,
      field: row.field,
      occupationCodes: splitList(row.occupationCodes ?? '', ';'),
      careerIds: linked,
      rulesId: row.rulesId || null,
      scoringMethod,
      paths,
      extraTests: splitList(row.extraTests ?? '', ';'),
      closingDate: row.closingDate || null,
      sourceUrl: row.sourceUrl,
      verifiedOn: row.verifiedOn,
      documentsNote: row.documentsNote,
    }
  })

  const bursaries: Bursary[] = parseCsv(bursariesCsv).map((row) => {
    required(row, ['id', 'title', 'sourceUrl', 'verifiedOn', 'applicationUrl'])
    return {
      id: row.id,
      title: row.title,
      field: row.field,
      sponsor: row.sponsor,
      closingDate: row.closingDate || null,
      open: row.open === 'true',
      facts: splitList(row.facts ?? '', '|'),
      sourceUrl: row.sourceUrl,
      verifiedOn: row.verifiedOn,
      applicationUrl: row.applicationUrl,
      provinces: splitList(row.provinces ?? '', ';'),
    }
  })

  return { institutions: [...institutions.values()], programmes, bursaries, careers, rules: [...rules.values()] }
}

export function catalogueDir() {
  return fileURLToPath(new URL('../../data/catalogue/', import.meta.url))
}

export function readCatalogue(dir = catalogueDir()) {
  const read = (name: string) => readFileSync(`${dir}/${name}`, 'utf8')
  return cataloguesFromCsv(read('institutions.csv'), read('programmes.csv'), read('bursaries.csv'), read('careers.csv'), read('rules.csv'))
}
