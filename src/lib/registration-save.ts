import { getCurrentUser } from 'aws-amplify/auth'
import { getSellerClient } from './amplify-client'
import { uploadBusinessPhoto } from './photos'
import { prepareRegistration, type RegistrationDraft } from './registration'

export type RegistrationResult = {
  businessId: string
  name: string
  slug: string
  productCount: number
}
export type RegistrationProgress = {
  token: string
  ownerId?: string
  privacyAcceptedAt?: string
  businessId?: string
  locationId?: string
  productIds: Record<string, string>
  uploadedPhotos: Record<string, { file: File; path: string }>
  result?: RegistrationResult
}

/** Mantener este objeto mientras se completa o reintenta el mismo registro. */
export function createRegistrationProgress(token: string = crypto.randomUUID()): RegistrationProgress {
  return { token, productIds: {}, uploadedPhotos: {} }
}

function confirmed<T>(response: {
  data?: T | null
  errors?: readonly { message: string }[]
}, action: string): NonNullable<T> {
  if (response.errors?.length || response.data == null) {
    const unauthorized = response.errors?.some(error => /unauthorized|not authorized/i.test(error.message))
    throw new Error(
      action + (unauthorized ? ': la cuenta no tiene autorización.' : ': no recibimos confirmación. Puedes reintentar en esta página.'),
    )
  }
  return response.data as NonNullable<T>
}

function ownsRecord(owner: string | null | undefined, userId: string, username: string) {
  return owner === userId || owner === username || owner === userId + '::' + username
}

/**
 * Conserva las rutas y los ids confirmados para reintentar. Las operaciones de
 * AppSync y S3 no son una transacción única; no anuncia éxito si falla alguna.
 */
export async function saveRegistration(
  input: RegistrationDraft,
  progress: RegistrationProgress,
): Promise<RegistrationResult> {
  progress.privacyAcceptedAt ??= new Date().toISOString()
  const prepared = prepareRegistration(input, progress.token, progress.privacyAcceptedAt)
  const user = await getCurrentUser()
  if (progress.ownerId && progress.ownerId !== user.userId) {
    throw new Error('La cuenta cambió. Inicia un registro nuevo con la sesión actual.')
  }
  progress.ownerId = user.userId
  if (progress.result) return progress.result
  const client = getSellerClient()

  async function upload(file: File | undefined, slot: string) {
    if (!file) return undefined
    const previous = progress.uploadedPhotos[slot]
    if (previous?.file === file) return previous.path
    const path = await uploadBusinessPhoto(file, progress.token + '-' + slot)
    progress.uploadedPhotos[slot] = { file, path }
    return path
  }

  // Si una subida falla, todavía no hemos creado ningún registro nuevo.
  const businessPhoto = await upload(input.businessPhoto, 'business')
  const productPhotos: Record<string, string | undefined> = {}
  for (const product of input.products) {
    productPhotos[product.draftId] = await upload(product.photo, 'product-' + product.draftId)
  }

  if (!progress.businessId) {
    // Recuperar un negocio creado si se perdió la respuesta del primer intento.
    const existing = confirmed(await client.models.Business.listBusinessBySlug(
      { slug: prepared.business.slug },
      { selectionSet: ['id', 'owner'] },
    ), 'No pudimos comprobar el registro anterior')
    if (existing.length > 1) throw new Error('Hay más de un negocio con esta URL. Revisa el registro antes de reintentar.')
    if (existing[0]) {
      if (!ownsRecord(existing[0].owner, user.userId, user.username)) {
        throw new Error('No tienes permiso para continuar ese registro.')
      }
      progress.businessId = existing[0].id
    } else {
      // Sin id explícito: lo asigna Amplify. Aún no publicamos coordenadas.
      const created = confirmed(await client.models.Business.create({
        name: prepared.business.name,
        slug: prepared.business.slug,
        category: prepared.business.category,
        whatsapp: prepared.business.whatsapp,
      }, { selectionSet: ['id'] }), 'No pudimos guardar el negocio')
      progress.businessId = created.id
    }
  }
  const businessId = progress.businessId
  if (!businessId) throw new Error('No recibimos el identificador del negocio.')

  if (!progress.locationId) {
    const locations = confirmed(await client.models.PrivateLocation.list({
      filter: { businessId: { eq: businessId } },
      selectionSet: ['id'],
    }), 'No pudimos comprobar la ubicación privada')
    progress.locationId = locations[0]?.id
  }
  const privateValues = { businessId, ...prepared.privateLocation }
  if (progress.locationId) {
    confirmed(await client.models.PrivateLocation.update({
      id: progress.locationId,
      ...privateValues,
    }, { selectionSet: ['id'] }), 'No pudimos guardar la ubicación privada')
  } else {
    const location = confirmed(await client.models.PrivateLocation.create(privateValues, {
      selectionSet: ['id'],
    }), 'No pudimos guardar la ubicación privada')
    progress.locationId = location.id
  }

  const storedProducts = confirmed(await client.models.Product.listProductByBusinessId(
    { businessId },
    { selectionSet: ['id', 'name', 'owner'] },
  ), 'No pudimos comprobar el muestrario')
  if (storedProducts.some(product => !ownsRecord(product.owner, user.userId, user.username))) {
    throw new Error('El muestrario contiene un registro que no pertenece a esta cuenta.')
  }
  const usedIds = new Set<string>()
  const pendingIds = new Set(Object.values(progress.productIds))
  for (const product of prepared.products) {
    const { draftId, ...values } = product
    let productId: string | undefined = progress.productIds[draftId]
    if (!productId) {
      const recovered = storedProducts.find(item =>
        item.name === product.name && !usedIds.has(item.id) && !pendingIds.has(item.id),
      )
      productId = recovered?.id
    }
    const productValues = {
      ...values,
      businessId,
      photoKey: productPhotos[draftId] ?? null,
      description: values.description ?? null,
      price: values.price ?? null,
    }
    const result = productId
      ? await client.models.Product.update({ id: productId, ...productValues }, { selectionSet: ['id'] })
      : await client.models.Product.create(productValues, { selectionSet: ['id'] })
    const saved = confirmed(result, 'No pudimos guardar el producto ' + product.name)
    progress.productIds[draftId] = saved.id
    usedIds.add(saved.id)
  }
  // Solo este negocio nuevo: quitar productos retirados del borrador tras un fallo.
  for (const product of storedProducts) {
    if (!usedIds.has(product.id)) {
      confirmed(await client.models.Product.delete({ id: product.id }, {
        selectionSet: ['id'],
      }), 'No pudimos actualizar el muestrario')
    }
  }

  // Las coordenadas públicas aproximadas se guardan al completar todos los pasos.
  const business = confirmed(await client.models.Business.update({
    id: businessId,
    ...prepared.business,
    photoKeys: businessPhoto ? [businessPhoto] : [],
  }, { selectionSet: ['id', 'name', 'slug'] }), 'No pudimos finalizar el negocio')

  progress.result = {
    businessId: business.id,
    name: business.name,
    slug: business.slug,
    productCount: prepared.products.length,
  }
  return progress.result
}
