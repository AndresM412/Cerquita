import { Amplify } from 'aws-amplify'
import { generateClient } from 'aws-amplify/data'
import { getUrl } from 'aws-amplify/storage'
import type { Schema } from '../../amplify/data/resource'

/*
 * amplify_outputs.json no está en el repo (lo genera el sandbox o Amplify Hosting).
 * Con import.meta.glob el build no falla si falta, por ejemplo en el CI de GitHub.
 */
const outputs = Object.values(
  import.meta.glob<Record<string, unknown>>('../../amplify_outputs.json', { eager: true, import: 'default' }),
)[0]

export const isBackendConfigured = Boolean(outputs)
if (outputs) Amplify.configure(outputs)

/**
 * Cliente para todo lo público (mapa, búsqueda, perfil). Funciona con y sin sesión.
 * Para escribir (onboarding, panel) usa sellerClient: las reglas de dueño van por userPool.
 */
export const client = generateClient<Schema>({ authMode: 'identityPool' })
export const sellerClient = generateClient<Schema>({ authMode: 'userPool' })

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
  const { data, errors } = await client.queries.searchNearby({
    ...params,
    text: params.text?.trim() || undefined,
    category: params.category || undefined,
  })
  if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '))
  return (data ?? []).filter((item): item is NearbyBusiness => item != null)
}

/** Un negocio por su slug, para /negocio/:slug. */
export async function getBusinessBySlug(slug: string): Promise<Business | null> {
  const { data, errors } = await client.models.Business.listBusinessBySlug({ slug })
  if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '))
  return data[0] ?? null
}

/** Muestrario de un negocio. */
export async function listShowcase(businessId: string): Promise<Product[]> {
  const { data, errors } = await client.models.Product.listProductByBusinessId({ businessId })
  if (errors?.length) throw new Error(errors.map((e) => e.message).join('; '))
  return data
}

/** URL firmada para mostrar una foto de S3 (business-photos/...). */
export async function photoUrl(path: string): Promise<string> {
  const { url } = await getUrl({ path })
  return url.toString()
}
