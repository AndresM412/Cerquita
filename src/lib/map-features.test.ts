import { describe, expect, it } from 'vitest'
import { distanceKm } from './geo'
import {
  DEMO_CENTER,
  PIN_SPREAD_PX,
  circleRing,
  pinOffsets,
  selectedZone,
  formatDistance,
  isFarFromDemo,
  isInMexico,
  movedEnough,
  radiusForView,
  resolveOrigin,
  viewChanged,
  type MapBusiness,
} from './map-features'

describe('radio de búsqueda según lo que se ve', () => {
  it('cubre hasta la esquina, redondeado hacia arriba, entre 1 km y 25 km', () => {
    expect(radiusForView(DEMO_CENTER, { lat: DEMO_CENTER.lat + 0.03, lng: DEMO_CENTER.lng + 0.03 })).toBe(5) // ~4.6 km
    expect(radiusForView(DEMO_CENTER, { lat: DEMO_CENTER.lat + 0.001, lng: DEMO_CENTER.lng })).toBe(1)
    expect(radiusForView(DEMO_CENTER, { lat: DEMO_CENTER.lat + 2, lng: DEMO_CENTER.lng + 2 })).toBe(25)
  })

  it('ofrece volver a buscar si se movió o si se alejó o acercó', () => {
    expect(viewChanged(DEMO_CENTER, 5, { center: DEMO_CENTER, radiusKm: 5 })).toBe(false)
    expect(viewChanged(DEMO_CENTER, 5, { center: DEMO_CENTER, radiusKm: 12 })).toBe(true)
    expect(viewChanged(DEMO_CENTER, 5, { center: { lat: DEMO_CENTER.lat + 0.01, lng: DEMO_CENTER.lng }, radiusKm: 5 })).toBe(true)
  })
})

const zone = { lat: 19.39, lng: -99.155 }
const businesses: MapBusiness[] = [
  { id: 'a', name: 'A', publicLat: zone.lat, publicLng: zone.lng, verificationStatus: 'NONE' },
  { id: 'b', name: 'B', publicLat: zone.lat, publicLng: zone.lng, verificationStatus: 'NONE' },
  // Verificado pero sin permiso de mostrar el punto: sigue siendo zona
  { id: 'c', name: 'C', publicLat: 19.4, publicLng: -99.16, verificationStatus: 'VERIFIED', showExactLocation: false },
  // Verificado con punto exacto: pin, no círculo
  { id: 'd', name: 'D', publicLat: 19.41, publicLng: -99.17, verificationStatus: 'VERIFIED', showExactLocation: true },
  { id: 'e', name: 'Sin coordenadas', verificationStatus: 'NONE' },
]

describe('map-features', () => {
  it('el círculo mide ~500 m desde el centro y está cerrado', () => {
    const ring = circleRing(zone)
    expect(ring[0]).toEqual(ring[ring.length - 1])
    for (const [lng, lat] of ring) expect(distanceKm(zone, { lat, lng })).toBeCloseTo(0.5, 2)
  })

  it('solo el negocio de área seleccionado lleva círculo; los de punto exacto nunca', () => {
    expect(selectedZone(businesses, null).features).toHaveLength(0)
    expect(selectedZone(businesses, 'c').features).toHaveLength(1) // verificado sin permiso: área
    expect(selectedZone(businesses, 'd').features).toHaveLength(0) // punto exacto
    expect(selectedZone(businesses, 'e').features).toHaveLength(0) // sin coordenadas
  })

  it('los pines que comparten punto se separan en pantalla; los solos no se mueven', () => {
    const offsets = pinOffsets(businesses)
    expect(offsets.get('c')).toEqual([0, 0])
    const [ax, ay] = offsets.get('a') ?? [0, 0]
    const [bx, by] = offsets.get('b') ?? [0, 0]
    expect(Math.hypot(ax - bx, ay - by)).toBeGreaterThanOrEqual(PIN_SPREAD_PX)
    expect(offsets.has('e')).toBe(false)
  })

  it('origen: la zona que exploras, si no tu ubicación, si no la demo', () => {
    const user = { lat: 25.67, lng: -100.31 } // Monterrey
    const explore = { lat: 19.38, lng: -99.16 }
    expect(resolveOrigin(explore, user)).toEqual({ origin: explore, kind: 'explore', outsideMexico: false })
    expect(resolveOrigin(null, user)).toEqual({ origin: user, kind: 'user', outsideMexico: false })
    expect(resolveOrigin(null, null)).toEqual({ origin: DEMO_CENTER, kind: 'demo', outsideMexico: false })
    expect(isFarFromDemo(user)).toBe(true)
    expect(isFarFromDemo(explore)).toBe(false)
  })

  it('fuera de México se usa la Ciudad de México', () => {
    const bogota = { lat: 4.71, lng: -74.07 }
    const madrid = { lat: 40.42, lng: -3.7 }
    expect(isInMexico({ lat: 20.97, lng: -89.62 })).toBe(true) // Mérida
    expect(isInMexico({ lat: 32.52, lng: -117.04 })).toBe(true) // Tijuana
    expect(isInMexico(bogota)).toBe(false)
    expect(resolveOrigin(null, madrid)).toEqual({ origin: DEMO_CENTER, kind: 'demo', outsideMexico: true })
  })

  it('"Buscar en esta zona" solo si el mapa se movió; distancias legibles', () => {
    expect(movedEnough(DEMO_CENTER, { lat: DEMO_CENTER.lat + 0.001, lng: DEMO_CENTER.lng })).toBe(false) // ~110 m
    expect(movedEnough(DEMO_CENTER, { lat: DEMO_CENTER.lat + 0.01, lng: DEMO_CENTER.lng })).toBe(true) // ~1.1 km
    expect(formatDistance(0.33)).toBe('350 m')
    expect(formatDistance(1.24)).toBe('1.2 km')
  })
})
