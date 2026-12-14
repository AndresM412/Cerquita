import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getOwnBusiness } from './amplify-client'

const { list } = vi.hoisted(() => ({ list: vi.fn() }))
vi.mock('aws-amplify/data', () => ({
  generateClient: ({ authMode }: { authMode: string }) => {
    if (authMode !== 'userPool') throw new Error('La consulta debe usar la sesión de Cognito.')
    return { models: { Business: { list } } }
  },
}))

const user = { userId: 'abc', username: 'cuenta-prueba' }

describe('negocio de la cuenta autenticada', () => {
  beforeEach(() => list.mockReset())

  it('busca en páginas siguientes y abre el slug guardado sin exponer owner', async () => {
    list.mockResolvedValueOnce({ data: [], nextToken: 'siguiente' }).mockResolvedValueOnce({
      data: [{ id: 'id-generado-por-amplify', name: 'Pan de barrio', slug: 'pan-de-barrio-3', owner: 'abc::cuenta-prueba' }],
    })

    await expect(getOwnBusiness(user)).resolves.toEqual({ id: 'id-generado-por-amplify', name: 'Pan de barrio', slug: 'pan-de-barrio-3' })
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ nextToken: 'siguiente' }))
  })

  it('no presenta un negocio de otra cuenta como propio', async () => {
    list.mockResolvedValue({ data: [{ slug: 'otro', owner: 'def::otra-cuenta' }] })
    await expect(getOwnBusiness(user)).resolves.toBeNull()
  })

  it('distingue una falla de AppSync de una cuenta sin negocio', async () => {
    list.mockResolvedValue({ data: [], errors: [{ message: 'Unauthorized' }] })
    await expect(getOwnBusiness(user)).rejects.toThrow('Unauthorized')
  })
})
