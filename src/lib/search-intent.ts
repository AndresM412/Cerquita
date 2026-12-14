export const AI_MAX_TEXT_LENGTH = 350
export const AI_MAX_CATEGORIES = 20

export type SearchIntent = {
  category: string | null
  keywords: string[]
  openNow: boolean
  delivery: boolean
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

/** Solo se mandan etiquetas públicas y acotadas; nunca datos de negocios ni ubicación. */
export function normalizeAiCategories(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > AI_MAX_CATEGORIES) return []
  return [...new Set(value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item.length <= 80))]
}

/** La salida del modelo se considera no confiable: solo se aceptan categorías existentes. */
export function parseSearchIntent(value: unknown, categories: readonly string[]): SearchIntent | null {
  let data: unknown = value
  if (typeof value === 'string') {
    try {
      data = JSON.parse(value.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''))
    } catch {
      return null
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const input = data as Record<string, unknown>
  let category: string | null = null
  if (input.category !== null && input.category !== undefined && input.category !== '') {
    if (typeof input.category !== 'string') return null
    const wanted = normalize(input.category)
    category = categories.find((item) => normalize(item) === wanted) ?? null
    if (!category) return null
  }
  if (!Array.isArray(input.keywords)) return null
  const keywords = [...new Set(input.keywords
    .filter((item): item is string => typeof item === 'string')
    .map((item) => normalize(item))
    .filter((item) => item.length >= 2 && item.length <= 48))].slice(0, 3)
  if (!category && keywords.length === 0) return null
  return { category, keywords, openNow: input.openNow === true, delivery: input.delivery === true }
}

type PublicSearchFields = {
  name?: string | null
  category?: string | null
  description?: string | null
  tags?: readonly (string | null)[] | null
}

/** Afina negocios reales por palabras; si la categoría ya coincide, puede ampliar a esa categoría. */
export function filterAiBusinesses<T extends PublicSearchFields>(businesses: readonly T[], intent: SearchIntent): T[] {
  const candidates = intent.category
    ? businesses.filter((business) => normalize(business.category ?? '') === normalize(intent.category ?? ''))
    : [...businesses]
  if (intent.keywords.length === 0) return candidates
  const matches = candidates.filter((business) => {
    const haystack = normalize([business.name, business.category, business.description, ...(business.tags ?? [])]
      .filter(Boolean).join(' '))
    return intent.keywords.some((keyword) => haystack.includes(normalize(keyword)))
  })
  // Sin coincidencias de palabras, la categoría es una alternativa real; nunca se inventan resultados.
  return matches.length > 0 || !intent.category ? matches : candidates
}
