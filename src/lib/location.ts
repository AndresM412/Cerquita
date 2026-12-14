/**
 * Amazon Location (Maps y Places v2) desde el navegador, con la API key del backend
 * (amplify_outputs.json → custom.location). Sin SDK: solo fetch.
 *
 *   mapStyleUrl()                → style para MapLibre: new maplibregl.Map({ style: mapStyleUrl() })
 *   geocodeAddress('Pitágoras 1000, Narvarte') → { lat, lng, zoneLabel, label } exactos
 *   reverseGeocode({ lat, lng }) → lo mismo a partir de un punto (al mover el pin)
 *   autocompleteAddress('Pitágoras 10') → sugerencias de texto mientras se escribe
 *
 * Privacidad: el resultado es la ubicación EXACTA. Va solo a PrivateLocation; para Business
 * se usa toPublicLocation() de geo.ts y zoneLabel.
 */
import type { LatLng } from './geo'

export type LocationConfig = { apiKey: string; region: string; mapStyle: string }

export type GeocodedPlace = LatLng & {
  /** Colonia para mostrar en público, p. ej. "Col. Narvarte Poniente" */
  zoneLabel: string
  /** Dirección completa (privada) */
  label: string
  /** Código postal de 5 dígitos, si Amazon lo trae */
  postalCode?: string
}

/** Sugerencia del autocompletado: solo texto; el punto se pide con geocodeAddress(label). */
export type PlaceSuggestion = { id: string; label: string }

type AwsAddress = {
  Label?: string
  District?: string
  SubDistrict?: string
  Locality?: string
  PostalCode?: string
}
type AwsResultItem = { Position?: [number, number]; Address?: AwsAddress }
type AwsSuggestion = { PlaceId?: string; Title?: string; Address?: { Label?: string } }

let current: LocationConfig | null = null

/**
 * Lo llama main.tsx con amplify_outputs.json, junto a Amplify.configure.
 * Acepta cualquier objeto: un ambiente sin Location desplegado no trae `custom`.
 */
export function configureLocation(outputs: object) {
  const config = (outputs as { custom?: { location?: Partial<LocationConfig> } }).custom?.location
  current = config?.apiKey && config.region && config.mapStyle ? (config as LocationConfig) : null
}

/** Configuración de Location del backend, o null si este ambiente no la tiene desplegada. */
export function getLocationConfig(): LocationConfig | null {
  return current
}

function requireConfig(): LocationConfig {
  const config = getLocationConfig()
  if (!config) throw new Error('Amazon Location no está configurado en este ambiente (falta custom.location)')
  return config
}

/** URL del estilo del mapa para MapLibre. */
export function mapStyleUrl(config: LocationConfig = requireConfig()): string {
  return `https://maps.geo.${config.region}.amazonaws.com/v2/styles/${config.mapStyle}/descriptor?key=${encodeURIComponent(config.apiKey)}`
}

/** Convierte un resultado de Places v2 en lo que usa la app. La colonia viene en District. */
export function parsePlace(item: AwsResultItem | undefined): GeocodedPlace | null {
  const [lng, lat] = item?.Position ?? []
  if (typeof lat !== 'number' || typeof lng !== 'number') return null
  const address = item?.Address ?? {}
  const zone = address.District ?? address.SubDistrict ?? address.Locality
  const postalCode = address.PostalCode?.match(/^\d{5}/)?.[0]
  return {
    lat,
    lng,
    zoneLabel: zone ? `Col. ${zone.replace(/^(Col\.|Colonia)\s+/i, '')}` : 'Zona sin nombre',
    label: address.Label ?? '',
    ...(postalCode ? { postalCode } : {}),
  }
}

/** Convierte las sugerencias de Places v2 en texto para la lista, sin repetidos. */
export function parseSuggestions(items: AwsSuggestion[] | undefined): PlaceSuggestion[] {
  const seen = new Set<string>()
  return (items ?? []).flatMap((item) => {
    const label = item.Address?.Label?.trim() || item.Title?.trim()
    if (!label || seen.has(label)) return []
    seen.add(label)
    return [{ id: item.PlaceId ?? label, label }]
  })
}

async function placesFetch<T>(operation: string, body: object, signal?: AbortSignal): Promise<T> {
  const config = requireConfig()
  const url = `https://places.geo.${config.region}.amazonaws.com/v2/${operation}?key=${encodeURIComponent(config.apiKey)}`
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, Language: 'es' }),
    signal,
  })
  if (!response.ok) throw new Error(`Amazon Location respondió ${response.status}`)
  return (await response.json()) as T
}

async function placesRequest(operation: 'geocode' | 'reverse-geocode', body: object): Promise<GeocodedPlace | null> {
  const data = await placesFetch<{ ResultItems?: AwsResultItem[] }>(operation, {
    ...body,
    MaxResults: 1,
    // Guardamos el resultado en PrivateLocation: las condiciones de uso piden "Storage"
    IntendedUse: 'Storage',
  })
  return parsePlace(data.ResultItems?.[0])
}

/**
 * Texto a medio escribir → hasta 5 direcciones o lugares de México, para la lista de sugerencias.
 * No trae coordenadas: al elegir una, se pide su punto con geocodeAddress(sugerencia.label).
 */
export async function autocompleteAddress(text: string, near?: LatLng, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  const data = await placesFetch<{ ResultItems?: AwsSuggestion[] }>(
    'autocomplete',
    {
      QueryText: text,
      MaxResults: 5,
      Filter: { IncludeCountries: ['MEX'] },
      ...(near ? { BiasPosition: [near.lng, near.lat] } : {}),
    },
    signal,
  )
  return parseSuggestions(data.ResultItems)
}

/** Dirección escrita → punto exacto y colonia. null si no la encuentra. */
export function geocodeAddress(text: string, near?: LatLng): Promise<GeocodedPlace | null> {
  return placesRequest('geocode', {
    QueryText: text,
    Filter: { IncludeCountries: ['MEX'] },
    ...(near ? { BiasPosition: [near.lng, near.lat] } : {}),
  })
}

/** Punto (por ejemplo, al mover el pin) → dirección y colonia. */
export function reverseGeocode(point: LatLng): Promise<GeocodedPlace | null> {
  return placesRequest('reverse-geocode', { QueryPosition: [point.lng, point.lat] })
}

/**
 * Nombre corto de un lugar para un punto de entrega: las dos primeras partes de la dirección
 * ("Metro Etiopía, Av. Cuauhtémoc 1000, Narvarte, …" → "Metro Etiopía, Av. Cuauhtémoc 1000").
 */
export function shortPlaceName(label: string, max: number): string {
  return label.split(',').map((part) => part.trim()).filter(Boolean).slice(0, 2).join(', ').slice(0, max).trim()
}
