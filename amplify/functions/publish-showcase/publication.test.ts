import { describe, expect, it } from 'vitest'
import { readPublication } from './publication'

const base = { businessName: 'Mi negocio', category: 'Postres', whatsapp: '+52 55 1234 5678', zoneLabel: 'Narvarte' }
const draft = { productId: '0f370021-145b-422c-8aa0-c43c89aadbde', productName: 'Pan dulce', photo: '/9j//9k=' }

describe('validación de publicación', () => {
  it('admite publicar sin producto y conserva el texto manual cuando hay uno', () => {
    expect(readPublication(base)).not.toHaveProperty('product')
    expect(readPublication({ ...base, ...draft, productDescription: '  Hecho por encargo.  ' }).product)
      .toMatchObject({ name: 'Pan dulce', description: 'Hecho por encargo.' })
  })

  it('no admite texto por encima del límite ni bytes que no tengan formato JPG', () => {
    expect(() => readPublication({ ...base, ...draft, productDescription: 'a'.repeat(241) })).toThrow('240')
    expect(() => readPublication({ ...base, ...draft, photo: 'aG9sYQ==' })).toThrow('JPG')
  })

  it('no admite precio negativo ni un negocio sin zona pública', () => {
    expect(() => readPublication({ ...base, ...draft, price: -1 })).toThrow('precio')
    expect(() => readPublication({ ...base, zoneLabel: ' ' })).toThrow('colonia')
  })
})
