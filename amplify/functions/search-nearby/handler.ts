import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, ScanCommand, type ScanCommandOutput } from '@aws-sdk/lib-dynamodb'
import type { Schema } from '../../data/resource'
import { rankNearby } from './search'

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}))

// Solo los campos públicos: nunca regresamos `owner` ni nada que no esté en NearbyBusiness
const PUBLIC_FIELDS = [
  'id', 'name', 'slug', 'category', 'tags', 'description',
  'whatsapp', 'phone', 'instagram', 'website', 'catalogUrl',
  'hours', 'paymentMethods', 'delivery', 'photoKeys',
  'publicLat', 'publicLng', 'zoneLabel', 'verificationStatus', 'showExactLocation',
]

type BusinessItem = Record<string, unknown> & {
  name?: string
  category?: string
  tags?: string[]
  description?: string
  zoneLabel?: string
  publicLat?: number
  publicLng?: number
  hours?: unknown
}

/** v1: Scan completo (menos de 1,000 negocios). La versión escalable usaría un GSI por geohash. */
async function scanAllBusinesses(): Promise<BusinessItem[]> {
  const items: BusinessItem[] = []
  let lastKey: ScanCommandOutput['LastEvaluatedKey']
  do {
    const page = await db.send(
      new ScanCommand({
        TableName: process.env.BUSINESS_TABLE_NAME,
        ProjectionExpression: PUBLIC_FIELDS.map((_, i) => `#f${i}`).join(', '),
        ExpressionAttributeNames: Object.fromEntries(PUBLIC_FIELDS.map((field, i) => [`#f${i}`, field])),
        ExclusiveStartKey: lastKey,
      }),
    )
    items.push(...((page.Items ?? []) as BusinessItem[]))
    lastKey = page.LastEvaluatedKey
  } while (lastKey)
  return items
}

export const handler: Schema['searchNearby']['functionHandler'] = async (event) => {
  const { lat, lng, radiusKm, text, category } = event.arguments

  const results = rankNearby(await scanAllBusinesses(), {
    origin: { lat, lng },
    radiusKm,
    text,
    category,
  })

  // Sin coordenadas de quien busca en los logs: solo conteos
  console.log(JSON.stringify({ text, category, radiusKm, results: results.length }))

  return results.map((item) => ({
    ...item,
    // AppSync convierte a texto los campos AWSJSON: hay que darle el objeto, no un texto
    hours: typeof item.hours === 'string' ? JSON.parse(item.hours) : item.hours,
  })) as never
}
