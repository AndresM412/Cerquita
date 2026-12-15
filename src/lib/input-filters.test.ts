import { describe, expect, it } from 'vitest'
import { digitsOnly, instagramInput, priceInput } from './input-filters'

describe('digitsOnly', () => {
  it('quita letras y símbolos y corta en el máximo', () => {
    expect(digitsOnly('55-12ab34 5678 99', 10)).toBe('5512345678')
  })
})

describe('priceInput', () => {
  it('deja dígitos y un punto con hasta 2 decimales', () => {
    expect(priceInput('$1,5')).toBe('1.5')
    expect(priceInput('12.345')).toBe('12.34')
    expect(priceInput('1.2.3')).toBe('1.23')
    expect(priceInput('e-10')).toBe('10')
  })

  it('no deja más de 5 enteros', () => {
    expect(priceInput('1234567')).toBe('12345')
  })
})

describe('instagramInput', () => {
  it('limpia el usuario pero respeta un enlace', () => {
    expect(instagramInput('@mi negocio!')).toBe('@minegocio')
    expect(instagramInput('https://instagram.com/x')).toBe('https://instagram.com/x')
  })
})
