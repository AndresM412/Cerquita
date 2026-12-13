/**
 * Carga los negocios de demo (src/data/demo.ts) en DynamoDB y sus fotos en S3.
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
import { extname, resolve } from 'node:path'
import { AppSyncClient, ListGraphqlApisCommand } from '@aws-sdk/client-appsync'
import { DynamoDBClient, ListTablesCommand } from '@aws-sdk/client-dynamodb'
import { BatchWriteCommand, DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { allBusinesses, demoProfiles, type BusinessSummary } from '../src/data/demo'
import { toPublicLocation, type LatLng } from '../src/lib/geo'
import { MAX_SHOWCASE_PRODUCTS } from '../src/lib/showcase'

// ---------- Datos que demo.ts no tiene (ubicación, horario, contacto) ----------

type Hours = Record<'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom', [string, string][]>

const weekdays = (open: string, close: string, sat?: [string, string], sun?: [string, string]): Hours => ({
  lun: [[open, close]],
  mar: [[open, close]],
  mie: [[open, close]],
  jue: [[open, close]],
  vie: [[open, close]],
  sab: sat ? [sat] : [],
  dom: sun ? [sun] : [],
})

type SeedExtra = {
  exact: LatLng // inventada; en la vida real viene del onboarding
  address: string
  hours: Hours
  paymentMethods: string[]
  delivery: string[]
  verified?: boolean
  showExactLocation?: boolean
}

const extras: Record<string, SeedExtra> = {
  'tamales-dona-lupe': {
    exact: { lat: 19.3948, lng: -99.1571 },
    address: 'Col. Narvarte Poniente, Benito Juárez, CDMX',
    hours: weekdays('07:00', '20:00', ['07:00', '14:00'], ['07:00', '12:00']),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['recoger', 'punto_medio'],
  },
  'postres-de-karla': {
    exact: { lat: 19.3982, lng: -99.1549 },
    address: 'Col. Narvarte Poniente, Benito Juárez, CDMX',
    hours: weekdays('09:00', '21:00', ['10:00', '18:00']),
    paymentMethods: ['efectivo', 'transferencia', 'tarjeta'],
    delivery: ['recoger', 'domicilio', 'punto_medio'],
  },
  'tacos-el-guero': {
    exact: { lat: 19.3925, lng: -99.159 },
    address: 'Col. Narvarte Poniente, Benito Juárez, CDMX',
    hours: weekdays('18:00', '23:00', ['18:00', '23:30'], ['18:00', '22:00']),
    paymentMethods: ['efectivo'],
    delivery: ['recoger'],
    // Verificado y con ubicación exacta visible: aparece como pin
    verified: true,
    showExactLocation: true,
  },
  'reposteria-dulce-rosa': {
    exact: { lat: 19.4175, lng: -99.162 },
    address: 'Col. Roma Norte, Cuauhtémoc, CDMX',
    hours: weekdays('10:00', '19:00', ['10:00', '15:00']),
    paymentMethods: ['transferencia', 'tarjeta'],
    delivery: ['domicilio', 'punto_medio'],
    // Verificado pero prefiere no mostrar su ubicación: sigue como zona
    verified: true,
    showExactLocation: false,
  },
  'galletas-la-guadalupana': {
    exact: { lat: 19.406, lng: -99.16 },
    address: 'Col. Roma Sur, Cuauhtémoc, CDMX',
    hours: weekdays('09:00', '18:00', ['09:00', '14:00']),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['recoger', 'domicilio'],
  },
  'gelatinas-artisticas-lupita': {
    exact: { lat: 19.412, lng: -99.1735 },
    address: 'Col. Condesa, Cuauhtémoc, CDMX',
    hours: weekdays('09:00', '17:00'),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['punto_medio'],
  },
  'el-horno-de-tia-tere': {
    exact: { lat: 19.4205, lng: -99.146 },
    address: 'Col. Doctores, Cuauhtémoc, CDMX',
    hours: weekdays('06:30', '20:00', ['07:00', '20:00'], ['07:00', '14:00']),
    paymentMethods: ['efectivo'],
    delivery: ['recoger', 'domicilio'],
  },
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

/** Sube una imagen de public/ (p. ej. "/figma/map-tamales.png") y regresa su key de S3. */
async function uploadPhoto(publicPath: string, slug: string): Promise<string> {
  const file = publicPath.replace(/^.*?\/figma\//, 'figma/')
  const cached = uploaded.get(`${slug}/${file}`)
  if (cached) return cached
  const key = `business-photos/seed/${slug}/${file.split('/').pop()}`
  const ext = extname(file).slice(1).toLowerCase()
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: readFileSync(resolve('public', file)),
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

async function buildRecords(summary: BusinessSummary) {
  const extra = extras[summary.slug]
  if (!extra) throw new Error(`Falta ubicación/horario para "${summary.slug}" en scripts/seed.ts`)
  const profile = demoProfiles[summary.slug]
  const businessId = `seed-${summary.slug}`

  const isPin = Boolean(extra.verified && extra.showExactLocation)
  // Regla de privacidad: solo un negocio verificado que lo pidió publica su punto exacto
  const publicLocation = isPin ? extra.exact : toPublicLocation(extra.exact)

  const photos = [summary.image, ...(profile?.gallery ?? [])]
  const photoKeys = await Promise.all(photos.map((p) => uploadPhoto(p, summary.slug)))

  const products = profile?.products ?? []
  if (products.length > MAX_SHOWCASE_PRODUCTS) {
    throw new Error(`${summary.slug} tiene ${products.length} productos; el muestrario es de máximo ${MAX_SHOWCASE_PRODUCTS}`)
  }

  const business = {
    ...base('Business', businessId),
    name: summary.name,
    slug: summary.slug,
    category: summary.category,
    tags: summary.tags.filter((tag) => tag !== 'Verificado'),
    description: profile?.about ?? summary.description,
    whatsapp: WHATSAPP,
    instagram: profile?.instagram,
    hours: extra.hours,
    paymentMethods: extra.paymentMethods,
    delivery: extra.delivery,
    photoKeys,
    publicLat: publicLocation.lat,
    publicLng: publicLocation.lng,
    zoneLabel: summary.zone,
    verificationStatus: extra.verified ? 'VERIFIED' : 'NONE',
    showExactLocation: Boolean(extra.showExactLocation),
  }

  const privateLocation = {
    ...base('PrivateLocation', `seed-loc-${summary.slug}`),
    businessId,
    lat: extra.exact.lat,
    lng: extra.exact.lng,
    addressText: extra.address,
  }

  const productItems = await Promise.all(
    products.map(async (product, i) => ({
      ...base('Product', `seed-${summary.slug}-${i + 1}`),
      businessId,
      name: product.name,
      price: parsePrice(product.price),
      photoKey: await uploadPhoto(product.image, summary.slug),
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
  const apiId = await findApiId(outputs.data!.url)
  const tables = await findTables(apiId)

  console.log(`Destino: ${outputsPath}`)
  console.log(`  API ${apiId} (${region}) · bucket ${bucket}`)
  console.log(`  Tablas: ${Object.values(tables).join(', ')}`)
  if (isCustomTarget && !args.includes('--yes')) {
    console.log('\nEs un ambiente distinto al sandbox. Revisa el destino y vuelve a correr con --yes.')
    return
  }

  const records = await Promise.all(allBusinesses.map(buildRecords))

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
