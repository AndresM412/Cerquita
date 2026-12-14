import { uploadData } from 'aws-amplify/storage'

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
export const MAX_PHOTO_SIDE = 1200

/** Validar antes de decodificar evita procesar archivos vacíos o no admitidos. */
export function validatePhoto(file: Pick<File, 'type' | 'size'>): void {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Selecciona una foto JPG, PNG o WebP.')
  }
  if (file.size <= 0 || file.size > MAX_PHOTO_BYTES) {
    throw new Error('La foto debe pesar más de 0 y un máximo de 5 MB.')
  }
}

/** Conserva la proporción, sin ampliar imágenes pequeñas. */
export function fitPhotoSize(width: number, height: number) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('La foto no tiene dimensiones válidas.')
  }
  const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/** Genera una copia JPEG ligera. El archivo original permanece en la computadora. */
export async function compressPhoto(file: File): Promise<Blob> {
  validatePhoto(file)
  const image = await createImageBitmap(file)
  try {
    const size = fitPhotoSize(image.width, image.height)
    const canvas = document.createElement('canvas')
    canvas.width = size.width
    canvas.height = size.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('El navegador no pudo preparar la foto.')
    context.fillStyle = 'white'
    context.fillRect(0, 0, size.width, size.height)
    context.drawImage(image, 0, 0, size.width, size.height)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => blob
          ? resolve(blob)
          : reject(new Error('No pudimos comprimir la foto.')),
        'image/jpeg',
        0.82,
      )
    })
  } finally {
    image.close()
  }
}

/** uploadId permite reutilizar la misma ruta si hay que reintentar una subida. */
export async function uploadBusinessPhoto(file: File, uploadId: string): Promise<string> {
  if (!/^[a-zA-Z0-9-]+$/.test(uploadId)) {
    throw new Error('El identificador de la foto no es válido.')
  }
  const data = await compressPhoto(file)
  const uploaded = await uploadData({
    path: ({ identityId }) => {
      if (!identityId) throw new Error('Inicia sesión antes de subir una foto.')
      return `business-photos/${identityId}/${uploadId}.jpg`
    },
    data,
    options: { contentType: 'image/jpeg' },
  }).result
  return uploaded.path
}
