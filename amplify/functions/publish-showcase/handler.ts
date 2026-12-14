import { createHash } from 'node:crypto'
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import type { Schema } from '../../data/resource'
import { readPublication } from './publication'

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
})
const s3 = new S3Client({})
const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')

async function uploadPhoto(id: string, photo: Buffer) {
  const key = `business-photos/published/${id}-${hash(photo).slice(0, 16)}.jpg`
  await s3.send(new PutObjectCommand({
    Bucket: process.env.PHOTOS_BUCKET_NAME, Key: key, Body: photo, ContentType: 'image/jpeg',
  }))
  return key
}

export const handler: Schema['publishShowcase']['functionHandler'] = async ({ identity, arguments: args }) => {
  if (!identity || !('sub' in identity) || !('username' in identity) || !identity.sub || !identity.username) {
    throw new Error('Inicia sesión para publicar.')
  }

  const { business, businessPhoto, product } = readPublication(args)
  const owner = `${identity.sub}::${identity.username}`
  const businessId = `seller-${hash(identity.sub).slice(0, 32)}`
  const businessTable = process.env.BUSINESS_TABLE_NAME
  const productTable = process.env.PRODUCT_TABLE_NAME
  const { Item: existing } = await db.send(new GetCommand({
    TableName: businessTable, Key: { id: businessId }, ConsistentRead: true,
  }))
  if (existing && existing.owner !== owner) throw new Error('No puedes publicar en ese negocio.')
  const slug = (existing?.slug as string | undefined) ?? businessId
  const now = new Date().toISOString()
  const transaction: NonNullable<TransactWriteCommand['input']['TransactItems']> = []

  if (!existing) {
    const photoKeys = businessPhoto ? [await uploadPhoto(`${businessId}-cover`, businessPhoto)] : undefined
    transaction.push({ Put: {
      TableName: businessTable,
      Item: { ...business, id: businessId, slug, owner, photoKeys, verificationStatus: 'NONE',
        showExactLocation: false, createdAt: now, updatedAt: now },
      ConditionExpression: 'attribute_not_exists(id)',
    } })
  } else if (product) {
    transaction.push({ ConditionCheck: {
      TableName: businessTable, Key: { id: businessId },
      ConditionExpression: '#owner = :owner',
      ExpressionAttributeNames: { '#owner': 'owner' }, ExpressionAttributeValues: { ':owner': owner },
    } })
  }

  if (product) {
    const id = `${businessId}-${product.id}`
    const { Item: saved } = await db.send(new GetCommand({
      TableName: productTable, Key: { id }, ConsistentRead: true,
    }))
    if (saved?.owner === owner && saved.businessId === businessId) return slug

    const photoKey = await uploadPhoto(id, product.photo)
    transaction.push({ Put: {
      TableName: productTable,
      Item: { id, businessId, owner, name: product.name, description: product.description,
        price: product.price, photoKey, available: true, createdAt: now, updatedAt: now },
      ConditionExpression: 'attribute_not_exists(id)',
    } })
  }

  if (transaction.length) await db.send(new TransactWriteCommand({ TransactItems: transaction }))
  return slug
}
