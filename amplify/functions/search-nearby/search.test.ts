import { describe, expect, it } from 'vitest'
import { MAX_RESULTS, rankNearby } from './search'

const origin = { lat: 19.3950, lng: -99.1560 }

const tamales = { name: 'Tamales Doña Lupe', category: 'Comida', tags: ['Comida casera'], publicLat: 19.3960, publicLng: -99.1560 }
const postres = { name: 'Postres de Karla', category: 'Postres', tags: ['Repostería'], publicLat: 19.3990, publicLng: -99.1560 }
const lejos = { name: 'Tamales del Norte', category: 'Comida', tags: [], publicLat: 19.5000, publicLng: -99.1560 }

describe('rankNearby', () => {
  it('ordena por distancia y deja fuera lo que está fuera del radio', () => {
    const result = rankNearby([postres, lejos, tamales], { origin, radiusKm: 3 })
    expect(result.map((r) => r.name)).toEqual(['Tamales Doña Lupe', 'Postres de Karla'])
    expect(result[0].distanceKm).toBeLessThan(result[1].distanceKm)
  })

  it('busca texto sin importar acentos ni mayúsculas, y filtra por categoría', () => {
    expect(rankNearby([tamales, postres], { origin, text: 'REPOSTERIA' }).map((r) => r.name)).toEqual([
      'Postres de Karla',
    ])
    expect(rankNearby([tamales, postres], { origin, category: 'comida' }).map((r) => r.name)).toEqual([
      'Tamales Doña Lupe',
    ])
  })

  it(`regresa máximo ${MAX_RESULTS} resultados`, () => {
    const many = Array.from({ length: 80 }, (_, i) => ({ ...tamales, name: `N${i}` }))
    expect(rankNearby(many, { origin })).toHaveLength(MAX_RESULTS)
  })
})
