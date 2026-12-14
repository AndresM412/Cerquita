import { getCurrentUser } from 'aws-amplify/auth'
import { getOwnBusiness, getSellerClient } from './amplify-client'
import { uploadBusinessPhoto } from './photos'
import { prepareShowcaseProducts, type ProductDraft } from './registration'
import { MAX_SHOWCASE_PRODUCTS } from './showcase'

async function ownedShowcase(slug: string) {
  const { userId, username } = await getCurrentUser()
  const business = await getOwnBusiness({ userId, username }, slug)
  if (!business) throw new Error('No tienes permiso para editar este muestrario.')
  const client = getSellerClient()
  const readPage = (nextToken?: string | null) => client.models.Product.listProductByBusinessId(
    { businessId: business.id },
    { nextToken, selectionSet: ['id', 'owner', 'name', 'description', 'presentation', 'price', 'photoKey'] },
  )
  const products: Awaited<ReturnType<typeof readPage>>['data'] = []
  let nextToken: string | null | undefined
  do {
    const page = await readPage(nextToken)
    if (page.errors?.length) throw new Error('No pudimos consultar los productos de este negocio.')
    products.push(...page.data)
    nextToken = page.nextToken
  } while (nextToken)
  if (products.some(({ owner }) => owner !== `${userId}::${username}` && owner !== userId && owner !== username)) {
    throw new Error('No pudimos verificar la propiedad de todos los productos.')
  }
  return { business, client, products }
}

export async function saveShowcase(slug: string, drafts: ProductDraft[], originalIds: string[], attemptedAdds = new Set<string>()) {
  const prepared = prepareShowcaseProducts(drafts)
  const { business, client, products } = await ownedShowcase(slug)
  const stored = new Map(products.map((product) => [product.id, product]))
  const wanted = new Set(prepared.map((product) => product.draftId))
  if (originalIds.some((id) => wanted.has(id) && !stored.has(id))) {
    throw new Error('Un producto ya no está disponible. Abre de nuevo el editor para actualizar el muestrario.')
  }
  const removed = [...new Set([...originalIds, ...attemptedAdds])].filter((id) => !wanted.has(id) && stored.has(id))
  const additions = prepared.filter(({ draftId }) => !stored.has(draftId)).length
  if (stored.size - removed.length + additions > MAX_SHOWCASE_PRODUCTS) {
    throw new Error(`Tu muestrario puede tener hasta ${MAX_SHOWCASE_PRODUCTS} productos.`)
  }

  function confirm(response: { data?: unknown; errors?: readonly { message: string }[] }, action: string) {
    if (response.errors?.length || response.data == null) {
      console.error(action, response.errors)
      throw new Error(`${action}. Puedes reintentar.`)
    }
  }

  const uploads = new Map<string, string>()
  for (const draft of drafts) {
    if (draft.photo) uploads.set(draft.draftId, await uploadBusinessPhoto(draft.photo, crypto.randomUUID()))
  }
  for (const { draftId: id, available, ...fields } of prepared) {
    const previous = stored.get(id)
    const values = { ...fields, description: fields.description ?? null, price: fields.price ?? null,
      photoKey: uploads.get(id) ?? previous?.photoKey ?? null }
    // AppSync no deja que el navegador escoja el id de un producto nuevo ("Unauthorized on [id]"):
    // se crea sin id y se anota el que generó AWS, para que un reintento quite lo que sí se guardó
    const result = previous
      ? await client.models.Product.update({ id, ...values }, { selectionSet: ['id'] })
      : await client.models.Product.create({ businessId: business.id, available, ...values }, { selectionSet: ['id'] })
    confirm(result, `No pudimos guardar ${fields.name}`)
    if (!previous && result.data) attemptedAdds.add(result.data.id)
  }
  for (const id of removed) {
    confirm(await client.models.Product.delete({ id }, { selectionSet: ['id'] }), 'No pudimos quitar el producto')
  }
}
