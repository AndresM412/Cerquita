import { describe, expect, it } from 'vitest'
import { MAX_SHOWCASE_PRODUCTS, canAddShowcaseProduct, formatFromPrice } from './showcase'

describe('canAddShowcaseProduct', () => {
  it('deja agregar hasta 6 y no un séptimo', () => {
    expect(canAddShowcaseProduct(MAX_SHOWCASE_PRODUCTS - 1)).toBe(true)
    expect(canAddShowcaseProduct(MAX_SHOWCASE_PRODUCTS)).toBe(false)
  })
})

describe('formatFromPrice', () => {
  it('muestra "Desde $X" con separador de miles', () => {
    expect(formatFromPrice(20)).toBe('Desde $20')
    expect(formatFromPrice(1250.5)).toBe('Desde $1,250.5')
  })

  it('sin precio no muestra nada', () => {
    expect(formatFromPrice(undefined)).toBeNull()
    expect(formatFromPrice(null)).toBeNull()
    expect(formatFromPrice(0)).toBeNull()
  })
})
