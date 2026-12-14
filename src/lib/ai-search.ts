import { getClient, searchNearby, type NearbyBusiness, type SearchNearbyParams } from './amplify-client'
import {
  AI_MAX_TEXT_LENGTH, filterAiBusinesses, normalizeAiCategories, parseSearchIntent,
  type SearchIntent,
} from './search-intent'

const requests = new Map<string, Promise<SearchIntent>>()

/** Una configuración antigua no tiene esta consulta: el sitio sigue con búsqueda normal. */
export function isAiSearchAvailable(): boolean {
  try {
    return typeof getClient().queries.aiSearch === 'function'
  } catch {
    return false
  }
}

/** Reutiliza interpretaciones de esta pestaña; no almacena negocios ni ubicación. */
export async function analyzeSearch(text: string, inputCategories: readonly string[]): Promise<SearchIntent> {
  const prompt = text.trim()
  const categories = normalizeAiCategories(inputCategories)
  if (!prompt || prompt.length > AI_MAX_TEXT_LENGTH || categories.length === 0) {
    throw new Error('La consulta no se puede interpretar con IA.')
  }
  const key = JSON.stringify([prompt, categories])
  const cached = requests.get(key)
  if (cached) return cached

  const request = (async () => {
    const client = getClient()
    if (typeof client.queries.aiSearch !== 'function') throw new Error('IA no disponible en este backend.')
    const { data, errors } = await client.queries.aiSearch({ text: prompt, categories })
    if (errors?.length || data?.usedAI !== true) throw new Error('La búsqueda con IA no está disponible.')
    const intent = parseSearchIntent(data, categories)
    if (!intent) throw new Error('La búsqueda con IA no devolvió una interpretación válida.')
    return intent
  })()

  requests.set(key, request)
  void request.catch(() => requests.delete(key))
  if (requests.size > 20) {
    const oldest = requests.keys().next().value
    if (oldest !== undefined) requests.delete(oldest)
  }
  return request
}

export type AutomaticSearchResult = {
  businesses: NearbyBusiness[]
  intent: SearchIntent | null
  aiFailed: boolean
}

/** La IA solo se invoca si la consulta normal terminó correctamente y no encontró coincidencias. */
export async function searchWithAiFallback(
  params: SearchNearbyParams,
  inputCategories: readonly string[],
): Promise<AutomaticSearchResult> {
  const businesses = await searchNearby(params)
  const normal: AutomaticSearchResult = { businesses, intent: null, aiFailed: false }
  const categories = normalizeAiCategories(inputCategories)
  if (businesses.length > 0 || !params.text?.trim() || categories.length === 0 || !isAiSearchAvailable()) {
    return normal
  }

  let intent: SearchIntent
  try {
    intent = await analyzeSearch(params.text, categories)
  } catch {
    return { ...normal, aiFailed: true }
  }
  // Se conserva la categoría elegida por la persona; la IA no puede saltarse ese filtro.
  const category = params.category || intent.category || undefined
  const interpreted = { ...intent, category: category ?? null }
  const candidates = await searchNearby({ ...params, text: undefined, category })
  return { businesses: filterAiBusinesses(candidates, interpreted), intent: interpreted, aiFailed: false }
}
