import { describe, expect, it } from 'vitest'
import { distanceKm, encodeGeohash, geohashCenter, toPublicLocation } from './geo'

// Parque de los Venados, Col. Portales / Narvarte
const venados = { lat: 19.3713, lng: -99.1569 }

describe('geohash', () => {
  it('codifica con el valor de referencia conocido', () => {
    // Valor de referencia de geohash.org para (57.64911, 10.40744)
    expect(encodeGeohash({ lat: 57.64911, lng: 10.40744 }, 11)).toBe('u4pruydqqvj')
  })

  it('el centro de la celda vuelve a caer en la misma celda', () => {
    const hash = encodeGeohash(venados)
    expect(encodeGeohash(geohashCenter(hash))).toBe(hash)
  })
})

describe('toPublicLocation', () => {
  it('no devuelve la coordenada exacta y queda a menos de 1 km', () => {
    const pub = toPublicLocation(venados)
    expect(pub).not.toEqual(venados)
    expect(distanceKm(pub, venados)).toBeLessThan(1)
  })

  it('dos puntos de la misma celda dan la misma ubicación pública', () => {
    const near = { lat: venados.lat + 0.0001, lng: venados.lng + 0.0001 }
    expect(encodeGeohash(near)).toBe(encodeGeohash(venados))
    expect(toPublicLocation(near)).toEqual(toPublicLocation(venados))
  })
})

describe('distanceKm', () => {
  it('calcula una distancia conocida (Zócalo → Ángel ≈ 3.7 km)', () => {
    const zocalo = { lat: 19.4326, lng: -99.1332 }
    const angel = { lat: 19.4270, lng: -99.1677 }
    expect(distanceKm(zocalo, angel)).toBeCloseTo(3.66, 1)
  })
})
