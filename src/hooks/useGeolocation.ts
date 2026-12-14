import { useCallback, useEffect, useState } from 'react'
import type { LatLng } from '../lib/geo'

export type GeolocationState = {
  position: LatLng | null
  status: 'asking' | 'ok' | 'denied' | 'unavailable'
}

const supported = typeof navigator !== 'undefined' && 'geolocation' in navigator

/**
 * Ubicación del navegador. Se pide al abrir la página y otra vez con `locate()`
 * (botón "Mi ubicación"). Nunca se guarda ni se manda a ningún lado: solo centra la búsqueda.
 */
export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    position: null,
    status: supported ? 'asking' : 'unavailable',
  })

  const request = useCallback(() => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setState({ position: { lat: coords.latitude, lng: coords.longitude }, status: 'ok' }),
      (error) =>
        setState((current) => ({
          position: current.position,
          status: error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable',
        })),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    )
  }, [])

  useEffect(() => {
    if (supported) request()
  }, [request])

  const locate = useCallback(() => {
    if (!supported) return
    setState((current) => ({ ...current, status: 'asking' }))
    request()
  }, [request])

  return { ...state, locate }
}
