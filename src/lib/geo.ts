/**
 * Cálculos geográficos compartidos por el front, la Lambda searchNearby y el seed.
 * Sin dependencias: se importa igual desde el navegador que desde Node.
 */

export type LatLng = { lat: number; lng: number }

const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz'

/** Precisión que usamos para esconder la ubicación exacta (celda de ≈ 1.2 × 0.6 km). */
export const PUBLIC_GEOHASH_PRECISION = 6

/** Codifica un punto como geohash. */
export function encodeGeohash({ lat, lng }: LatLng, precision = PUBLIC_GEOHASH_PRECISION): string {
  let latMin = -90
  let latMax = 90
  let lngMin = -180
  let lngMax = 180
  let hash = ''
  let bit = 0
  let index = 0
  let evenBit = true

  while (hash.length < precision) {
    if (evenBit) {
      const mid = (lngMin + lngMax) / 2
      if (lng >= mid) {
        index = index * 2 + 1
        lngMin = mid
      } else {
        index *= 2
        lngMax = mid
      }
    } else {
      const mid = (latMin + latMax) / 2
      if (lat >= mid) {
        index = index * 2 + 1
        latMin = mid
      } else {
        index *= 2
        latMax = mid
      }
    }
    evenBit = !evenBit
    if (++bit === 5) {
      hash += BASE32[index]
      bit = 0
      index = 0
    }
  }
  return hash
}

/** Centro de la celda de un geohash. */
export function geohashCenter(hash: string): LatLng {
  let latMin = -90
  let latMax = 90
  let lngMin = -180
  let lngMax = 180
  let evenBit = true

  for (const char of hash) {
    const value = BASE32.indexOf(char)
    if (value < 0) throw new Error(`Geohash inválido: ${hash}`)
    for (let shift = 4; shift >= 0; shift--) {
      const isOne = ((value >> shift) & 1) === 1
      if (evenBit) {
        const mid = (lngMin + lngMax) / 2
        if (isOne) lngMin = mid
        else lngMax = mid
      } else {
        const mid = (latMin + latMax) / 2
        if (isOne) latMin = mid
        else latMax = mid
      }
      evenBit = !evenBit
    }
  }
  return { lat: (latMin + latMax) / 2, lng: (lngMin + lngMax) / 2 }
}

/**
 * Coordenadas públicas de un negocio: el centro de su celda de geohash.
 * Así dos negocios de la misma manzana caen en el mismo punto y no se puede
 * deducir la dirección exacta.
 */
export function toPublicLocation(exact: LatLng): LatLng {
  return geohashCenter(encodeGeohash(exact, PUBLIC_GEOHASH_PRECISION))
}

const EARTH_RADIUS_KM = 6371

/** Distancia en km entre dos puntos (fórmula de Haversine). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}
