import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteAccount, deleteBusiness, draftFromBusiness, prepareBusinessEdit, saveBusinessEdit } from './business-edit'
import { emptySchedule } from './schedule'

const mocks = vi.hoisted(() => ({
  own: vi.fn(), calls: [] as string[], remove: vi.fn(), upload: vi.fn(), failUser: false,
  business: { get: vi.fn(), update: vi.fn(), delete: vi.fn() },
  product: { list: vi.fn(), delete: vi.fn() },
  location: { list: vi.fn(), delete: vi.fn() },
}))
vi.mock('aws-amplify/auth', () => ({
  getCurrentUser: async () => ({ userId: 'cuenta', username: 'nombre' }),
  deleteUser: async () => { mocks.calls.push('cuenta'); if (mocks.failUser) throw new Error('Cognito') },
}))
vi.mock('aws-amplify/storage', () => ({ remove: mocks.remove }))
vi.mock('./photos', () => ({ uploadBusinessPhoto: mocks.upload, validatePhoto: () => {} }))
vi.mock('./amplify-client', () => ({
  getOwnBusiness: mocks.own,
  getSellerClient: () => ({ models: {
    Business: mocks.business,
    Product: { listProductByBusinessId: mocks.product.list, delete: mocks.product.delete },
    PrivateLocation: mocks.location,
  } }),
}))

const stored = {
  name: 'Tamales Luan', category: 'Comida casera', description: 'Los de siempre', tags: ['tamales', null],
  whatsapp: '525512345678', phone: null, instagram: '@luan', website: null, catalogUrl: null,
  hours: JSON.stringify({ lun: [['08:00', '13:00']], mie: [['08:00', '13:00']] }),
  paymentMethods: ['efectivo'], delivery: ['punto_medio', 'domicilio'],
  postalCode: '03020', zoneLabel: 'Col. Narvarte',
  deliveryPoints: [{ name: 'Parque', type: 'Punto público', days: ['Mar', 'Xyz'], startTime: '16:00' }, null],
}

describe('editar el negocio', () => {
  it('llena el formulario con lo guardado, incluidos puntos de entrega y dirección privada', () => {
    const draft = draftFromBusiness(stored, { lat: 19.39, lng: -99.15, addressText: 'Calle 1' })
    expect(draft).toMatchObject({
      schedule: { Lun: [{ opens: '08:00', closes: '13:00' }], Mar: [], Mié: [{ opens: '08:00', closes: '13:00' }] }, homeDelivery: true, tags: 'tamales',
      postalCode: '03020', address: 'Calle 1', locationChanged: false,
      location: { lat: 19.39, lng: -99.15, zoneLabel: 'Col. Narvarte' },
      points: [{ name: 'Parque', type: 'Punto público', days: ['Mar'], startTime: '16:00' }],
    })

    const { business, privateLocation } = prepareBusinessEdit({ ...draft, homeDelivery: false, instagram: ' ', whatsapp: '55 1234 5678' })
    expect(business.delivery).toEqual(['punto_medio'])
    expect(business.deliveryPoints[0].endTime).toBe('16:15')
    expect(business.instagram).toBeNull()
    expect(business.whatsapp).toBe('525512345678')
    expect(JSON.parse(business.hours!)).toEqual({ lun: [['08:00', '13:00']], mie: [['08:00', '13:00']] })
    // Sin cambios de ubicación no se tocan ni la zona pública ni la dirección privada
    expect(business).not.toHaveProperty('publicLat')
    expect(privateLocation).toBeNull()
  })

  it('al cambiar de ubicación pide buscar la zona y publica solo la aproximada', () => {
    const draft = { ...draftFromBusiness(stored), postalCode: '06700', locationChanged: true, location: null }
    expect(() => prepareBusinessEdit(draft)).toThrow('Buscar mi zona')

    const exact = { lat: 19.41234, lng: -99.16789, zoneLabel: 'Col. Roma Norte' }
    const { business, privateLocation } = prepareBusinessEdit({ ...draft, location: exact, address: 'Privada 5' })
    expect(privateLocation).toEqual({ lat: exact.lat, lng: exact.lng, addressText: 'Privada 5' })
    expect(business).toMatchObject({ zoneLabel: 'Col. Roma Norte', postalCode: '06700', showExactLocation: false })
    expect(business.publicLat).not.toBe(exact.lat)
    expect(business.publicLng).not.toBe(exact.lng)
  })

  it('rechaza un horario al revés y quita el horario si no hay días', () => {
    const draft = draftFromBusiness(stored)
    expect(() => prepareBusinessEdit({ ...draft, schedule: { ...draft.schedule, Lun: [{ opens: '18:00', closes: '09:00' }] } })).toThrow('posterior a la apertura')
    expect(prepareBusinessEdit({ ...draft, schedule: emptySchedule() }).business.hours).toBeNull()
  })
})

