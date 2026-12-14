/**
 * Carga los negocios de demo (src/data/demo.ts + scripts/seed-data.ts) en DynamoDB y sus fotos en S3.
 *
 *   npm run seed                                      # sandbox (lee ./amplify_outputs.json)
 *   npm run seed -- --outputs prod/amplify_outputs.json --yes   # otro ambiente, p. ej. producción
 *
 * Usa tus credenciales de AWS (AWS_PROFILE o las del sandbox). Escribe directo en las
 * tablas porque `verificationStatus` no se puede escribir por la API, a propósito.
 * Es idempotente: los ids son fijos, correrlo dos veces sobrescribe lo mismo.
 *
 * Variable opcional: SEED_WHATSAPP, número al que abren todos los "Pedir por WhatsApp"
 * del demo (pon uno del equipo; el de ejemplo no es de nadie del equipo).
 */
import { readFileSync } from 'node:fs'
import { basename, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AppSyncClient, ListGraphqlApisCommand } from '@aws-sdk/client-appsync'
import { DynamoDBClient, ListTablesCommand } from '@aws-sdk/client-dynamodb'
import { BatchWriteCommand, DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { allBusinesses, demoProfiles, type BusinessSummary } from '../src/data/demo'
import { toPublicLocation } from '../src/lib/geo'
import { MAX_SHOWCASE_PRODUCTS } from '../src/lib/showcase'
import { demoExtras, moreBusinesses, type SeedBusiness } from './seed-data'

const PAYMENT_METHODS = ['efectivo', 'transferencia', 'tarjeta']
const DELIVERY_OPTIONS = ['recoger', 'domicilio', 'punto_medio']

/** Junta un negocio de demo.ts con lo que le falta (seed-data.ts). */
function fromDemo(summary: BusinessSummary): SeedBusiness {
  const extra = demoExtras[summary.slug]
  if (!extra) throw new Error(`Falta ubicación/horario para "${summary.slug}" en scripts/seed-data.ts`)
  const profile = demoProfiles[summary.slug]
  // demo.ts devuelve URLs (file:// cuando corre en Node); aquí se necesitan
  // los nombres de archivo que viven en src/assets.
  const toAssetFile = (url: string) => basename(url.startsWith('file:') ? fileURLToPath(url) : url)
  return {
    ...extra,
    slug: summary.slug,
    name: summary.name,
    category: summary.category,
    description: profile?.about ?? summary.description,
    tags: summary.tags.filter((tag) => tag !== 'Verificado'),
    zone: summary.zone,
    photos: [summary.image, ...(profile?.gallery ?? [])].map(toAssetFile),
    instagram: profile?.instagram,
    products: (profile?.products ?? []).map((product) => ({
      name: product.name,
      price: parsePrice(product.price),
      photo: toAssetFile(product.image),
    })),
  }
}

/** Revisa que los datos cumplan las reglas antes de escribir nada. */
function validate(businesses: SeedBusiness[]) {
  const slugs = new Set<string>()
  for (const b of businesses) {
    if (slugs.has(b.slug)) throw new Error(`Slug repetido: ${b.slug}`)
    slugs.add(b.slug)
    if (b.products.length > MAX_SHOWCASE_PRODUCTS) {
      throw new Error(`${b.slug} tiene ${b.products.length} productos; el muestrario es de máximo ${MAX_SHOWCASE_PRODUCTS}`)
    }
    const badPayment = b.paymentMethods.find((p) => !PAYMENT_METHODS.includes(p))
    const badDelivery = b.delivery.find((d) => !DELIVERY_OPTIONS.includes(d))
    if (badPayment || badDelivery) throw new Error(`${b.slug}: valor no válido "${badPayment ?? badDelivery}"`)
    if (b.showExactLocation && !b.verified) throw new Error(`${b.slug}: solo un negocio verificado puede mostrar pin`)
  }
}

// ---------- Ambiente destino ----------

const args = process.argv.slice(2)
const outputsFlag = args.indexOf('--outputs')
const outputsPath = resolve(outputsFlag >= 0 ? args[outputsFlag + 1] : 'amplify_outputs.json')
const isCustomTarget = outputsFlag >= 0

type Outputs = { data?: { url: string; aws_region: string }; storage?: { bucket_name: string; aws_region: string } }
const outputs = JSON.parse(readFileSync(outputsPath, 'utf8')) as Outputs
if (!outputs.data) throw new Error(`${outputsPath} no tiene sección "data". ¿Está desplegado el backend?`)
if (!outputs.storage) throw new Error(`${outputsPath} no tiene sección "storage". Despliega primero el storage.`)

const region = outputs.data.aws_region
const appsync = new AppSyncClient({ region })
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region }), {
  marshallOptions: { removeUndefinedValues: true },
})
const s3 = new S3Client({ region: outputs.storage.aws_region })
const bucket = outputs.storage.bucket_name

const WHATSAPP = process.env.SEED_WHATSAPP ?? '+52 55 1234 5678'
// Dueño ficticio: nadie puede iniciar sesión como él, así que nadie edita los negocios demo
const SEED_OWNER = 'seed::cerquita-demo'

async function findApiId(graphqlUrl: string): Promise<string> {
  let nextToken: string | undefined
  do {
    const page = await appsync.send(new ListGraphqlApisCommand({ nextToken }))
    const api = page.graphqlApis?.find((item) => item.uris?.GRAPHQL === graphqlUrl)
    if (api?.apiId) return api.apiId
    nextToken = page.nextToken
  } while (nextToken)
  throw new Error(`No encontré la API de ${graphqlUrl} en ${region}. ¿Credenciales de otra cuenta?`)
}

