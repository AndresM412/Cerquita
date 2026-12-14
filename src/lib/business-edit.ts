import { deleteUser, getCurrentUser } from 'aws-amplify/auth'
import { remove } from 'aws-amplify/storage'
import { getOwnBusiness, getSellerClient } from './amplify-client'
import { toPublicLocation } from './geo'
import { uploadBusinessPhoto, validatePhoto } from './photos'
import {
  contactPhone, DELIVERY_DAYS, deliveryModes, LIMITS, optionalText, optionalUrl, prepareDeliveryPoints, requiredText,
  type DeliveryPointDraft,
} from './registration'
import { scheduleFromHours, scheduleToHours, type WeekSchedule } from './schedule'

/** Zona elegida con "Buscar mi zona": coordenadas exactas (privadas) y colonia (pública). */
export type EditLocation = { lat: number; lng: number; zoneLabel: string }

/** Todo lo que la persona dueña puede cambiar de su negocio. Solo la URL (slug) es fija. */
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
  schedule: WeekSchedule
  photo?: File
  postalCode: string
  /** Dirección o referencia privada: solo se guarda en PrivateLocation */
  address: string
  location: EditLocation | null
  /** true si cambió el código postal o la dirección: hay que volver a buscar la zona */
  locationChanged: boolean
  points: DeliveryPointDraft[]
}

type StoredPoint = { name?: string | null; type?: string | null; days?: (string | null)[] | null; startTime?: string | null; details?: string | null }

export type StoredBusiness = {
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
  photoKeys?: (string | null)[] | null
  postalCode?: string | null
  zoneLabel?: string | null
  deliveryPoints?: (StoredPoint | null)[] | null
}

export type StoredPrivateLocation = { lat?: number | null; lng?: number | null; addressText?: string | null }

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const PAYMENTS = ['efectivo', 'transferencia', 'tarjeta']

const texts = (values?: (string | null)[] | null) => (values ?? []).filter((value): value is string => !!value)

function pointFromStored(point: StoredPoint): DeliveryPointDraft | null {
  if (!point.name) return null
  return {
    name: point.name,
    type: point.type === 'Recolección' ? 'Recolección' : 'Punto público',
    days: DELIVERY_DAYS.filter((day) => texts(point.days).includes(day)),
    startTime: point.startTime && TIME.test(point.startTime) ? point.startTime : '16:00',
    details: point.details ?? '',
  }
}

/** Llena el formulario con lo que ya está guardado. */
export function draftFromBusiness(business: StoredBusiness, privateLocation?: StoredPrivateLocation | null): BusinessEditDraft {
  const exact = privateLocation?.lat != null && privateLocation.lng != null
    ? { lat: privateLocation.lat, lng: privateLocation.lng, zoneLabel: business.zoneLabel ?? '' }
    : null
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
    schedule: scheduleFromHours(business.hours),
    postalCode: business.postalCode ?? '',
    address: privateLocation?.addressText ?? '',
    location: exact,
    locationChanged: false,
    points: (business.deliveryPoints ?? []).map((point) => point && pointFromStored(point)).filter((point): point is DeliveryPointDraft => !!point),
  }
}

/**
 * Valida con las mismas reglas del registro. Los campos vacíos se mandan como null para
 * borrarlos de verdad (undefined los dejaría como estaban). La ubicación solo se toca si cambió.
 */