describe('guardar y borrar', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.calls.length = 0
    mocks.own.mockResolvedValue({ id: 'negocio', slug: 'mi-negocio', name: 'Tamales Luan' })
    mocks.business.get.mockResolvedValue({ data: { id: 'negocio', delivery: ['recoger'], photoKeys: ['vieja.jpg'] } })
    mocks.remove.mockResolvedValue({})
    for (const [name, fn] of [['producto', mocks.product.delete], ['ubicacion', mocks.location.delete], ['negocio', mocks.business.delete], ['update', mocks.business.update]] as const) {
      fn.mockImplementation(async (input: { id: string }) => { mocks.calls.push(`${name}:${input.id}`); return { data: { id: input.id } } })
    }
  })

  it('con foto nueva sube la nueva, guarda y después quita la anterior', async () => {
    mocks.upload.mockResolvedValue('nueva.jpg')
    await saveBusinessEdit('mi-negocio', { ...draftFromBusiness(stored), photo: new File(['x'], 'a.jpg', { type: 'image/jpeg' }) })
    expect(mocks.business.update).toHaveBeenCalledWith(expect.objectContaining({ id: 'negocio', photoKeys: ['nueva.jpg'], delivery: ['punto_medio', 'domicilio'] }), expect.anything())
    expect(mocks.location.list).not.toHaveBeenCalled()
    expect(mocks.remove).toHaveBeenCalledWith({ path: 'vieja.jpg' })
  })

  it('borra productos y ubicación antes que el negocio, y luego sus fotos', async () => {
    mocks.product.list.mockResolvedValue({ data: [{ id: 'p1', photoKey: 'p1.jpg' }, { id: 'p2', photoKey: null }] })
    mocks.location.list.mockResolvedValueOnce({ data: [], nextToken: 'sigue' }).mockResolvedValueOnce({ data: [{ id: 'l1' }] })
    await deleteBusiness('mi-negocio')
    expect(mocks.calls).toEqual(['producto:p1', 'producto:p2', 'ubicacion:l1', 'negocio:negocio'])
    expect(mocks.remove.mock.calls.map(([input]) => input.path)).toEqual(['vieja.jpg', 'p1.jpg'])
  })

  it('al eliminar la cuenta borra primero el negocio y al final el usuario', async () => {
    mocks.failUser = false
    mocks.product.list.mockResolvedValue({ data: [] })
    mocks.location.list.mockResolvedValue({ data: [] })
    await deleteAccount('mi-negocio')
    expect(mocks.calls).toEqual(['negocio:negocio', 'cuenta'])
  })

  it('avisa si el negocio se borró pero la cuenta no', async () => {
    mocks.failUser = true
    await expect(deleteAccount(null)).rejects.toThrow('Tu negocio ya se borró')
    mocks.failUser = false
  })

  it('no toca nada si la cuenta no es dueña del negocio', async () => {
    mocks.own.mockResolvedValueOnce(null)
    await expect(deleteBusiness('otro')).rejects.toThrow('No tienes permiso')
    expect(mocks.business.get).not.toHaveBeenCalled()
    expect(mocks.calls).toEqual([])
  })
})
