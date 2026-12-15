import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { handler } from './handler'

const { detect, converse } = vi.hoisted(() => ({ detect: vi.fn(), converse: vi.fn() }))
vi.mock('@aws-sdk/client-rekognition', () => ({
  RekognitionClient: class { send = detect },
  DetectLabelsCommand: class { constructor(public input: unknown) {} },
}))
vi.mock('@aws-sdk/client-bedrock-runtime', () => ({
  BedrockRuntimeClient: class { send = converse },
  ConverseCommand: class { constructor(public input: unknown) {} },
}))

const image = Buffer.from([0xff, 0xd8, 0xff, 0xff, 0xd9]).toString('base64')
const invoke = (identity: unknown, args: { image: string; hint?: string } = { image }) =>
  handler({ identity, arguments: args } as Parameters<typeof handler>[0], {} as Parameters<typeof handler>[1], () => {})
const user = { sub: 'seller-test' }

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('PRODUCT_SUGGESTIONS_ENABLED', 'true')
  vi.stubEnv('NOVA_MODEL_ID', 'test-model')
})
afterEach(() => vi.unstubAllEnvs())

describe('describeProduct', () => {
  it('no llama a AWS si no hay sesión o si el interruptor está apagado', async () => {
    expect(await invoke(null)).toEqual({ status: 'UNAVAILABLE' })
    vi.stubEnv('PRODUCT_SUGGESTIONS_ENABLED', 'false')
    expect(await invoke(user)).toEqual({ status: 'UNAVAILABLE' })
    expect(detect).not.toHaveBeenCalled()
    expect(converse).not.toHaveBeenCalled()
  })

  it('respeta la abstención de Nova para una foto de apuntes aunque haya etiquetas con alta confianza', async () => {
    detect.mockResolvedValue({ Labels: [{ Name: 'Paper', Confidence: 98 }, { Name: 'Cookie', Confidence: 84.9 }] })
    converse.mockResolvedValue({ stopReason: 'end_turn', output: { message: { content: [{ text: '{"status":"NEEDS_HINT"}' }] } } })
    expect(await invoke(user)).toEqual({ status: 'NEEDS_HINT' })
    expect(detect).toHaveBeenCalledWith(expect.objectContaining({ input: expect.objectContaining({ MaxLabels: 10, MinConfidence: 85 }) }), expect.anything())
    expect(converse.mock.calls[0][0].input.messages[0].content[1]).toEqual({ text: JSON.stringify({ name: '', hint: '', labels: ['Paper'] }) })
  })

  it('entrega el JPEG y las etiquetas filtradas a Nova para devolver un título concreto', async () => {
    detect.mockResolvedValue({ Labels: [{ Name: 'Plate', Confidence: 99 }, { Name: 'Cake', Confidence: 94 }, { Name: 'Strawberry', Confidence: 85 }] })
    const draft = { status: 'READY', name: 'Pastel con topping de fresa', description: 'Pastel de dos capas decorado con fresas.' }
    converse.mockResolvedValue({ stopReason: 'end_turn', output: { message: { content: [{ text: JSON.stringify(draft) }] } } })
    expect(await invoke(user)).toEqual(draft)
    const content = converse.mock.calls[0][0].input.messages[0].content
    expect(content).toEqual([
      { image: { format: 'jpeg', source: { bytes: Buffer.from(image, 'base64') } } },
      { text: JSON.stringify({ name: '', hint: '', labels: ['Cake', 'Strawberry'] }) },
    ])
  })
})
