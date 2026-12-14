import { deleteUser, getCurrentUser } from 'aws-amplify/auth'
import { remove } from 'aws-amplify/storage'
import { getOwnBusiness, getSellerClient } from './amplify-client'
import { uploadBusinessPhoto, validatePhoto } from './photos'
import {
  contactPhone, DELIVERY_DAYS, LIMITS, optionalText, optionalUrl, requiredText, type DeliveryDay,
} from './registration'

/** Lo que la persona dueña puede cambiar desde su perfil. La URL (slug) y la ubicación no cambian. */
export type BusinessEditDraft = {
  name: string
  category: string
  description: string
  tags: string
  whatsapp: string
  phone: string
  instagram: string
  website: string
  catalogUrl: string
  paymentMethods: string[]
  homeDelivery: boolean
  days: DeliveryDay[]
  opens: string
  closes: string
  photo?: File
}

type StoredBusiness = {
  name: string
  category: string
  description?: string | null
  tags?: (string | null)[] | null
  whatsapp: string
  phone?: string | null
  instagram?: string | null
  website?: string | null
  catalogUrl?: string | null
  hours?: unknown
  paymentMethods?: (string | null)[] | null
  delivery?: (string | null)[] | null
}

const DAY_KEYS: Record<DeliveryDay, string> = {
  Lun: 'lun', Mar: 'mar', Mié: 'mie', Jue: 'jue', Vie: 'vie', Sáb: 'sab', Dom: 'dom',
}
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const PAYMENTS = ['efectivo', 'transferencia', 'tarjeta']

function parseHours(value: unknown): Record<string, string[][]> {
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value
    return parsed && typeof parsed === 'object' ? parsed as Record<string, string[][]> : {}
  } catch {
    return {}
  }
}

const texts = (values?: (string | null)[] | null) => (values ?? []).filter((value): value is string => !!value)

/** Llena el formulario con lo que ya está guardado. El registro usa un solo horario para todos los días. */
export function draftFromBusiness(business: StoredBusiness): BusinessEditDraft {
  const hours = parseHours(business.hours)
  const days = DELIVERY_DAYS.filter((day) => Array.isArray(hours[DAY_KEYS[day]]) && hours[DAY_KEYS[day]].length > 0)
  const first = days.length ? hours[DAY_KEYS[days[0]]][0] : undefined
  return {
    name: business.name,
    category: business.category,
    description: business.description ?? '',
    tags: texts(business.tags).join(', '),
    whatsapp: business.whatsapp,
    phone: business.phone ?? '',
    instagram: business.instagram ?? '',
    website: business.website ?? '',
    catalogUrl: business.catalogUrl ?? '',
    paymentMethods: texts(business.paymentMethods),
    homeDelivery: texts(business.delivery).includes('domicilio'),
    days,
    opens: first?.[0] && TIME.test(first[0]) ? first[0] : '09:00',
    closes: first?.[1] && TIME.test(first[1]) ? first[1] : '18:00',
  }
}

/**
 * Valida con las mismas reglas del registro. Los campos vacíos se mandan como null para
 * borrarlos de verdad (undefined los dejaría como estaban).
 */
export function prepareBusinessEdit(draft: BusinessEditDraft, currentDelivery: (string | null)[] | null | undefined) {
  const name = requiredText(draft.name, 'el nombre del negocio', LIMITS.businessName)
  const category = requiredText(draft.category, 'la categoría', 80)
  if (draft.days.some((day) => !DELIVERY_DAYS.includes(day))) throw new Error('El horario contiene un día inválido.')
  let hours: string | null = null
  if (draft.days.length) {
    if (!TIME.test(draft.opens) || !TIME.test(draft.closes)) throw new Error('Selecciona horas válidas de atención.')
    if (draft.closes <= draft.opens) throw new Error('La hora de cierre debe ser posterior a la apertura.')
    hours = JSON.stringify(Object.fromEntries(
      DELIVERY_DAYS.filter((day) => draft.days.includes(day)).map((day) => [DAY_KEYS[day], [[draft.opens, draft.closes]]]),
    ))
  }
  const paymentMethods = [...new Set(draft.paymentMethods)]
  if (paymentMethods.some((method) => !PAYMENTS.includes(method))) throw new Error('Selecciona una forma de pago válida.')
  if (draft.photo) validatePhoto(draft.photo)
  // Los puntos de entrega no se editan aquí: se conservan sus tipos y solo cambia "domicilio"
  const delivery = [...new Set([
    ...texts(currentDelivery).filter((value) => value !== 'domicilio'),
    ...(draft.homeDelivery ? ['domicilio'] : []),
  ])]
  return {
    name,
    category,
    description: optionalText(draft.description, LIMITS.description) ?? null,
    tags: draft.tags.split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 20),
    whatsapp: contactPhone(draft.whatsapp, true)!,
    phone: contactPhone(draft.phone, false) ?? null,
    instagram: optionalText(draft.instagram, LIMITS.instagram) ?? null,
    website: optionalUrl(draft.website) ?? null,
    catalogUrl: optionalUrl(draft.catalogUrl) ?? null,
    hours,
    paymentMethods,
    delivery,
  }
}

