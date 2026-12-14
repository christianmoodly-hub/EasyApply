import { describe, expect, it } from 'vitest'

import { parseStatementText } from './parseStatement.js'

describe('parseStatementText', () => {
  it('reads a plain list of subjects and percentages', () => {
    const text = `
National Senior Certificate
English Home Language 72%
Mathematics 58
Mathematical Literacy 61
Life Orientation 80
Physical Sciences 45
Life Sciences 55
Geography 62
`
    const result = parseStatementText(text)
    expect(result.subjects.find((row) => row.name === 'English Home Language')?.percent).toBe(72)
    expect(result.subjects.find((row) => row.name === 'Mathematics')?.percent).toBe(58)
    expect(result.subjects.find((row) => row.name === 'Mathematical Literacy')?.percent).toBe(61)
    expect(result.subjects.find((row) => row.name === 'Life Orientation')?.percent).toBe(80)
    expect(result.subjects.find((row) => row.name === 'Physical Sciences')?.percent).toBe(45)
    expect(result.subjects.length).toBeGreaterThanOrEqual(6)
  })

  it('prefers Mathematical Literacy over Mathematics when both labels appear', () => {
    const text = 'Mathematical Literacy 66\nBusiness Studies 70'
    const result = parseStatementText(text)
    expect(result.subjects.some((row) => row.code === '19321024')).toBe(true)
    expect(result.subjects.some((row) => row.code === '19331054')).toBe(false)
  })

  it('returns a note when no marks are found', () => {
    const result = parseStatementText('This is a cover letter with no subjects.')
    expect(result.subjects).toEqual([])
    expect(result.note).toMatch(/could not find/i)
  })
})
