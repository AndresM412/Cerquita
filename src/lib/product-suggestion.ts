import outputs from '../../amplify_outputs.json'
import { getSellerClient } from './amplify-client'
import { compressPhoto } from './photos'
import { SUGGESTION_IMAGE_LIMIT } from './product-suggestion-limits'

const { custom } = outputs as { custom?: { productSuggestionsEnabled?: boolean } }

export function isProductSuggestionAvailable() {
  return custom?.productSuggestionsEnabled === true &&
    typeof getSellerClient().mutations.describeProduct === 'function'
}

export type ProductSuggestion =
  | { status: 'READY'; name: string; description: string }
  | { status: 'NEEDS_HINT' | 'INVALID_INPUT' | 'UNAVAILABLE' }

export async function suggestProduct(photo: File, name: string, hint: string, signal: AbortSignal): Promise<ProductSuggestion> {
  if (!isProductSuggestionAvailable()) return { status: 'UNAVAILABLE' }
  const jpeg = await compressPhoto(photo)
  if (jpeg.type !== 'image/jpeg' || !jpeg.size || jpeg.size > SUGGESTION_IMAGE_LIMIT) return { status: 'INVALID_INPUT' }
  const bytes = new Uint8Array(await jpeg.arrayBuffer())
  signal.throwIfAborted()
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192))
  }
  const { data, errors } = await getSellerClient().mutations.describeProduct({
    image: btoa(binary), name: name.trim() || undefined, hint: hint.trim() || undefined,
  })
  signal.throwIfAborted()
  if (errors?.length || !data) return { status: 'UNAVAILABLE' }
  if (data.status === 'NEEDS_HINT' || data.status === 'INVALID_INPUT') return { status: data.status }
  if (data.status === 'READY' && data.name && data.description) {
    return { status: 'READY', name: data.name, description: data.description }
  }
  return { status: 'UNAVAILABLE' }
}
