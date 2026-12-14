/**
 * Qué dibuja el mapa, sin depender de MapLibre (para poder probarlo).
 *
 * Privacidad (AGENTS.md §5): cada negocio es un pin. Si es VERIFIED + showExactLocation, el pin
 * marca su punto exacto. Si no, es un pin "de área" en su punto público (centro de su celda de
 * geohash) y al tocarlo se dibuja su CÍRCULO de ~500 m: ahí está, sin decir dónde exactamente.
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

const pointKey = (lat: number, lng: number) => `${lat.toFixed(5)},${lng.toFixed(5)}`

/**
 * El círculo de ~500 m del negocio seleccionado, si es de ubicación por área.
 * Los demás negocios se ven solo como pin hasta que los tocas.
 */
export function selectedZone(businesses: MapBusiness[], selectedId?: string | null): ZoneCollection {
  const selected = selectedId ? businesses.find((business) => business.id === selectedId) : undefined
  if (!selected || !hasPosition(selected) || showsExactPin(selected)) return { type: 'FeatureCollection', features: [] }
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { key: pointKey(selected.publicLat, selected.publicLng), count: 1, selected: true },
        geometry: { type: 'Polygon', coordinates: [circleRing({ lat: selected.publicLat, lng: selected.publicLng })] },
      },
    ],
  }
}

/** Separación en pantalla entre pines que comparten punto */
export const PIN_SPREAD_PX = 24

/**
 * Los negocios de la misma zona comparten punto público, así que sus pines quedarían encimados.
 * Se acomodan en un anillo de unos píxeles alrededor de ese punto: solo cambia el dibujo en
 * pantalla, nunca las coordenadas (no revela nada de la ubicación real).
 * Regresa el desplazamiento [x, y] en píxeles de cada negocio (por id).
 */
export function pinOffsets(businesses: MapBusiness[]): Map<string, [number, number]> {
  const groups = new Map<string, string[]>()
  for (const business of businesses) {
    if (!business.id || !hasPosition(business)) continue
    const key = pointKey(business.publicLat, business.publicLng)
    groups.set(key, [...(groups.get(key) ?? []), business.id])
  }
  const offsets = new Map<string, [number, number]>()
  for (const ids of groups.values()) {
    if (ids.length === 1) {
      offsets.set(ids[0], [0, 0])
      continue
    }
    // Radio para que pines vecinos del anillo queden separados ~PIN_SPREAD_PX
    const radius = Math.max(PIN_SPREAD_PX, (PIN_SPREAD_PX * ids.length) / (2 * Math.PI))
    ids.forEach((id, index) => {
      const angle = (index / ids.length) * 2 * Math.PI - Math.PI / 2
      offsets.set(id, [Math.round(radius * Math.cos(angle)), Math.round(radius * Math.sin(angle))])
    })
  }
  return offsets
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

/** Radio al abrir el mapa o al elegir un lugar en la barra de búsqueda */
export const DEFAULT_SEARCH_RADIUS_KM = 5
/** El máximo que acepta searchNearby */
export const MAX_SEARCH_RADIUS_KM = 25

/**
 * Radio para "Buscar en esta zona": la distancia del centro a una esquina de lo que se ve,
 * así entra todo lo visible. Entre 1 km y el máximo de searchNearby.
 */
export function radiusForView(center: LatLng, corner: LatLng): number {
  return Math.min(MAX_SEARCH_RADIUS_KM, Math.max(1, Math.ceil(distanceKm(center, corner))))
}

/** Lo que se ve cambió lo suficiente (se movió o se acercó/alejó) como para volver a buscar. */
export function viewChanged(origin: LatLng, radiusKm: number, view: { center: LatLng; radiusKm: number }): boolean {
  return movedEnough(origin, view.center) || Math.abs(view.radiusKm - radiusKm) >= 1
}

/** "350 m" o "1.2 km" */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`
  return `${km.toFixed(1)} km`
}
