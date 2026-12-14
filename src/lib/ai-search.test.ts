import { beforeEach, describe, expect, it, vi } from 'vitest'
import { analyzeSearch, isAiSearchAvailable, searchWithAiFallback } from './ai-search'

const { client, aiSearch, searchNearby } = vi.hoisted(() => {
  const aiSearch = vi.fn()
  return { aiSearch, searchNearby: vi.fn(), client: { queries: { aiSearch } } }
})
vi.mock('./amplify-client', () => ({ getClient: () => client, searchNearby }))

describe('cliente de búsqueda con IA', () => {
  beforeEach(() => { aiSearch.mockReset(); searchNearby.mockReset() })

  it('reutiliza la misma interpretación y solo manda texto y categorías', async () => {
    aiSearch.mockResolvedValueOnce({ data: { usedAI: true, category: 'Postres', keywords: ['pastel'], openNow: false, delivery: false } })
    const first = analyzeSearch('un dulce para mi fiesta', ['Postres'])
    const second = analyzeSearch('un dulce para mi fiesta', ['Postres'])
    const [a, b] = await Promise.all([first, second])
    expect(a).toEqual(b)
    expect(aiSearch).toHaveBeenCalledTimes(1)
    expect(aiSearch).toHaveBeenCalledWith({ text: 'un dulce para mi fiesta', categories: ['Postres'] })
    expect(isAiSearchAvailable()).toBe(true)
  })

  it('rechaza una falla de permisos para que la pantalla use la búsqueda normal', async () => {
    aiSearch.mockResolvedValueOnce({ data: null, errors: [{ message: 'Unauthorized' }] })
    await expect(analyzeSearch('consulta sin permisos', ['Postres'])).rejects.toThrow()
  })

  it('rechaza el modo de respaldo y las respuestas no validadas', async () => {
    aiSearch.mockResolvedValueOnce({ data: { usedAI: false, category: null, keywords: [] } })
    await expect(analyzeSearch('modelo temporalmente no disponible', ['Postres'])).rejects.toThrow()
    aiSearch.mockResolvedValueOnce({ data: { usedAI: true, category: 'Inventada', keywords: ['pastel'] } })
    await expect(analyzeSearch('modelo devuelve categoría inventada', ['Postres'])).rejects.toThrow()
    const operation = client.queries.aiSearch
    try {
      Reflect.deleteProperty(client.queries, 'aiSearch')
      expect(isAiSearchAvailable()).toBe(false)
      await expect(analyzeSearch('backend todavía sin actualizar', ['Postres'])).rejects.toThrow()
    } finally {
      client.queries.aiSearch = operation
    }
  })

  it('no invoca IA cuando la búsqueda normal encuentra negocios, aunque luego un filtro los oculte', async () => {
    const businesses = [{ id: 'tamales', name: 'Tamales', category: 'Comida', hours: null, distanceKm: 1 }]
    searchNearby.mockResolvedValueOnce(businesses)
    const params = { lat: 19.39, lng: -99.15, text: 'tamales' }
    await expect(searchWithAiFallback(params, ['Comida'])).resolves.toEqual({ businesses, intent: null, aiFailed: false })
    expect(searchNearby).toHaveBeenCalledTimes(1)
    expect(searchNearby).toHaveBeenCalledWith(params)
    expect(aiSearch).not.toHaveBeenCalled()
  })

  it('solo interpreta con IA después de obtener cero coincidencias normales y consulta negocios reales', async () => {
    searchNearby.mockResolvedValueOnce([]).mockResolvedValueOnce([
      { id: 'pasteles', name: 'Pasteles', category: 'Postres', distanceKm: 1 },
      { id: 'ropa', name: 'Ropa', category: 'Ropa', distanceKm: 2 },
    ])
    aiSearch.mockResolvedValueOnce({ data: {
      usedAI: true, category: 'Postres', keywords: ['pastel'], openNow: false, delivery: false,
    } })
    const params = { lat: 19.39, lng: -99.15, text: 'Algo dulce para una fiesta: automático', radiusKm: 5 }
    const result = await searchWithAiFallback(params, ['Postres', 'Ropa'])
    expect(result.businesses.map((item) => item.id)).toEqual(['pasteles'])
    expect(result.intent?.category).toBe('Postres')
    expect(searchNearby).toHaveBeenNthCalledWith(1, params)
    expect(searchNearby).toHaveBeenNthCalledWith(2, { ...params, text: undefined, category: 'Postres' })
    expect(aiSearch).toHaveBeenCalledTimes(1)
  })

  it('no usa IA para tapar errores de datos y conserva la respuesta normal si falla el modelo', async () => {
    searchNearby.mockRejectedValueOnce(new Error('Error de AppSync'))
    await expect(searchWithAiFallback({ lat: 19, lng: -99, text: 'consulta con error de datos' }, ['Comida']))
      .rejects.toThrow('Error de AppSync')
    expect(aiSearch).not.toHaveBeenCalled()

    searchNearby.mockReset()
    searchNearby.mockResolvedValueOnce([])
    aiSearch.mockResolvedValueOnce({ data: { usedAI: false } })
    await expect(searchWithAiFallback({ lat: 19, lng: -99, text: 'modelo sin respuesta: automático' }, ['Comida']))
      .resolves.toEqual({ businesses: [], intent: null, aiFailed: true })
    expect(searchNearby).toHaveBeenCalledTimes(1)
  })

})
