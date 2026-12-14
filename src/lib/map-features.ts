/**
 * Qué dibuja el mapa, sin depender de MapLibre (para poder probarlo).
 *
 * Privacidad (AGENTS.md §5): un negocio sin verificar es un CÍRCULO de ~500 m alrededor de su
 * punto público (centro de su celda de geohash). Solo VERIFIED + showExactLocation lleva pin.
 */
import { distanceKm, type LatLng } from './geo'

export const ZONE_RADIUS_M = 500

/** Centro de la demo (Col. Narvarte), donde están los negocios semilla. */
export const DEMO_CENTER: LatLng = { lat: 19.3925, lng: -99.1555 }

/** Más lejos que esto de la demo no hay negocios semilla. */
export const DEMO_AREA_KM = 20

/** Lo que el mapa necesita de cada negocio (los tipos generados de Amplify vienen opcionales). */
export type MapBusiness = {
  id?: string | null
  slug?: string | null
  name?: string | null
  publicLat?: number | null
  publicLng?: number | null
  verificationStatus?: string | null
  showExactLocation?: boolean | null
}

type Ring = [number, number][]

export type ZoneFeature = {
  type: 'Feature'
  properties: { key: string; count: number; selected: boolean }
  geometry: { type: 'Polygon'; coordinates: Ring[] }
}

export type ZoneCollection = { type: 'FeatureCollection'; features: ZoneFeature[] }

export function showsExactPin(business: MapBusiness): boolean {
  return business.verificationStatus === 'VERIFIED' && business.showExactLocation === true
}

export function hasPosition(business: MapBusiness): business is MapBusiness & { publicLat: number; publicLng: number } {
  return typeof business.publicLat === 'number' && typeof business.publicLng === 'number'
}

/** Polígono que aproxima un círculo de `radiusM` metros (MapLibre no dibuja círculos en metros). */
export function circleRing(center: LatLng, radiusM = ZONE_RADIUS_M, steps = 48): Ring {
  const dLat = radiusM / 111_320
  const dLng = radiusM / (111_320 * Math.cos((center.lat * Math.PI) / 180))
  const ring: Ring = []
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * 2 * Math.PI
    ring.push([center.lng + dLng * Math.cos(angle), center.lat + dLat * Math.sin(angle)])
  }
  return ring
}

const zoneKey = (lat: number, lng: number) => `${lat.toFixed(5)},${lng.toFixed(5)}`

/** Un círculo por celda: los negocios de la misma celda comparten zona. */
export function buildZones(businesses: MapBusiness[], selectedId?: string | null): ZoneCollection {
  const cells = new Map<string, { center: LatLng; ids: string[] }>()
  for (const business of businesses) {
    if (!business.id || !hasPosition(business) || showsExactPin(business)) continue
    const key = zoneKey(business.publicLat, business.publicLng)
    const cell = cells.get(key) ?? { center: { lat: business.publicLat, lng: business.publicLng }, ids: [] }
    cell.ids.push(business.id)
    cells.set(key, cell)
  }
  return {
    type: 'FeatureCollection',
    features: [...cells].map(([key, cell]) => ({
      type: 'Feature',
      properties: { key, count: cell.ids.length, selected: selectedId != null && cell.ids.includes(selectedId) },
      geometry: { type: 'Polygon', coordinates: [circleRing(cell.center)] },
    })),
  }
}

/** Negocios de una zona (para saber a quién seleccionar al tocar un círculo). */
export function businessesInZone<T extends MapBusiness>(businesses: T[], key: string): T[] {
  return businesses.filter(
    (business) => hasPosition(business) && !showsExactPin(business) && zoneKey(business.publicLat, business.publicLng) === key,
  )
}

/**
 * Desde dónde se busca:
 *  - 'explore': el centro del mapa, si la persona tocó "Buscar en esta zona";
 *  - 'user': su ubicación, si dio permiso;
 *  - 'demo': Narvarte, si no hay ninguna de las dos.
 */
export type OriginKind = 'explore' | 'user' | 'demo'

/**
 * Cerquita por ahora solo funciona en México. Rectángulo [oeste, sur, este, norte] que cubre
 * el país (aproximado: también toca el sur de EE. UU. y parte de Guatemala y Belice).
 */
export const MEXICO_BOUNDS: [number, number, number, number] = [-118.5, 14.4, -86.5, 32.8]

/** Hasta dónde se puede mover el mapa: México con un poco de margen. */
export const MAP_MAX_BOUNDS: [[number, number], [number, number]] = [
  [MEXICO_BOUNDS[0] - 3, MEXICO_BOUNDS[1] - 3],
  [MEXICO_BOUNDS[2] + 3, MEXICO_BOUNDS[3] + 3],
]

export function isInMexico({ lat, lng }: LatLng): boolean {
  const [west, south, east, north] = MEXICO_BOUNDS
  return lng >= west && lng <= east && lat >= south && lat <= north
}

export function resolveOrigin(
  explore: LatLng | null,
  user: LatLng | null,
): { origin: LatLng; kind: OriginKind; outsideMexico: boolean } {
  const outsideMexico = !!user && !isInMexico(user)
  if (explore) return { origin: explore, kind: 'explore', outsideMexico }
  if (user && !outsideMexico) return { origin: user, kind: 'user', outsideMexico }
  return { origin: DEMO_CENTER, kind: 'demo', outsideMexico }
}

/** ¿Está lejos de donde hay negocios? (para ofrecer "Ver la zona de la demo") */
export function isFarFromDemo(point: LatLng): boolean {
  return distanceKm(point, DEMO_CENTER) > DEMO_AREA_KM
}

/** Se movió el mapa lo suficiente como para ofrecer "Buscar en esta zona". */
export const SEARCH_AREA_MIN_KM = 0.3

export function movedEnough(from: LatLng, to: LatLng): boolean {
  return distanceKm(from, to) >= SEARCH_AREA_MIN_KM
}

/** "350 m" o "1.2 km" */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`
  return `${km.toFixed(1)} km`
}
