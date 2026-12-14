import { normalizePhone } from '../../../src/lib/contact'
import { MAX_PRODUCT_DESCRIPTION, MAX_PRODUCT_PHOTO_BYTES } from '../../../src/lib/showcase'

type Publication = {
  businessName: string
  category: string
  whatsapp: string
  zoneLabel: string
  businessDescription?: string | null
  businessPhoto?: string | null
  instagram?: string | null
  productId?: string | null
  productName?: string | null
  productDescription?: string | null
  price?: number | null
  photo?: string | null
}

function bounded(value: string | null | undefined, max: number, field: string) {
  const clean = value?.trim() || undefined
  if (clean && clean.length > max) throw new Error(`${field}: usa máximo ${max} caracteres.`)
  return clean
}

function readPhoto(photo: string | null | undefined, label: 'del negocio' | 'del producto') {
  if (!photo || photo.length > Math.ceil(MAX_PRODUCT_PHOTO_BYTES / 3) * 4
    || !/^[A-Za-z0-9+/]+={0,2}$/.test(photo)) {
    throw new Error(`Selecciona una foto JPG válida ${label}.`)
  }
  const bytes = Buffer.from(photo, 'base64')
  if (bytes.length < 5 || bytes.length > MAX_PRODUCT_PHOTO_BYTES || bytes.toString('base64') !== photo
    || bytes.subarray(0, 3).toString('hex') !== 'ffd8ff' || bytes.subarray(-2).toString('hex') !== 'ffd9') {
    throw new Error(`Selecciona una foto JPG válida ${label}.`)
  }
  return bytes
}

export function readPublication(args: Publication) {
  const name = bounded(args.businessName, 100, 'Nombre del negocio')
  const category = bounded(args.category, 80, 'Categoría')
  const zoneLabel = bounded(args.zoneLabel, 100, 'Colonia')
  const whatsapp = normalizePhone(args.whatsapp)
  if (!name || !category || !zoneLabel || !/^[1-9]\d{9,14}$/.test(whatsapp)) {
    throw new Error('Revisa el nombre, la categoría, la colonia y el número de WhatsApp del negocio.')
  }
  const business = {
    name, category, zoneLabel, whatsapp,
    description: bounded(args.businessDescription, 240, 'Descripción del negocio'),
    instagram: bounded(args.instagram, 30, 'Instagram')?.replace(/^@/, ''),
  }
  const businessPhoto = args.businessPhoto == null ? undefined : readPhoto(args.businessPhoto, 'del negocio')
  if (!args.productId) return { business, businessPhoto }

  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(args.productId)) {
    throw new Error('Identificador de producto inválido.')
  }
  const productName = bounded(args.productName, 100, 'Título del producto')
  if (!productName) throw new Error('Escribe el título del producto.')
  const price = args.price ?? undefined
  if (price != null && (!Number.isFinite(price) || price < 0)) throw new Error('Escribe un precio válido.')

  return { business, businessPhoto, product: {
    id: args.productId, name: productName, price,
    description: bounded(args.productDescription, MAX_PRODUCT_DESCRIPTION, 'Descripción del producto'),
    photo: readPhoto(args.photo, 'del producto'),
  } }
}
