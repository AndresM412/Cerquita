import { distanceKm, type LatLng } from '../../../src/lib/geo'

export const MAX_RESULTS = 50
export const DEFAULT_RADIUS_KM = 3
export const MAX_RADIUS_KM = 25

/** Lo mínimo que la búsqueda necesita de cada negocio. */
export type Searchable = {
  name?: string | null
  category?: string | null
  tags?: (string | null)[] | null
  description?: string | null
  zoneLabel?: string | null
  publicLat?: number | null
  publicLng?: number | null
}

export type SearchParams = {
  origin: LatLng
  radiusKm?: number | null
  text?: string | null
  category?: string | null
}

/** Minúsculas y sin acentos, para que "pasteleria" encuentre "Pastelería". */
export function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

function matchesText(item: Searchable, text: string): boolean {
  const haystack = normalize(
    [item.name, item.category, item.description, item.zoneLabel, ...(item.tags ?? [])]
      .filter(Boolean)
      .join(' '),
  )
  // Todas las palabras deben aparecer, en cualquier orden
  return normalize(text)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}

function clampRadius(radiusKm?: number | null): number {
  if (!radiusKm || radiusKm <= 0) return DEFAULT_RADIUS_KM
  return Math.min(radiusKm, MAX_RADIUS_KM)
}

/**
 * Filtra por texto, categoría y radio; ordena del más cercano al más lejano
 * y regresa máximo MAX_RESULTS, cada uno con su distancia en km.
 */
export function rankNearby<T extends Searchable>(
  items: T[],
  { origin, radiusKm, text, category }: SearchParams,
): (T & { distanceKm: number })[] {
  const radius = clampRadius(radiusKm)
  const wantedCategory = category ? normalize(category) : ''
  const wantedText = text?.trim() ?? ''

  return items
    .filter((item) => typeof item.publicLat === 'number' && typeof item.publicLng === 'number')
    .filter((item) => !wantedCategory || normalize(item.category ?? '') === wantedCategory)
    .filter((item) => !wantedText || matchesText(item, wantedText))
    .map((item) => ({
      ...item,
      distanceKm: distanceKm(origin, { lat: item.publicLat as number, lng: item.publicLng as number }),
    }))
    .filter((item) => item.distanceKm <= radius)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, MAX_RESULTS)
}
