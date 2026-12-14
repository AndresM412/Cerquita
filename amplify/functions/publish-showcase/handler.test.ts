import { beforeEach, describe, expect, it, vi } from 'vitest'
import { handler } from './handler'

const { sendDb, sendS3 } = vi.hoisted(() => ({ sendDb: vi.fn(), sendS3: vi.fn() }))
vi.mock('@aws-sdk/lib-dynamodb', async (load) => ({
  ...await load<typeof import('@aws-sdk/lib-dynamodb')>(),
  DynamoDBDocumentClient: { from: () => ({ send: sendDb }) },
}))
vi.mock('@aws-sdk/client-s3', async (load) => ({
  ...await load<typeof import('@aws-sdk/client-s3')>(),
  S3Client: class { send = sendS3 },
}))

const args = {
  businessName: 'Mi negocio', category: 'Postres', whatsapp: '+52 55 1234 5678', zoneLabel: 'Narvarte',
  productId: '0f370021-145b-422c-8aa0-c43c89aadbde', productName: 'Pan dulce',
  productDescription: 'Hecho por encargo.', photo: '/9j//9k=',
}
const publish = (identity: unknown, input: Parameters<typeof handler>[0]['arguments'] = args) => handler({ identity, arguments: input } as Parameters<typeof handler>[0],
  {} as Parameters<typeof handler>[1], () => {})

describe('publicación autenticada', () => {
  beforeEach(() => { sendDb.mockReset(); sendS3.mockReset() })

  it('rechaza a visitantes y no escribe si el registro pertenece a otra cuenta', async () => {
    await expect(publish(null)).rejects.toThrow('Inicia sesión')
    expect(sendDb).not.toHaveBeenCalled()
    sendDb.mockResolvedValueOnce({ Item: { owner: 'otra-cuenta' } })
    await expect(publish({ sub: '123', username: 'vendedora' })).rejects.toThrow('No puedes publicar')
    expect(sendDb).toHaveBeenCalledTimes(1)
    expect(sendS3).not.toHaveBeenCalled()
  })

  it('no guarda datos cuando falla la subida de la foto', async () => {
    sendDb.mockResolvedValue({})
    sendS3.mockRejectedValueOnce(new Error('S3 no disponible'))
    await expect(publish({ sub: '123', username: 'vendedora' })).rejects.toThrow('S3 no disponible')
    expect(sendDb.mock.calls.map(([command]) => command.constructor.name)).toEqual(['GetCommand', 'GetCommand'])
  })

  it('guarda la foto del negocio aunque no se publique un producto', async () => {
    sendDb.mockResolvedValue({})
    await publish({ sub: '123', username: 'cuenta' }, { ...args, productId: undefined, businessPhoto: args.photo })
    const upload = sendS3.mock.calls[0][0].input
    expect(upload.Key).toMatch(/^business-photos\/published\/.+-cover-.+\.jpg$/)
    expect(sendDb.mock.calls[1][0].input.TransactItems[0].Put.Item.photoKeys).toEqual([upload.Key])
  })

  it('rechaza una foto de negocio inválida antes de escribir', async () => {
    await expect(publish({ sub: '123', username: 'cuenta' }, { ...args, businessPhoto: 'aG9sYQ==' }))
      .rejects.toThrow('JPG válida del negocio')
    expect(sendS3).not.toHaveBeenCalled()
    expect(sendDb).not.toHaveBeenCalled()
  })
})
