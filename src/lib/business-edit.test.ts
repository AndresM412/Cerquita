import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteAccount, deleteBusiness, draftFromBusiness, prepareBusinessEdit, saveBusinessEdit } from './business-edit'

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
}

describe('editar el negocio', () => {
  it('llena el formulario con lo guardado y conserva los puntos de entrega al guardar', () => {
    const draft = draftFromBusiness(stored)
    expect(draft).toMatchObject({ days: ['Lun', 'Mié'], opens: '08:00', closes: '13:00', homeDelivery: true, tags: 'tamales' })

    const values = prepareBusinessEdit({ ...draft, homeDelivery: false, instagram: ' ', whatsapp: '55 1234 5678' }, stored.delivery)
    expect(values.delivery).toEqual(['punto_medio'])
    expect(values.instagram).toBeNull()
    expect(values.whatsapp).toBe('525512345678')
    expect(JSON.parse(values.hours!)).toEqual({ lun: [['08:00', '13:00']], mie: [['08:00', '13:00']] })
  })

  it('rechaza un horario al revés y quita el horario si no hay días', () => {
    const draft = draftFromBusiness(stored)
    expect(() => prepareBusinessEdit({ ...draft, opens: '18:00', closes: '09:00' }, [])).toThrow('posterior a la apertura')
    expect(prepareBusinessEdit({ ...draft, days: [] }, []).hours).toBeNull()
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
    expect(mocks.business.update).toHaveBeenCalledWith(expect.objectContaining({ id: 'negocio', photoKeys: ['nueva.jpg'], delivery: ['recoger', 'domicilio'] }), expect.anything())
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
