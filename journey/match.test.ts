import { describe, expect, it } from 'vitest'

import { readCatalogue } from './catalogue/sheet'
import { groupCareers, matchProgramme } from './match'

const catalogue = readCatalogue()

const strong = [
  { code: '13301084', percent: 70 },
  { code: '13311054', percent: 60 },
  { code: '19331054', percent: 70 },
  { code: '19351114', percent: 65 },
  { code: '12351024', percent: 68 },
  { code: '16351054', percent: 72 },
  { code: '16341024', percent: 80 },
]

const diplomaOnly = [
  { code: '13301084', percent: 55 },
  { code: '13311054', percent: 42 },
  { code: '19331054', percent: 42 },
  { code: '19351114', percent: 42 },
  { code: '12351024', percent: 40 },
  { code: '16351054', percent: 40 },
  { code: '16341024', percent: 50 },
]

const closeBachelor = [
  { code: '13301084', percent: 60 },
  { code: '13311054', percent: 55 },
  { code: '19331054', percent: 52 },
  { code: '19351114', percent: 46 },
  { code: '12351024', percent: 40 },
  { code: '16351054', percent: 40 },
  { code: '16341024', percent: 70 },
]

describe('catalogue', () => {
  it('loads the public universities and TVET colleges', () => {
    const ids = catalogue.institutions.map((item) => item.id)
    expect(ids).toEqual(expect.arrayContaining(['tut', 'uj', 'unisa']))
    expect(catalogue.institutions.filter((item) => item.type === 'tvet')).toHaveLength(50)
    expect(catalogue.institutions.filter((item) => item.type !== 'tvet')).toHaveLength(26)
    expect(catalogue.programmes.filter((item) => item.institutionId === 'uj').length).toBeGreaterThanOrEqual(10)
    expect(catalogue.programmes.every((item) => item.sourceUrl && item.verifiedOn)).toBe(true)
    expect(catalogue.careers.every((item) => item.sourceUrl && item.verifiedOn)).toBe(true)
    expect(catalogue.bursaries.find((item) => item.id === 'nsfas-2027')?.open).toBe(false)
  })
})

describe('matchProgramme', () => {
  it('meets the published UJ accounting minimum without counting Life Orientation', () => {
    const programme = catalogue.programmes.find((item) => item.id === 'uj-bcom-acc')
    expect(programme).toBeTruthy()
    const result = matchProgramme(programme!, strong)
    expect(result.status).toBe('meets')
    expect(result.summary).toContain('not an offer')
  })

  it('says exactly which mark is short', () => {
    const programme = catalogue.programmes.find((item) => item.id === 'uj-bcom-acc-ca')
    const result = matchProgramme(programme!, strong.map((item) => (item.code === '19331054' ? { ...item, percent: 55 } : item)))
    expect(result.status).toBe('close')
    expect(result.gaps.join(' ')).toContain('55%')
    expect(result.gaps.join(' ')).toContain('60%')
  })

  it('keeps an unchecked programme out of the meet group', () => {
    const result = matchProgramme({ ...catalogue.programmes[0], paths: [], scoringMethod: 'unchecked' }, strong)
    expect(result.status).toBe('unchecked')
    expect(result.summary).toContain('Not yet checked')
  })

  it('treats an NC(V) programme as meeting a Grade 9 minimum', () => {
    const programme = catalogue.programmes.find((item) => item.id === 'buffalo-city-ncv')
    expect(programme?.scoringMethod).toBe('ncv')
    const result = matchProgramme(programme!, diplomaOnly)
    expect(result.status).toBe('meets')
    expect(result.summary).toContain('Grade 9')
    expect(result.summary).toContain('not an offer')
  })
})

describe('groupCareers', () => {
  it('includes diploma and higher-certificate careers when the bachelor band is met', () => {
    const groups = groupCareers(catalogue.careers, strong)
    const met = groups.filter((group) => group.status === 'meets').flatMap((group) => group.careers)
    expect(met.some((item) => item.minimumBand === 'bachelor')).toBe(true)
    expect(met.some((item) => item.minimumBand === 'diploma')).toBe(true)
    expect(met.some((item) => item.minimumBand === 'higher-certificate')).toBe(true)
  })

  it('keeps bachelor careers out of the met groups on a diploma pass', () => {
    const groups = groupCareers(catalogue.careers, diplomaOnly)
    const met = groups.filter((group) => group.status === 'meets').flatMap((group) => group.careers)
    expect(groups.find((group) => group.id === 'diploma')?.status).toBe('meets')
    expect(groups.find((group) => group.id === 'bachelor')?.status).toBe('short')
    expect(met.every((item) => item.minimumBand !== 'bachelor')).toBe(true)
  })

  it('keeps a close bachelor band close', () => {
    const groups = groupCareers(catalogue.careers, closeBachelor)
    const bachelor = groups.find((group) => group.id === 'bachelor')
    expect(bachelor?.status).toBe('close')
    expect(bachelor?.gaps.length).toBeGreaterThan(0)
    expect(bachelor?.careers.every((item) => item.minimumBand === 'bachelor')).toBe(true)
  })
})