function confirmed<T>(response: { data?: T | null; errors?: readonly { message: string }[] }, action: string): NonNullable<T> {
  if (response.errors?.length || response.data == null) {
    console.error(action, response.errors)
    throw new Error(`${action}. Puedes reintentar.`)
  }
  return response.data as NonNullable<T>
}

async function ownedBusinessId(slug: string, action: string) {
  const { userId, username } = await getCurrentUser()
  const business = await getOwnBusiness({ userId, username }, slug)
  if (!business) throw new Error(`No tienes permiso para ${action} este negocio.`)
  return business.id
}

/** Fotos que ya no se usan: si no se pueden borrar, el negocio sigue funcionando igual. */
async function removePhotos(paths: (string | null | undefined)[]) {
  const results = await Promise.allSettled(texts(paths).map((path) => remove({ path })))
  results.forEach((result) => { if (result.status === 'rejected') console.warn('No pudimos borrar una foto', result.reason) })
}

export async function saveBusinessEdit(slug: string, draft: BusinessEditDraft) {
  const id = await ownedBusinessId(slug, 'editar')
  const client = getSellerClient()
  const current = confirmed(await client.models.Business.get({ id }, { selectionSet: ['id', 'delivery', 'photoKeys'] }),
    'No pudimos leer tu negocio')
  const values = prepareBusinessEdit(draft, current.delivery)
  const photoKeys = draft.photo ? [await uploadBusinessPhoto(draft.photo, crypto.randomUUID())] : undefined
  confirmed(await client.models.Business.update({ id, ...values, ...(photoKeys && { photoKeys }) }, { selectionSet: ['id'] }),
    'No pudimos guardar los cambios del negocio')
  if (photoKeys) await removePhotos(current.photoKeys ?? [])
}

/**
 * Borra productos, ubicación privada y al final el negocio: si algo falla a la mitad, el negocio
 * sigue existiendo y un reintento termina de borrar lo que quedó.
 */
export async function deleteBusiness(slug: string) {
  const id = await ownedBusinessId(slug, 'eliminar')
  const client = getSellerClient()
  const business = confirmed(await client.models.Business.get({ id }, { selectionSet: ['id', 'photoKeys'] }),
    'No pudimos leer tu negocio')

  const products: { id: string; photoKey?: string | null }[] = []
  let nextToken: string | null | undefined
  do {
    const page = await client.models.Product.listProductByBusinessId({ businessId: id }, { nextToken, selectionSet: ['id', 'photoKey'] })
    products.push(...confirmed(page, 'No pudimos consultar tu muestrario'))
    nextToken = page.nextToken
  } while (nextToken)

  // El filtro se aplica página por página: hay que recorrerlas todas aunque alguna venga vacía
  const locations: string[] = []
  nextToken = undefined
  do {
    const page = await client.models.PrivateLocation.list({ filter: { businessId: { eq: id } }, nextToken, selectionSet: ['id'] })
    locations.push(...confirmed(page, 'No pudimos consultar tu ubicación privada').map((location) => location.id))
    nextToken = page.nextToken
  } while (nextToken)

  for (const product of products) {
    confirmed(await client.models.Product.delete({ id: product.id }, { selectionSet: ['id'] }), 'No pudimos quitar un producto')
  }
  for (const location of locations) {
    confirmed(await client.models.PrivateLocation.delete({ id: location }, { selectionSet: ['id'] }), 'No pudimos borrar tu ubicación privada')
  }
  confirmed(await client.models.Business.delete({ id }, { selectionSet: ['id'] }), 'No pudimos eliminar el negocio')
  await removePhotos([...(business.photoKeys ?? []), ...products.map((product) => product.photoKey)])
}

/**
 * Elimina la cuenta: primero sus datos (hace falta la sesión para borrarlos) y al final el
 * usuario de Cognito, que también cierra la sesión. Si falla la segunda parte, la cuenta queda
 * sin negocio y un reintento solo borra el usuario.
 */
export async function deleteAccount(slug: string | null) {
  if (slug) await deleteBusiness(slug)
  try {
    await deleteUser()
  } catch (issue) {
    console.error('No pudimos borrar la cuenta', issue)
    throw new Error('Tu negocio ya se borró, pero no pudimos eliminar la cuenta. Inicia sesión de nuevo e inténtalo otra vez.')
  }
}
