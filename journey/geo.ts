export type LatLng = { latitude: number; longitude: number }

/** Haversine distance in kilometres. Ported from the reference providerGeo helper. */
export function distanceKm(a: LatLng, b: LatLng) {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const earth = 6371
  const dLat = toRad(b.latitude - a.latitude)
  const dLon = toRad(b.longitude - a.longitude)
  const lat1 = toRad(a.latitude)
  const lat2 = toRad(b.latitude)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return earth * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export function formatDistanceKm(km: number | null) {
  if (km == null || !Number.isFinite(km)) return 'Distance not in the sheet yet'
  if (km < 10) return `${km.toFixed(1)} km`
  return `${Math.round(km)} km`
}

/** Town centres for the picker. Campus gates are stored on the institution sheet when known. */
export const TOWNS: { name: string; province: string; latitude: number; longitude: number }[] = [
  { name: 'Johannesburg', province: 'Gauteng', latitude: -26.2, longitude: 28.05 },
  { name: 'Pretoria', province: 'Gauteng', latitude: -25.75, longitude: 28.19 },
  { name: 'Soweto', province: 'Gauteng', latitude: -26.27, longitude: 27.86 },
  { name: 'Soshanguve', province: 'Gauteng', latitude: -25.52, longitude: 28.1 },
  { name: 'Ga-Rankuwa', province: 'Gauteng', latitude: -25.62, longitude: 27.98 },
  { name: 'eMalahleni', province: 'Mpumalanga', latitude: -25.88, longitude: 29.2 },
  { name: 'Cape Town', province: 'Western Cape', latitude: -33.93, longitude: 18.42 },
  { name: 'Durban', province: 'KwaZulu-Natal', latitude: -29.86, longitude: 31.02 },
  { name: 'Gqeberha', province: 'Eastern Cape', latitude: -33.96, longitude: 25.6 },
  { name: 'Bloemfontein', province: 'Free State', latitude: -29.12, longitude: 26.21 },
  { name: 'Polokwane', province: 'Limpopo', latitude: -23.9, longitude: 29.45 },
  { name: 'Mbombela', province: 'Mpumalanga', latitude: -25.47, longitude: 30.98 },
  { name: 'Mahikeng', province: 'North West', latitude: -25.86, longitude: 25.64 },
  { name: 'Kimberley', province: 'Northern Cape', latitude: -28.74, longitude: 24.77 },
  { name: 'Stellenbosch', province: 'Western Cape', latitude: -33.93, longitude: 18.86 },
  { name: 'Makhanda', province: 'Eastern Cape', latitude: -33.31, longitude: 26.52 },
  { name: 'Alice', province: 'Eastern Cape', latitude: -32.79, longitude: 26.83 },
  { name: 'East London', province: 'Eastern Cape', latitude: -33.02, longitude: 27.91 },
  { name: 'Bhisho', province: 'Eastern Cape', latitude: -32.85, longitude: 27.44 },
  { name: 'Mthatha', province: 'Eastern Cape', latitude: -31.59, longitude: 28.78 },
  { name: 'Welkom', province: 'Free State', latitude: -27.98, longitude: 26.73 },
  { name: 'Phuthaditjhaba', province: 'Free State', latitude: -28.53, longitude: 28.82 },
  { name: 'Pietermaritzburg', province: 'KwaZulu-Natal', latitude: -29.6, longitude: 30.38 },
  { name: 'Umlazi', province: 'KwaZulu-Natal', latitude: -29.97, longitude: 30.89 },
  { name: 'KwaDlangezwa', province: 'KwaZulu-Natal', latitude: -28.85, longitude: 31.84 },
  { name: 'Bellville', province: 'Western Cape', latitude: -33.9, longitude: 18.63 },
  { name: 'Vanderbijlpark', province: 'Gauteng', latitude: -26.7, longitude: 27.84 },
  { name: 'Potchefstroom', province: 'North West', latitude: -26.71, longitude: 27.1 },
  { name: 'Thohoyandou', province: 'Limpopo', latitude: -22.95, longitude: 30.48 },
  { name: 'Mankweng', province: 'Limpopo', latitude: -23.88, longitude: 29.74 },
]
