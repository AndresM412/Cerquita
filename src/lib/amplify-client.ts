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
  // Públicos por diseño: lugares de entrega que la persona eligió mostrar (no su domicilio)
  'deliveryPoints.*',
] as const
const PUBLIC_PRODUCT_FIELDS = ['id', 'businessId', 'name', 'description', 'presentation', 'price', 'photoKey', 'available'] as const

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

/** Negocio asociado a la sesión, sin depender del formato de su ID o slug. */
export async function getOwnBusiness(user: { userId: string; username: string }, slug?: string) {
  const owners = [...new Set([`${user.userId}::${user.username}`, user.userId, user.username])]
  let nextToken: string | null | undefined
  do {
    const page = await getSellerClient().models.Business.list({
      filter: { ...(slug !== undefined && { slug: { eq: slug } }), or: owners.map((owner) => ({ owner: { eq: owner } })) },
      selectionSet: ['id', 'name', 'slug', 'owner'],
      nextToken,
    })
    if (page.errors?.length) throw new Error(page.errors[0].message)
    const business = page.data.find((item) => item.owner && owners.includes(item.owner) && (slug === undefined || item.slug === slug))
    if (business) return { id: business.id, name: business.name, slug: business.slug }
    nextToken = page.nextToken
  } while (nextToken)
  return null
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

/** URL firmada para mostrar una foto de S3 (business-photos/...). */
export async function photoUrl(path: string): Promise<string> {
  const { url } = await getUrl({ path })
  return url.toString()
}