export function prepareBusinessEdit(draft: BusinessEditDraft) {
  const name = requiredText(draft.name, 'el nombre del negocio', LIMITS.businessName)
  const category = requiredText(draft.category, 'la categoría', 80)
  const weekHours = scheduleToHours(draft.schedule)
  const hours: string | null = weekHours ? JSON.stringify(weekHours) : null
  const paymentMethods = [...new Set(draft.paymentMethods)]
  if (paymentMethods.some((method) => !PAYMENTS.includes(method))) throw new Error('Selecciona una forma de pago válida.')
  if (draft.photo) validatePhoto(draft.photo)
  const deliveryPoints = prepareDeliveryPoints(draft.points)

  let location: {
    public: { publicLat: number; publicLng: number; zoneLabel: string; postalCode: string; showExactLocation: boolean }
    private: { lat: number; lng: number; addressText?: string }
  } | null = null
  if (draft.locationChanged) {
    if (!/^\d{5}$/.test(draft.postalCode.trim())) throw new Error('Escribe un código postal de 5 dígitos.')
    if (!draft.location) throw new Error('Pulsa «Buscar mi zona» para confirmar tu nueva ubicación.')
    const approximate = toPublicLocation(draft.location)
    location = {
      // Privacidad: al público solo va el centro de la celda; el pin exacto se apaga hasta volver a verificar
      public: {
        publicLat: approximate.lat, publicLng: approximate.lng,
        zoneLabel: requiredText(draft.location.zoneLabel, 'la zona del negocio', 160),
        postalCode: draft.postalCode.trim(), showExactLocation: false,
      },
      private: { lat: draft.location.lat, lng: draft.location.lng, addressText: optionalText(draft.address, 500) },
    }
  }
  return {
    business: {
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
      delivery: deliveryModes(deliveryPoints, draft.homeDelivery),
      deliveryPoints,
      ...location?.public,
    },
    privateLocation: location?.private ?? null,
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

const EDIT_FIELDS = [
  'id', 'name', 'slug', 'category', 'tags', 'description', 'whatsapp', 'phone', 'instagram', 'website', 'catalogUrl',
  'hours', 'paymentMethods', 'delivery', 'photoKeys', 'postalCode', 'zoneLabel', 'deliveryPoints.*',
] as const

async function privateLocations(businessId: string) {
  const client = getSellerClient()
  const found: { id: string; lat?: number | null; lng?: number | null; addressText?: string | null }[] = []
  let nextToken: string | null | undefined
  // El filtro se aplica página por página: hay que recorrerlas todas aunque alguna venga vacía
  do {
    const page = await client.models.PrivateLocation.list({
      filter: { businessId: { eq: businessId } }, nextToken, selectionSet: ['id', 'lat', 'lng', 'addressText'],
    })
    found.push(...confirmed(page, 'No pudimos consultar tu ubicación privada'))
    nextToken = page.nextToken
  } while (nextToken)
  return found
}

/** Datos para la vista de edición: el negocio completo y su ubicación privada (solo la lee la persona dueña). */
export async function loadBusinessForEdit(slug: string) {
  const id = await ownedBusinessId(slug, 'editar')
  const business = confirmed(await getSellerClient().models.Business.get({ id }, { selectionSet: EDIT_FIELDS }),
    'No pudimos leer tu negocio')
  const [location] = await privateLocations(id)
  return { business, privateLocation: location ?? null }
}

export async function saveBusinessEdit(slug: string, draft: BusinessEditDraft) {
  const id = await ownedBusinessId(slug, 'editar')
  const client = getSellerClient()
  const current = confirmed(await client.models.Business.get({ id }, { selectionSet: ['id', 'photoKeys'] }),
    'No pudimos leer tu negocio')
  const { business: values, privateLocation } = prepareBusinessEdit(draft)
  // Primero la ubicación privada: así la zona pública nunca apunta a una dirección que no se guardó
  if (privateLocation) {
    const [existing] = await privateLocations(id)
    if (existing) {
      confirmed(await client.models.PrivateLocation.update({ id: existing.id, ...privateLocation, addressText: privateLocation.addressText ?? null },
        { selectionSet: ['id'] }), 'No pudimos guardar tu ubicación privada')
    } else {
      confirmed(await client.models.PrivateLocation.create({ businessId: id, ...privateLocation }, { selectionSet: ['id'] }),
        'No pudimos guardar tu ubicación privada')
    }
  }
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
