import { useEffect, useState } from 'react'
import { searchWithAiFallback, type AutomaticSearchResult } from '../lib/ai-search'
import type { SearchNearbyParams } from '../lib/amplify-client'

type Result = { key: string; data: AutomaticSearchResult | null; error: Error | null }

/** Busca primero de forma normal y conserva solo la respuesta de la consulta actual. */
export function useAiSearch(
  { lat, lng, radiusKm, text, category }: SearchNearbyParams,
  categories: readonly string[],
  enabled: boolean,
) {
  const categoryKey = JSON.stringify(categories)
  const key = JSON.stringify([lat, lng, radiusKm, text, category, categoryKey])
  const [result, setResult] = useState<Result | null>(null)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    searchWithAiFallback({ lat, lng, radiusKm, text, category }, JSON.parse(categoryKey) as string[])
      .then((data) => {
        if (!cancelled) setResult({ key, data, error: null })
      })
      .catch((error: unknown) => {
        if (!cancelled) setResult({ key, data: null,
          error: error instanceof Error ? error : new Error(String(error)) })
      })
    return () => { cancelled = true }
  }, [enabled, key, lat, lng, radiusKm, text, category, categoryKey])

  const current = enabled && result?.key === key ? result : null
  return {
    businesses: current?.data?.businesses ?? [],
    intent: current?.data?.intent ?? null,
    aiFailed: current?.data?.aiFailed ?? false,
    loading: enabled && current === null,
    error: current?.error ?? null,
  }
}
