import { describe, expect, it } from 'vitest'
import { SUGGESTION_IMAGE_LIMIT } from '../../../src/lib/product-suggestion-limits'
import { decodeSuggestionPhoto, parseProductSuggestion, selectProductLabels } from './suggestion'

describe('selectProductLabels', () => {
  it('acepta 85 exacto, ignora confianzas inválidas y quita etiquetas genéricas o duplicadas', () => {
    expect(selectProductLabels([
      { Name: 'Cake', Confidence: 85 }, { Name: 'cake', Confidence: 90 },
      { Name: 'Cookie', Confidence: 84.9 }, { Name: 'Plate', Confidence: 99 },
      { Name: 'Pastry', Confidence: 85 }, { Name: 'Muffin', Confidence: NaN },
      { Name: 'Cupcake' },
    ])).toEqual([{ name: 'cake', confidence: 90 }, { name: 'Pastry', confidence: 85 }])
  })

  it('solo conserva las diez etiquetas de mayor confianza', () => {
    const labels = Array.from({ length: 12 }, (_, i) => ({ Name: `Producto ${i}`, Confidence: 85 + i }))
    expect(selectProductLabels(labels).map(label => label.name)).toEqual(labels.slice(2).reverse().map(label => label.Name))
  })
})

describe('decodeSuggestionPhoto', () => {
  it('verifica el envoltorio JPEG y rechaza un formato distinto, base64 inválido y exceso de tamaño', () => {
    const jpegEnvelope = Buffer.from([0xff, 0xd8, 0xff, 0xff, 0xd9])
    expect(decodeSuggestionPhoto(jpegEnvelope.toString('base64'))).toEqual(jpegEnvelope)
    expect(decodeSuggestionPhoto('data:image/jpeg;base64,////')).toBeNull()
    expect(decodeSuggestionPhoto(Buffer.from('PNG').toString('base64'))).toBeNull()
    expect(decodeSuggestionPhoto(Buffer.alloc(SUGGESTION_IMAGE_LIMIT + 1).toString('base64'))).toBeNull()
  })
})

describe('parseProductSuggestion', () => {
  it('acepta el texto en los límites del formulario y rechaza respuestas malformadas', () => {
    const valid = { status: 'READY', name: 'a'.repeat(50), description: 'b'.repeat(160) }
    expect(parseProductSuggestion(JSON.stringify(valid))).toEqual(valid)
    expect(parseProductSuggestion('```json\n' + JSON.stringify(valid) + '\n```')).toEqual(valid)
    expect(parseProductSuggestion(JSON.stringify({ ...valid, name: 'a'.repeat(51) }))).toBeNull()
    expect(parseProductSuggestion(JSON.stringify({ ...valid, description: 'b'.repeat(161) }))).toBeNull()
    expect(parseProductSuggestion('{"name":"Pastel"}')).toBeNull()
    expect(parseProductSuggestion('Respuesta sin JSON')).toBeNull()
  })

  it('pide una pista ante una abstención o los títulos genéricos detectados en la prueba', () => {
    expect(parseProductSuggestion('{"status":"NEEDS_HINT"}')).toEqual({ status: 'NEEDS_HINT' })
    for (const name of ['Producto Local Artesanal', 'Plato Tradicional Mexicano']) {
      expect(parseProductSuggestion(JSON.stringify({ status: 'READY', name, description: 'Texto genérico.' })))
        .toEqual({ status: 'NEEDS_HINT' })
    }
  })
})
