import type { Bursary, Campus, Institution, Programme } from './catalogue/types'
import { distanceKm, formatDistanceKm, TOWNS, type LatLng } from './geo'

export type Origin = { latitude: number; longitude: number; town?: string }

export type Placed = {
  distanceKm: number | null
  distanceLearning: boolean
  pin: Campus['pin']
}

export function provinceForOrigin(origin: Origin | null | undefined) {
  if (!origin) return null
  if (origin.town) {
    const named = TOWNS.find((town) => town.name === origin.town)
    if (named) return named.province
  }
  let nearest: { province: string; km: number } | null = null
  for (const town of TOWNS) {
    const km = distanceKm(origin, town)
    if (!nearest || km < nearest.km) nearest = { province: town.province, km }
  }
  if (nearest && nearest.km <= 150) return nearest.province
  return null
}

export function placeCampus(campus: Campus | undefined, institution: Institution | undefined, origin: Origin | null | undefined): Placed {
  const distanceLearning = institution?.type === 'distance'
  if (distanceLearning || !campus) return { distanceKm: null, distanceLearning: Boolean(distanceLearning), pin: campus?.pin ?? null }
  const stored = campus.latitude != null && campus.longitude != null
  const point = campusPoint(campus)
  const pin = campus.pin ?? (stored ? null : point ? 'town' : null)
  if (!origin || !point) return { distanceKm: null, distanceLearning: false, pin }
  return { distanceKm: distanceKm(origin, point), distanceLearning: false, pin }
}

export function campusPoint(campus: Campus): LatLng | null {
  if (campus.latitude != null && campus.longitude != null) return { latitude: campus.latitude, longitude: campus.longitude }
  const town = TOWNS.find((item) => item.name === campus.town)
  return town ? { latitude: town.latitude, longitude: town.longitude } : null
}

export function inRange(placed: Placed, rangeKm: number, hasOrigin = true) {
  if (placed.distanceLearning) return true
  if (!hasOrigin) return true
  if (placed.distanceKm == null) return rangeKm >= 20000
  return placed.distanceKm <= rangeKm
}

export function comparePlaced(a: Placed, b: Placed) {
  const rank = (item: Placed) => (item.distanceLearning ? 1 : item.distanceKm == null ? 2 : 0)
  const gap = rank(a) - rank(b)
  if (gap !== 0) return gap
  return (a.distanceKm ?? 0) - (b.distanceKm ?? 0)
}

export function distanceSentence(placed: Placed, origin: Origin | null | undefined) {
  if (placed.distanceLearning) return 'Distance learning'
  if (!origin) return 'Choose a town to see distance.'
  if (placed.distanceKm == null) return 'Distance not in the sheet yet.'
  const base = `${formatDistanceKm(placed.distanceKm)} from ${origin.town ?? 'you'}.`
  if (placed.pin === 'town') return `${base} This uses the town centre when a campus pin is not in the sheet.`
  if (placed.pin === 'published') return `${base} This uses the location published by the Department of Higher Education and Training.`
  return base
}

export function bursariesFor(
  bursaries: Bursary[],
  options: { field?: string; province: string | null; showClosed: boolean },
) {
  return bursaries.filter((item) => {
    const fieldOk = !options.field || options.field === 'all' || item.field === 'all' || item.field === options.field
    const placeOk = item.provinces.length === 0 || (options.province != null && options.province !== '' && item.provinces.includes(options.province))
    return fieldOk && placeOk && (options.showClosed || item.open)
  })
}

export function offeringView(programme: Programme, institutions: Institution[], origin: Origin | null | undefined) {
  const institution = institutions.find((item) => item.id === programme.institutionId)
  const campus = institution?.campuses.find((item) => item.id === programme.campusId)
  const placed = placeCampus(campus, institution, origin)
  return { programme, institution, campus, placed }
}
