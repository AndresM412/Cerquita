import { MAX_PRODUCT_PHOTO_BYTES } from './showcase'

export const MAX_PHOTO_INPUT_BYTES = 5 * 1024 * 1024
export const PRODUCT_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export async function prepareProductPhoto(file: File): Promise<string> {
  if (!PRODUCT_PHOTO_TYPES.includes(file.type) || !file.size || file.size > MAX_PHOTO_INPUT_BYTES) {
    throw new Error('Elige una foto JPG, PNG o WEBP de hasta 5 MB.')
  }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('No pudimos abrir esa foto. Prueba con otra imagen.')
  }
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error('No pudimos preparar la foto en este navegador.')
    for (const maxSide of [1200, 900, 600]) {
      const ratio = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
      context.fillStyle = 'white'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const url = canvas.toDataURL('image/jpeg', 0.78)
      const prefix = 'data:image/jpeg;base64,'
      if (url.startsWith(prefix)) {
        const encoded = url.slice(prefix.length)
        const padding = encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0
        if (encoded.length * 3 / 4 - padding <= MAX_PRODUCT_PHOTO_BYTES) return encoded
      }
    }
    throw new Error('No pudimos reducir esa foto. Prueba con otra imagen.')
  } finally {
    bitmap.close()
  }
}
