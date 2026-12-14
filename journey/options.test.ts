import { describe, expect, it } from 'vitest'

import { readCatalogue } from './catalogue/sheet'
import { applyChoice } from './applyChoice'
import { bursariesFor, comparePlaced, inRange, type Placed } from './options'

const catalogue = readCatalogue()

function placed(partial: Partial<Placed>): Placed {
  return { distanceKm: null, distanceLearning: false, pin: null, ...partial }
}

describe('distance', () => {
  it('keeps distance learning inside a short range and sorts nearer campuses first', () => {
    const rows = [
      placed({ distanceKm: 80, distanceLearning: false }),
      placed({ distanceLearning: true }),
      placed({ distanceKm: 12, distanceLearning: false }),
    ]
    const visible = rows.filter((item) => inRange(item, 50)).sort(comparePlaced)
    expect(visible).toHaveLength(2)
    expect(visible[0].distanceKm).toBe(12)
    expect(visible[1].distanceLearning).toBe(true)
    expect(inRange(placed({ distanceKm: null }), 100, false)).toBe(true)
  })
})

describe('bursariesFor', () => {
  it('keeps national funding and the learner’s province, and hides a closed row', () => {
    const rows = [
      { ...catalogue.bursaries[0], id: 'national', field: 'business', open: true, provinces: [] },
      { ...catalogue.bursaries[0], id: 'gauteng', field: 'business', open: true, provinces: ['Gauteng'] },
      { ...catalogue.bursaries[0], id: 'coast', field: 'business', open: true, provinces: ['Western Cape'] },
      { ...catalogue.bursaries[0], id: 'closed', field: 'business', open: false, provinces: [] },
      { ...catalogue.bursaries[0], id: 'other', field: 'health', open: true, provinces: [] },
    ]
    const visible = bursariesFor(rows, { field: 'business', province: 'Gauteng', showClosed: false }).map((item) => item.id)
    expect(visible).toEqual(['national', 'gauteng'])
  })
})

describe('applyChoice', () => {
  it('opens the single-course service for one saved course and the five-course service after that', () => {
    const programmes = catalogue.programmes.slice(0, 6)
    const one = applyChoice(programmes, catalogue.institutions, [programmes[0].id])
    expect(one.packageId).toBe('uni-1')
    expect(one.detail).toContain(programmes[0].name)
    const many = applyChoice(programmes, catalogue.institutions, programmes.map((item) => item.id))
    expect(many.packageId).toBe('uni-5')
    expect(many.detail.split('\n')).toHaveLength(5)
  })
})
