import { generateClient, type SelectionSet } from 'aws-amplify/data'
import { getUrl } from 'aws-amplify/storage'
import type { Schema } from '../../amplify/data/resource'

/*
 * Amplify.configure se llama en src/main.tsx. Los clientes se crean la primera vez
 * que se usan (no al importar este archivo) para que ya esté configurado.
 */
type DataClient = ReturnType<typeof generateClient<Schema>>
let publicClient: DataClient | undefined
let ownerClient: DataClient | undefined

/**
 * Cliente para todo lo público (mapa, búsqueda, perfil). Funciona con y sin sesión.
 * Para escribir (onboarding, panel) usa getSellerClient(): las reglas de dueño van por userPool.
 */
export function getClient(): DataClient {
  publicClient ??= generateClient<Schema>({ authMode: 'identityPool' })
  return publicClient
}

export function getSellerClient(): DataClient {
  ownerClient ??= generateClient<Schema>({ authMode: 'userPool' })
  return ownerClient
}

/*
 * Campos que lee el público. `owner` queda fuera: solo la persona dueña puede leerlo
 * y, si se pide sin sesión, AppSync rechaza toda la consulta.
 */
const PUBLIC_BUSINESS_FIELDS = [
  'id', 'name', 'slug', 'category', 'tags', 'description',
  'whatsapp', 'phone', 'instagram', 'website', 'catalogUrl',
  'hours', 'paymentMethods', 'delivery', 'photoKeys',
  'publicLat', 'publicLng', 'zoneLabel', 'verificationStatus', 'showExactLocation',
] as const
const PUBLIC_PRODUCT_FIELDS = ['id', 'businessId', 'name', 'description', 'price', 'photoKey', 'available'] as const

export type NearbyBusiness = Schema['NearbyBusiness']['type']
export type Business = SelectionSet<Schema['Business']['type'], typeof PUBLIC_BUSINESS_FIELDS>
export type Product = SelectionSet<Schema['Product']['type'], typeof PUBLIC_PRODUCT_FIELDS>

export type SearchNearbyParams = {
  lat: number
  lng: number
  radiusKm?: number
  text?: string
  category?: string
}

/** Negocios cercanos ordenados por distancia (máx. 50). Lanza error si la API falla. */
export async function searchNearby(params: SearchNearbyParams): Promise<NearbyBusiness[]> {
  const { data, errors } = await getClient().queries.searchNearby({
    ...params,
    text: params.text?.trim() || undefined,
    category: params.category || undefined,
  })
  if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '))
  return (data ?? []).filter((item): item is NearbyBusiness => item != null)
}

/** Un negocio por su slug, para /negocio/:slug. */
export async function getBusinessBySlug(slug: string): Promise<Business | null> {
  const { data, errors } = await getClient().models.Business.listBusinessBySlug(
    { slug },
    { selectionSet: PUBLIC_BUSINESS_FIELDS },
  )
  if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '))
  return data[0] ?? null
}

/** Mismo identificador estable que usa publishShowcase al guardar el negocio. */
export async function getSellerBusinessId(userId: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(userId))
  const hex = Array.from(new Uint8Array(digest).slice(0, 16), (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `seller-${hex}`
}

export async function getOwnBusiness(user: { userId: string; username: string }): Promise<Business | null> {
  const { data, errors } = await getSellerClient().models.Business.get(
    { id: await getSellerBusinessId(user.userId) },
    { selectionSet: [...PUBLIC_BUSINESS_FIELDS, 'owner'] as const },
  )
  if (errors?.length) throw new Error(errors[0].message)
  if (!data) return null
  const { owner, ...business } = data
  if (owner !== `${user.userId}::${user.username}` && owner !== user.userId && owner !== user.username) {
    throw new Error('No se pudo confirmar quién es dueño del negocio.')
  }
  return business
}

/** Muestrario de un negocio. */
export async function listShowcase(businessId: string): Promise<Product[]> {
  const { data, errors } = await getClient().models.Product.listProductByBusinessId(
    { businessId },
    { selectionSet: PUBLIC_PRODUCT_FIELDS },
  )
  if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '))
  return data
}

type PublishShowcaseInput = Parameters<DataClient['mutations']['publishShowcase']>[0]

export async function publishShowcase(input: PublishShowcaseInput): Promise<string> {
  const { data, errors } = await getSellerClient().mutations.publishShowcase(input)
  if (errors?.length || !data) throw new Error(errors?.[0]?.message ?? 'No se pudo publicar.')
  return data
}

/** URL firmada para mostrar una foto de S3 (business-photos/...). */
export async function photoUrl(path: string): Promise<string> {
  const { url } = await getUrl({ path })
  return url.toString()
}
