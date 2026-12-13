import { generateClient } from 'aws-amplify/data'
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

export type NearbyBusiness = Schema['NearbyBusiness']['type']
export type Business = Schema['Business']['type']
export type Product = Schema['Product']['type']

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
  const { data, errors } = await getClient().models.Business.listBusinessBySlug({ slug })
  if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '))
  return data[0] ?? null
}

/** Muestrario de un negocio. */
export async function listShowcase(businessId: string): Promise<Product[]> {
  const { data, errors } = await getClient().models.Product.listProductByBusinessId({ businessId })
  if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '))
  return data
}

/** URL firmada para mostrar una foto de S3 (business-photos/...). */
export async function photoUrl(path: string): Promise<string> {
  const { url } = await getUrl({ path })
  return url.toString()
}
