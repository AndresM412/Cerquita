import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getOwnBusiness } from './amplify-client'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('aws-amplify/data', () => ({
  generateClient: ({ authMode }: { authMode: string }) => {
    if (authMode !== 'userPool') throw new Error('Se requiere sesión para cargar Mi negocio')
    return { models: { Business: { get } } }
  },
}))

const user = { userId: 'abc', username: 'cuenta-prueba' }

describe('negocio de la cuenta autenticada', () => {
  beforeEach(() => { get.mockReset() })

  it('recupera el negocio publicado con el identificador estable y no expone owner', async () => {
    get.mockResolvedValue({ data: { name: 'Pan de barrio', owner: 'abc::cuenta-prueba' } })
    await expect(getOwnBusiness(user)).resolves.toEqual({ name: 'Pan de barrio' })
    expect(get).toHaveBeenCalledWith({ id: 'seller-ba7816bf8f01cfea414140de5dae2223' }, expect.anything())
  })

  it('distingue una cuenta sin negocio de un fallo de AppSync', async () => {
    get.mockResolvedValueOnce({ data: null }).mockResolvedValueOnce({ data: null, errors: [{ message: 'Unauthorized' }] })
    await expect(getOwnBusiness(user)).resolves.toBeNull()
    await expect(getOwnBusiness(user)).rejects.toThrow('Unauthorized')
  })

  it('no presenta un negocio de otra cuenta como propio', async () => {
    get.mockResolvedValue({ data: { name: 'Otro negocio', owner: 'def::otra-cuenta' } })
    await expect(getOwnBusiness(user)).rejects.toThrow('No se pudo confirmar')
  })
})
