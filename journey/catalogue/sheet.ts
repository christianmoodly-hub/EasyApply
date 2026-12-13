import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { parsePaths } from './paths'
import type { Bursary, Institution, InstitutionType, LateApplication, Programme, QualificationLevel, ScoringMethod } from './types'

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

export function cataloguesFromCsv(institutionsCsv: string, programmesCsv: string, bursariesCsv: string) {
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
    })
  }

  const programmes: Programme[] = parseCsv(programmesCsv).map((row) => {
    required(row, ['id', 'institutionId', 'campusId', 'name', 'level', 'field', 'scoringMethod', 'sourceUrl', 'verifiedOn', 'documentsNote'])
    if (!institutions.has(row.institutionId)) throw new Error(`${row.id} uses an unknown institution.`)
    const institution = institutions.get(row.institutionId)
    if (!institution?.campuses.some((campus) => campus.id === row.campusId)) throw new Error(`${row.id} uses an unknown campus.`)
    return {
      id: row.id,
      institutionId: row.institutionId,
      campusId: row.campusId,
      name: row.name,
      level: row.level as QualificationLevel,
      field: row.field,
      occupationCodes: row.occupationCodes ? row.occupationCodes.split(';').filter(Boolean) : [],
      scoringMethod: row.scoringMethod as ScoringMethod,
      paths: parsePaths(row.paths),
      extraTests: row.extraTests ? row.extraTests.split(';').filter(Boolean) : [],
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
      facts: row.facts ? row.facts.split('|').map((fact) => fact.trim()).filter(Boolean) : [],
      sourceUrl: row.sourceUrl,
      verifiedOn: row.verifiedOn,
      applicationUrl: row.applicationUrl,
    }
  })

  return { institutions: [...institutions.values()], programmes, bursaries }
}

export function catalogueDir() {
  return fileURLToPath(new URL('../../data/catalogue/', import.meta.url))
}

export function readCatalogue(dir = catalogueDir()) {
  return cataloguesFromCsv(
    readFileSync(`${dir}/institutions.csv`, 'utf8'),
    readFileSync(`${dir}/programmes.csv`, 'utf8'),
    readFileSync(`${dir}/bursaries.csv`, 'utf8'),
  )
}
