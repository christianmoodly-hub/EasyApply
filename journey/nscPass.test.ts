import { describe, expect, it } from 'vitest'

import { assessPass, band } from './nscPass'

const HL = '13301084'
const FAL = '13311054'
const MATH = '19331054'
const LO = '16341024'
const LIFE = '19351084'
const PHYS = '19351114'
const ACC = '12351024'
const GEO = '16351054'

function marks(percents: number[]) {
  const codes = [HL, FAL, MATH, LIFE, PHYS, ACC, GEO]
  return codes.map((code, index) => ({ code, percent: percents[index] ?? 0 }))
}

describe('assessPass', () => {
  it('meets bachelor when four 20-credit subjects are at 50% and Life Orientation is ignored', () => {
    const report = assessPass([
      { code: HL, percent: 55 },
      { code: FAL, percent: 40 },
      { code: MATH, percent: 60 },
      { code: LIFE, percent: 52 },
      { code: PHYS, percent: 30 },
      { code: ACC, percent: 51 },
      { code: LO, percent: 90 },
    ])
    expect(band(report, 'nsc').status).toBe('meets')
    expect(band(report, 'bachelor').status).toBe('meets')
    expect(band(report, 'bachelor').summary).toContain('published minimum')
    expect(band(report, 'bachelor').summary).not.toMatch(/accepted|guarantee/i)
  })

  it('does not let Life Orientation make up the four bachelor subjects', () => {
    const report = assessPass([
      { code: HL, percent: 50 },
      { code: FAL, percent: 50 },
      { code: MATH, percent: 50 },
      { code: LIFE, percent: 45 },
      { code: PHYS, percent: 30 },
      { code: ACC, percent: 30 },
      { code: LO, percent: 99 },
    ])
    expect(band(report, 'bachelor').status).not.toBe('meets')
    expect(band(report, 'diploma').status).toBe('meets')
  })

  it('keeps a higher certificate when diploma subjects are short', () => {
    const report = assessPass(marks([40, 40, 40, 30, 30, 30, 20]))
    expect(band(report, 'nsc').status).toBe('meets')
    expect(band(report, 'higher-certificate').status).toBe('meets')
    expect(band(report, 'diploma').status).not.toBe('meets')
    expect(band(report, 'diploma').nextSteps.length).toBeGreaterThan(0)
  })

  it('asks for the rest of the subjects before judging a pass', () => {
    const report = assessPass([
      { code: HL, percent: 80 },
      { code: MATH, percent: 80 },
    ])
    expect(band(report, 'nsc').status).toBe('incomplete')
  })

  it('names the home-language gap', () => {
    const report = assessPass([
      { code: HL, percent: 28 },
      { code: FAL, percent: 70 },
      { code: MATH, percent: 70 },
      { code: LIFE, percent: 70 },
      { code: PHYS, percent: 70 },
      { code: ACC, percent: 70 },
      { code: GEO, percent: 70 },
    ])
    expect(band(report, 'nsc').gaps.join(' ')).toMatch(/40%/)
  })
})
