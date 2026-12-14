import { beforeEach, describe, expect, it, vi } from 'vitest'
import { saveShowcase } from './showcase-save'

const mocks = vi.hoisted(() => ({ business: vi.fn(), list: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() }))
vi.mock('aws-amplify/auth', () => ({ getCurrentUser: async () => ({ userId: 'cuenta', username: 'nombre' }) }))
vi.mock('./amplify-client', () => ({
  getOwnBusiness: mocks.business,
  getSellerClient: () => ({ models: { Product: {
    listProductByBusinessId: mocks.list, create: mocks.create, update: mocks.update, delete: mocks.delete,
  } } }),
}))

const owner = 'cuenta::nombre'
const draft = (draftId: string) => ({ draftId, name: `Producto ${draftId}`, price: '50', description: '', presentation: 'Por caja' })

describe('edición de un muestrario publicado', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mocks.business.mockResolvedValue({ id: 'negocio', slug: 'mi-negocio' })
    for (const mutation of [mocks.create, mocks.update, mocks.delete]) mutation.mockResolvedValue({ data: { id: 'ok' } })
  })

  it('conserva la foto actual y solo quita registros retirados explícitamente', async () => {
    mocks.list.mockResolvedValue({ data: [{ id: 'actual', owner, photoKey: 'foto.jpg' }, { id: 'retirado', owner }, { id: 'otro', owner }] })
    await saveShowcase('mi-negocio', [draft('actual'), draft('nuevo')], ['actual', 'retirado'])
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ id: 'actual', photoKey: 'foto.jpg', price: 50 }), expect.anything())
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ businessId: 'negocio', name: 'Producto nuevo' }), expect.anything())
    expect(mocks.create.mock.calls[0][0]).not.toHaveProperty('id')
    expect(mocks.delete).toHaveBeenCalledExactlyOnceWith({ id: 'retirado' }, expect.anything())
  })

  it('al reintentar quita el producto que sí se creó con el id que generó AWS', async () => {
    const attempted = new Set<string>()
    mocks.list.mockResolvedValueOnce({ data: [] })
    mocks.create.mockResolvedValueOnce({ data: { id: 'generado-1' } }).mockResolvedValueOnce({ data: null, errors: [{ message: 'falla' }] })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(saveShowcase('mi-negocio', [draft('a'), draft('b')], [], attempted)).rejects.toThrow('No pudimos guardar')
    expect(attempted).toEqual(new Set(['generado-1']))

    mocks.list.mockResolvedValueOnce({ data: [{ id: 'generado-1', owner }] })
    await saveShowcase('mi-negocio', [draft('a'), draft('b')], [], attempted)
    expect(mocks.delete).toHaveBeenCalledWith({ id: 'generado-1' }, expect.anything())
  })

  it('rechaza una cuenta que no es dueña antes de consultar ni escribir productos', async () => {
    mocks.business.mockResolvedValueOnce(null)
    await expect(saveShowcase('otro-negocio', [draft('nuevo')], [])).rejects.toThrow('No tienes permiso')
    expect(mocks.list).not.toHaveBeenCalled()
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it('permite quitar el último producto y respeta el máximo contando altas de otra pestaña', async () => {
    mocks.list.mockResolvedValueOnce({ data: [{ id: 'ultimo', owner }] })
    await saveShowcase('mi-negocio', [], ['ultimo'])
    expect(mocks.delete).toHaveBeenCalledWith({ id: 'ultimo' }, expect.anything())

    mocks.list.mockResolvedValueOnce({ data: Array.from({ length: 6 }, (_, index) => ({ id: String(index), owner })) })
    await expect(saveShowcase('mi-negocio', [draft('nuevo')], [])).rejects.toThrow('hasta 6 productos')
    expect(mocks.create).not.toHaveBeenCalled()
  })
})
