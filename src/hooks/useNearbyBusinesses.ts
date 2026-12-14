import { useEffect, useState } from 'react'
import { searchNearby, type NearbyBusiness, type SearchNearbyParams } from '../lib/amplify-client'
import { DEMO_CENTER } from '../lib/map-features'

/** Centro de la demo (Col. Narvarte) cuando no hay permiso de ubicación. */
export const DEFAULT_ORIGIN = DEMO_CENTER

type Result = {
  key: string
  businesses: NearbyBusiness[]
  error: Error | null
}

/**
 * Uso en MapPage / SearchPage:
 *   const { businesses, loading, error } = useNearbyBusinesses({ ...DEFAULT_ORIGIN, text: q })
 * Cada negocio trae `distanceKm` y viene ordenado del más cercano al más lejano.
 */
export function useNearbyBusinesses({ lat, lng, radiusKm, text, category }: SearchNearbyParams) {
  const key = JSON.stringify([lat, lng, radiusKm, text, category])
  const [result, setResult] = useState<Result | null>(null)

  useEffect(() => {
    let cancelled = false
    searchNearby({ lat, lng, radiusKm, text, category })
      .then((businesses) => {
        if (!cancelled) setResult({ key, businesses, error: null })
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setResult({ key, businesses: [], error: error instanceof Error ? error : new Error(String(error)) })
        }
      })
    return () => {
      cancelled = true
    }
  }, [key, lat, lng, radiusKm, text, category])

  // Mientras llega la respuesta de la búsqueda actual, está cargando
  const current = result?.key === key ? result : null
  return {
    businesses: current?.businesses ?? [],
    loading: current === null,
    error: current?.error ?? null,
  }
}
