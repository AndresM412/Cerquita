import { describe, expect, it } from 'vitest'
import { contactPhone, deliveryEndTime, LIMITS, MAX_DELIVERY_POINTS, newProduct, prepareDeliveryPoints, prepareRegistration, prepareShowcaseProducts, registrationSlug, type RegistrationDraft } from './registration'

const draft = (): RegistrationDraft => ({
  name: '  Tamales de Luan  ', category: 'Comida casera', description: '',
  whatsapp: '55 1234 5678', phone: '', instagram: '', website: '', catalogUrl: '',
  postalCode: '03020', tags: [], paymentMethods: ['efectivo'], homeDelivery: false,
  privacyAccepted: true,
  location: { lat: 19.38303, lng: -99.15946, addressText: 'Dirección privada de prueba', zoneLabel: 'Col. Narvarte' },
  products: [{ draftId: 'producto-1', name: 'Tamal', description: '', presentation: 'Por pieza', price: '' }],
  deliveryPoints: [{ name: 'Parque', type: 'Punto público', days: ['Mar'], startTime: '16:00' }],
})
const acceptedAt = '2026-12-13T23:00:00.000Z'

describe('contactPhone', () => {
  it('acepta 10 dígitos o un número ya guardado con 52 y lo guarda con la lada', () => {
    expect(contactPhone('55 1234 5678', true)).toBe('525512345678')
    expect(contactPhone('525512345678', true)).toBe('525512345678')
    expect(contactPhone('', false)).toBeUndefined()
  })

  it('rechaza números que no son de 10 dígitos', () => {
    expect(() => contactPhone('55 1234', true)).toThrow('10 dígitos')
    expect(() => contactPhone('15551234567', true)).toThrow()
    expect(() => contactPhone('', true)).toThrow()
  })
})

describe('registro completo', () => {
  it('separa la dirección exacta de lo público y prepara contactos y producto sin precio', () => {
    const result = prepareRegistration(draft(), 'registro-1', acceptedAt)
    expect(result.business.whatsapp).toBe('525512345678')
    expect(result.business.name).toBe('Tamales de Luan')
    expect(result.business).not.toHaveProperty('addressText')
    expect(result.business).not.toHaveProperty('privacyAcceptedAt')
    expect(result.business).not.toHaveProperty('owner')
    expect(result.business).not.toHaveProperty('id')
    expect(result.business.publicLat).not.toBe(draft().location!.lat)
    expect(result.business.publicLng).not.toBe(draft().location!.lng)
    expect(result.privateLocation.addressText).toBe('Dirección privada de prueba')
    expect(result.privateLocation.privacyAcceptedAt).toBe(acceptedAt)
    expect(result.products[0].price).toBeUndefined()
    const priced = draft()
    priced.products[0].price = '19.99'
    expect(prepareRegistration(priced, 'registro-1', acceptedAt).products[0].price).toBe(19.99)
  })

  it('bloquea registros sin consentimiento, producto, entrega, zona válida o con más de seis productos', () => {
    expect(() => prepareRegistration({ ...draft(), privacyAccepted: false }, 'registro-1', acceptedAt)).toThrow()
    expect(() => prepareRegistration({ ...draft(), products: [] }, 'registro-1', acceptedAt)).toThrow()
    expect(() => prepareRegistration({ ...draft(), deliveryPoints: [] }, 'registro-1', acceptedAt)).toThrow()
    expect(prepareRegistration({ ...draft(), deliveryPoints: [], homeDelivery: true }, 'registro-1', acceptedAt).business.delivery).toEqual(['domicilio'])
    expect(() => prepareRegistration({ ...draft(), location: null }, 'registro-1', acceptedAt)).toThrow()
    const products = Array.from({ length: 7 }, (_, index) => ({ ...draft().products[0], draftId: 'producto-' + index }))
    expect(() => prepareRegistration({ ...draft(), products }, 'registro-1', acceptedAt)).toThrow()
    expect(() => prepareRegistration({ ...draft(), catalogUrl: 'javascript:alert(1)' }, 'registro-1', acceptedAt)).toThrow()
  })

  it('aplica los 15 minutos y crea URL sin depender del id de DynamoDB', () => {
    expect(deliveryEndTime('16:00')).toBe('16:15')
    expect(deliveryEndTime('23:50')).toBe('00:05')
    expect(() => deliveryEndTime('25:00')).toThrow()
    expect(registrationSlug('Postrés de Karla', 'registro-1')).toBe('postres-de-karla-registro-1')
  })
})

describe('límites de los campos', () => {
  it('rechaza nombres de producto y precios demasiado grandes', () => {
    const product = { ...newProduct(), name: 'Pan' }
    expect(() => prepareShowcaseProducts([{ ...product, name: 'x'.repeat(LIMITS.productName + 1) }])).toThrow('máximo')
    expect(() => prepareShowcaseProducts([{ ...product, price: String(LIMITS.maxPrice + 1) }])).toThrow('mayor')
    expect(prepareShowcaseProducts([{ ...product, price: '20' }])[0].price).toBe(20)
  })

  it('guarda la info adicional del punto sin espacios y respeta su límite', () => {
    const point = draft().deliveryPoints[0]
    expect(prepareDeliveryPoints([{ ...point, details: '  frente a la farmacia ' }])[0].details).toBe('frente a la farmacia')
    expect(prepareDeliveryPoints([point])[0]).not.toHaveProperty('details')
    expect(() => prepareDeliveryPoints([{ ...point, details: 'x'.repeat(LIMITS.deliveryDetails + 1) }])).toThrow(String(LIMITS.deliveryDetails))
  })

  it('acepta hasta el máximo de puntos de entrega y rechaza uno más', () => {
    const point = draft().deliveryPoints[0]
    expect(prepareDeliveryPoints(Array(MAX_DELIVERY_POINTS).fill(point))).toHaveLength(MAX_DELIVERY_POINTS)
    expect(() => prepareDeliveryPoints(Array(MAX_DELIVERY_POINTS + 1).fill(point))).toThrow(String(MAX_DELIVERY_POINTS))
  })
})
