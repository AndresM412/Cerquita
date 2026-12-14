import { describe, expect, it } from 'vitest'
import { filterSearchResults, getSearchCategories } from './search-results'

const now = new Date('2026-12-14T16:00:00Z') // lunes, 10 am en CDMX
const noFilters = { openNow: false, delivery: false, verified: false }

describe('resultados de búsqueda', () => {
  it('combina los filtros con el horario de CDMX y ordena por distancia sin modificar la lista original', () => {
    const base = {
      hours: JSON.stringify({ lun: [['09:00', '12:00']] }),
      delivery: ['domicilio'],
      verificationStatus: 'VERIFIED',
    }
    const businesses = [
      { ...base, id: 'lejos', distanceKm: 2 },
      { ...base, id: 'cerrado', distanceKm: 0.1, hours: JSON.stringify({ lun: [['16:00', '20:00']] }) },
      { ...base, id: 'sin-envio', distanceKm: 0.2, delivery: ['recoger'] },
      { ...base, id: 'no-verificado', distanceKm: 0.3, verificationStatus: 'NONE' },
      { ...base, id: 'cerca', distanceKm: 0.5 },
    ]
    const result = filterSearchResults(businesses, { openNow: true, delivery: true, verified: true }, now)
    expect(result.map((item) => item.id)).toEqual(['cerca', 'lejos'])
    expect(businesses.map((item) => item.id)).toEqual(['lejos', 'cerrado', 'sin-envio', 'no-verificado', 'cerca'])
  })

  it('mantiene negocios sin datos opcionales al quitar filtros y no los considera abiertos ni con envío', () => {
    const businesses = [
      { id: 'sin-distancia', hours: null, delivery: null },
      { id: 'nuevo', distanceKm: 1, hours: null, delivery: null },
    ]
    expect(filterSearchResults(businesses, noFilters, now).map((item) => item.id)).toEqual(['nuevo', 'sin-distancia'])
    expect(filterSearchResults(businesses, { ...noFilters, openNow: true }, now)).toEqual([])
    expect(filterSearchResults(businesses, { ...noFilters, delivery: true }, now)).toEqual([])
    expect(filterSearchResults([], noFilters, now)).toEqual([])
  })

  it('obtiene categorías de los datos reales, elimina duplicados y conserva una selección sin resultados', () => {
    expect(getSearchCategories([
      { category: 'Postres' }, { category: 'Comida' }, { category: 'Postres' },
      { category: null }, { category: '  ' }, {},
    ], 'Belleza')).toEqual(['Belleza', 'Comida', 'Postres'])
  })
})
