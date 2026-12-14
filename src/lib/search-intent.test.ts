import { describe, expect, it } from 'vitest'
import { filterAiBusinesses, normalizeAiCategories, parseSearchIntent } from './search-intent'

describe('interpretación de búsquedas con IA', () => {
  it('acepta JSON con cercas, usa la categoría real y limita palabras y booleanos', () => {
    const raw = '```json\n{"category":"postres","keywords":["Pastel","pastel","cumpleaños","fiesta","extra",null],"openNow":"true","delivery":true}\n```'
    expect(parseSearchIntent(raw, ['Comida', 'Postres'])).toEqual({
      category: 'Postres', keywords: ['pastel', 'cumpleanos', 'fiesta'], openNow: false, delivery: true,
    })
    expect(normalizeAiCategories(['Postres', 'Postres', null, ' '])).toEqual(['Postres'])
    expect(normalizeAiCategories(Array(21).fill('Postres'))).toEqual([])
  })

  it('rechaza categorías inventadas, JSON inválido y respuestas sin intención utilizable', () => {
    expect(parseSearchIntent('{"category":"Inventada","keywords":["pastel"]}', ['Postres'])).toBeNull()
    expect(parseSearchIntent('Respuesta: compra en un negocio inventado', ['Postres'])).toBeNull()
    expect(parseSearchIntent({ category: null, keywords: [], openNow: true }, ['Postres'])).toBeNull()
    expect(parseSearchIntent({ category: 'Postres', keywords: 'pastel' }, ['Postres'])).toBeNull()
  })

  it('solo devuelve negocios recibidos de AWS y permite ampliar a una categoría real', () => {
    const businesses = [
      { id: 'pasteles', category: 'Postres', description: 'Pasteles por encargo' },
      { id: 'flanes', category: 'Postres', description: 'Flanes caseros' },
      { id: 'tacos', category: 'Comida', description: 'Tacos para fiestas' },
    ]
    const intent = { category: 'Postres', keywords: ['pastel'], openNow: false, delivery: false }
    expect(filterAiBusinesses(businesses, intent).map((item) => item.id)).toEqual(['pasteles'])
    expect(filterAiBusinesses(businesses, { ...intent, keywords: ['macarons'] }).map((item) => item.id))
      .toEqual(['pasteles', 'flanes'])
    expect(filterAiBusinesses(businesses, { ...intent, category: null, keywords: ['inexistente'] })).toEqual([])
    expect(businesses).toHaveLength(3)
  })
})