async function findTables(apiId: string): Promise<Record<'Business' | 'Product' | 'PrivateLocation', string>> {
  const names: string[] = []
  let start: string | undefined
  do {
    const page = await ddb.send(new ListTablesCommand({ ExclusiveStartTableName: start }))
    names.push(...(page.TableNames ?? []))
    start = page.LastEvaluatedTableName
  } while (start)
  const find = (model: string) => {
    const name = names.find((n) => n.startsWith(`${model}-${apiId}-`))
    if (!name) throw new Error(`No encontré la tabla ${model} de la API ${apiId}`)
    return name
  }
  return { Business: find('Business'), Product: find('Product'), PrivateLocation: find('PrivateLocation') }
}

// ---------- Fotos ----------

const uploaded = new Map<string, string>()

/** Sube una imagen de src/assets (p. ej. "map-tamales.png") y regresa su key de S3. */
async function uploadPhoto(file: string, slug: string): Promise<string> {
  const cached = uploaded.get(`${slug}/${file}`)
  if (cached) return cached
  const key = `business-photos/seed/${slug}/${file.split('/').pop()}`
  const ext = extname(file).slice(1).toLowerCase()
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: readFileSync(resolve('src/assets', file)),
      ContentType: ext === 'jpg' ? 'image/jpeg' : `image/${ext}`,
    }),
  )
  uploaded.set(`${slug}/${file}`, key)
  return key
}

// ---------- Construcción de registros ----------

function parsePrice(price?: string): number | undefined {
  const digits = price?.replace(/[^\d.]/g, '')
  return digits ? Number(digits) : undefined
}

const now = new Date().toISOString()
const base = (typename: string, id: string) => ({
  id,
  __typename: typename,
  owner: SEED_OWNER,
  createdAt: now,
  updatedAt: now,
})

// Catálogo de WhatsApp Business del número del demo (para el botón "Ver catálogo completo")
const CATALOG_URL = `https://wa.me/c/${WHATSAPP.replace(/\D/g, '')}`

async function buildRecords(seed: SeedBusiness) {
  const businessId = `seed-${seed.slug}`

  const isPin = Boolean(seed.verified && seed.showExactLocation)
  // Regla de privacidad: solo un negocio verificado que lo pidió publica su punto exacto
  const publicLocation = isPin ? seed.exact : toPublicLocation(seed.exact)

  const photoKeys = await Promise.all(seed.photos.map((p) => uploadPhoto(p, seed.slug)))

  const business = {
    ...base('Business', businessId),
    name: seed.name,
    slug: seed.slug,
    category: seed.category,
    tags: seed.tags,
    description: seed.description,
    whatsapp: WHATSAPP,
    instagram: seed.instagram,
    catalogUrl: seed.withCatalog ? CATALOG_URL : undefined,
    hours: seed.hours,
    paymentMethods: seed.paymentMethods,
    delivery: seed.delivery,
    photoKeys,
    publicLat: publicLocation.lat,
    publicLng: publicLocation.lng,
    zoneLabel: seed.zone,
    verificationStatus: seed.verified ? 'VERIFIED' : 'NONE',
    showExactLocation: Boolean(seed.showExactLocation),
  }

  const privateLocation = {
    ...base('PrivateLocation', `seed-loc-${seed.slug}`),
    businessId,
    lat: seed.exact.lat,
    lng: seed.exact.lng,
    addressText: seed.address,
  }

  const productItems = await Promise.all(
    seed.products.map(async (product, i) => ({
      ...base('Product', `seed-${seed.slug}-${i + 1}`),
      businessId,
      name: product.name,
      price: product.price,
      photoKey: product.photo ? await uploadPhoto(product.photo, seed.slug) : undefined,
      available: true,
    })),
  )

  return { business, privateLocation, productItems }
}

async function putAll(table: string, items: Record<string, unknown>[]) {
  // BatchWrite acepta máximo 25 por llamada
  for (let i = 0; i < items.length; i += 25) {
    const chunk = items.slice(i, i + 25)
    let pending: Record<string, unknown[]> | undefined = {
      [table]: chunk.map((Item) => ({ PutRequest: { Item } })),
    }
    while (pending && Object.keys(pending).length) {
      const res = await ddb.send(new BatchWriteCommand({ RequestItems: pending as never }))
      pending = res.UnprocessedItems as typeof pending
    }
  }
}

// ---------- Main ----------

async function main() {
  const businesses = [...allBusinesses.map(fromDemo), ...moreBusinesses]
  validate(businesses)

  const apiId = await findApiId(outputs.data!.url)
  const tables = await findTables(apiId)

  console.log(`Destino: ${outputsPath}`)
  console.log(`  API ${apiId} (${region}) · bucket ${bucket}`)
  console.log(`  Tablas: ${Object.values(tables).join(', ')}`)
  if (isCustomTarget && !args.includes('--yes')) {
    console.log('\nEs un ambiente distinto al sandbox. Revisa el destino y vuelve a correr con --yes.')
    return
  }

  const records = await Promise.all(businesses.map(buildRecords))

  await putAll(tables.Business, records.map((r) => r.business))
  await putAll(tables.PrivateLocation, records.map((r) => r.privateLocation))
  await putAll(tables.Product, records.flatMap((r) => r.productItems))

  const pins = records.filter((r) => r.business.showExactLocation && r.business.verificationStatus === 'VERIFIED')
  console.log(
    `\nListo: ${records.length} negocios (${pins.length} con pin), ` +
      `${records.reduce((n, r) => n + r.productItems.length, 0)} productos, ${uploaded.size} fotos.`,
  )
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
