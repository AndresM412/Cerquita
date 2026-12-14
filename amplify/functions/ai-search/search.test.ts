import { describe, expect, it, vi } from 'vitest'
import { interpretSearch } from './search'

const input = { text: 'Algo dulce para un cumpleaños', categories: ['Comida', 'Postres'] }

describe('Lambda de búsqueda con Nova 2 Lite', () => {
  it('devuelve una intención validada sin consultar tablas ni enviar coordenadas', async () => {
    const invoke = vi.fn().mockResolvedValue('{"category":"Postres","keywords":["pastel"],"openNow":false,"delivery":true}')
    await expect(interpretSearch(input, invoke)).resolves.toEqual({
      usedAI: true, category: 'Postres', keywords: ['pastel'], openNow: false, delivery: true,
    })
    expect(invoke).toHaveBeenCalledWith(expect.stringContaining('["Comida","Postres"]'), input.text)
    expect(invoke).toHaveBeenCalledTimes(1)
  })

  it('no invoca el modelo con entradas vacías, demasiado largas o categorías sin validar', async () => {
    const invoke = vi.fn()
    for (const invalid of [
      { ...input, text: '' }, { ...input, text: 'x'.repeat(351) },
      { ...input, categories: [] }, { ...input, categories: Array(21).fill('Postres') },
    ]) {
      expect((await interpretSearch(invalid, invoke)).usedAI).toBe(false)
    }
    expect(invoke).not.toHaveBeenCalled()
  })

  it('permite la búsqueda normal cuando Bedrock falla o inventa una categoría', async () => {
    const denied = vi.fn().mockRejectedValue(new Error('AccessDeniedException'))
    const malformed = vi.fn().mockResolvedValue('No es JSON')
    const invented = vi.fn().mockResolvedValue('{"category":"Inventada","keywords":["pastel"]}')
    for (const invoke of [denied, malformed, invented]) {
      await expect(interpretSearch(input, invoke)).resolves.toEqual({
        usedAI: false, category: null, keywords: [], openNow: false, delivery: false,
      })
    }
  })
})
