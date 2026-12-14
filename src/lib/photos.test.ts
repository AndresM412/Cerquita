import { describe, expect, it } from 'vitest'
import { fitPhotoSize, MAX_PHOTO_BYTES, validatePhoto } from './photos'

describe('preparación de fotos', () => {
  it('reduce a 1200 px conservando la proporción y sin ampliar fotos pequeñas', () => {
    expect(fitPhotoSize(6000, 3000)).toEqual({ width: 1200, height: 600 })
    expect(fitPhotoSize(600, 400)).toEqual({ width: 600, height: 400 })
    expect(fitPhotoSize(3000, 6000)).toEqual({ width: 600, height: 1200 })
  })

  it('rechaza dimensiones inválidas', () => {
    expect(() => fitPhotoSize(0, 100)).toThrow()
    expect(() => fitPhotoSize(100, Number.NaN)).toThrow()
  })

  it('acepta imágenes admitidas y rechaza documentos, archivos vacíos y fotos grandes', () => {
    expect(() => validatePhoto({ type: 'image/jpeg', size: 1000 })).not.toThrow()
    expect(() => validatePhoto({ type: 'image/webp', size: MAX_PHOTO_BYTES })).not.toThrow()
    expect(() => validatePhoto({ type: 'application/pdf', size: 1000 })).toThrow()
    expect(() => validatePhoto({ type: 'image/png', size: 0 })).toThrow()
    expect(() => validatePhoto({ type: 'image/png', size: MAX_PHOTO_BYTES + 1 })).toThrow()
  })
})
