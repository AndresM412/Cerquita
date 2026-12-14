import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRegistrationProgress, saveRegistration } from './registration-save'
import type { RegistrationDraft } from './registration'

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(), upload: vi.fn(),
  businessList: vi.fn(), businessCreate: vi.fn(), businessUpdate: vi.fn(),
  locationList: vi.fn(), locationCreate: vi.fn(), locationUpdate: vi.fn(),
  productList: vi.fn(), productCreate: vi.fn(), productUpdate: vi.fn(), productDelete: vi.fn(),
}))
vi.mock('aws-amplify/auth', () => ({ getCurrentUser: mocks.getCurrentUser }))
vi.mock('./photos', () => ({
  uploadBusinessPhoto: mocks.upload,
  validatePhoto: (file: { size: number; type: string }) => {
    if (!file.size || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Foto inválida')
  },
}))
vi.mock('./amplify-client', () => ({
  getSellerClient: () => ({ models: {
    Business: { listBusinessBySlug: mocks.businessList, create: mocks.businessCreate, update: mocks.businessUpdate },
    PrivateLocation: { list: mocks.locationList, create: mocks.locationCreate, update: mocks.locationUpdate },
    Product: { listProductByBusinessId: mocks.productList, create: mocks.productCreate, update: mocks.productUpdate, delete: mocks.productDelete },
  } }),
}))

const draft = (): RegistrationDraft => ({
  name: 'Tamal de prueba', category: 'Comida casera', description: '',
  whatsapp: '5512345678', phone: '', instagram: '', website: '', catalogUrl: '',
  postalCode: '03020', tags: [], paymentMethods: ['efectivo'], homeDelivery: false,
  privacyAccepted: true,
  location: { lat: 19.38303, lng: -99.15946, addressText: 'Dirección privada', zoneLabel: 'Col. Narvarte' },
  products: [{ draftId: 'producto-1', name: 'Tamal', description: 'Relleno de prueba', presentation: 'Por pieza', price: '20' }],
  deliveryPoints: [{ name: 'Parque', type: 'Punto público', days: ['Mar'], startTime: '16:00' }],
})

beforeEach(() => {
  Object.values(mocks).forEach(mock => mock.mockReset())
  mocks.getCurrentUser.mockResolvedValue({ userId: 'persona-1', username: 'persona-1' })
  mocks.businessList.mockResolvedValue({ data: [] })
  mocks.businessCreate.mockResolvedValue({ data: { id: 'business-1' } })
  mocks.businessUpdate.mockResolvedValue({ data: { id: 'business-1', name: 'Tamal de prueba', slug: 'tamal-de-prueba-registro-1' } })
  mocks.locationList.mockResolvedValue({ data: [] })
  mocks.locationCreate.mockResolvedValue({ data: { id: 'location-1' } })
  mocks.locationUpdate.mockResolvedValue({ data: { id: 'location-1' } })
  mocks.productList.mockResolvedValue({ data: [] })
  mocks.productCreate.mockResolvedValue({ data: { id: 'product-1' } })
  mocks.productUpdate.mockResolvedValue({ data: { id: 'product-1' } })
  mocks.productDelete.mockResolvedValue({ data: { id: 'product-1' } })
  mocks.upload.mockResolvedValue('business-photos/identity-1/foto.jpg')
})

describe('guardar registro completo', () => {
  it('guarda por separado la dirección privada y publica solo coordenadas aproximadas al finalizar', async () => {
    const result = await saveRegistration(draft(), createRegistrationProgress('registro-1'))
    expect(result.businessId).toBe('business-1')
    expect(result.productCount).toBe(1)
    expect(mocks.businessCreate.mock.calls[0][0]).not.toHaveProperty('id')
    const publicValues = mocks.businessUpdate.mock.calls[0][0]
    expect(publicValues).not.toHaveProperty('addressText')
    expect(publicValues).not.toHaveProperty('privacyAcceptedAt')
    expect(publicValues.publicLat).not.toBe(draft().location!.lat)
    expect(publicValues.deliveryPoints[0].endTime).toBe('16:15')
    expect(mocks.locationCreate.mock.calls[0][0].addressText).toBe('Dirección privada')
    expect(mocks.productCreate.mock.calls[0][0].description).toBe('Relleno de prueba')
  })

  it('no confirma éxito al fallar un producto y reutiliza los ids confirmados al reintentar', async () => {
    const progress = createRegistrationProgress('registro-1')
    mocks.productCreate.mockResolvedValueOnce({ data: null, errors: [{ message: 'Unauthorized' }] })
    await expect(saveRegistration(draft(), progress)).rejects.toThrow()
    expect(progress.result).toBeUndefined()
    expect(mocks.businessUpdate).not.toHaveBeenCalled()
    expect(progress.businessId).toBe('business-1')
    expect(progress.locationId).toBe('location-1')
    await expect(saveRegistration(draft(), progress)).resolves.toHaveProperty('businessId', 'business-1')
    expect(mocks.businessCreate).toHaveBeenCalledTimes(1)
    expect(mocks.locationCreate).toHaveBeenCalledTimes(1)
  })

  it('no crea registros si falla una foto y evita continuar con una cuenta distinta', async () => {
    const progress = createRegistrationProgress('registro-1')
    const input = draft()
    input.businessPhoto = new File(['foto'], 'foto.jpg', { type: 'image/jpeg' })
    mocks.upload.mockRejectedValueOnce(new Error('Subida interrumpida'))
    await expect(saveRegistration(input, progress)).rejects.toThrow()
    expect(mocks.businessCreate).not.toHaveBeenCalled()
    mocks.getCurrentUser.mockResolvedValue({ userId: 'persona-2', username: 'persona-2' })
    await expect(saveRegistration(draft(), progress)).rejects.toThrow('La cuenta cambió')
    expect(mocks.businessCreate).not.toHaveBeenCalled()
  })
})
