import { getOpenStatus } from './hours'

export type SearchFilters = {
  openNow: boolean
  delivery: boolean
  verified: boolean
}

type SearchResultFields = {
  distanceKm?: number | null
  hours?: unknown
  delivery?: readonly (string | null)[] | null
  verificationStatus?: string | null
}

/** Los filtros se combinan sobre los resultados públicos, sin modificar la respuesta de AWS. */
export function filterSearchResults<T extends SearchResultFields>(
  businesses: readonly T[],
  filters: SearchFilters,
  now = new Date(),
): T[] {
  return businesses
    .filter((business) =>
      (!filters.openNow || getOpenStatus(business.hours, now).open) &&
      (!filters.delivery || (business.delivery ?? []).includes('domicilio')) &&
      (!filters.verified || business.verificationStatus === 'VERIFIED'),
    )
    .sort((a, b) => {
      const distanceA = typeof a.distanceKm === 'number' && Number.isFinite(a.distanceKm)
        ? a.distanceKm : Number.POSITIVE_INFINITY
      const distanceB = typeof b.distanceKm === 'number' && Number.isFinite(b.distanceKm)
        ? b.distanceKm : Number.POSITIVE_INFINITY
      return distanceA === distanceB ? 0 : distanceA - distanceB
    })
}

/** Categorías reales de la zona. Conserva la seleccionada aunque no tenga resultados. */
export function getSearchCategories(
  businesses: readonly { category?: string | null }[],
  selected = '',
): string[] {
  const values = businesses.map((business) => business.category?.trim() ?? '')
  if (selected.trim()) values.push(selected.trim())
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'))
}
