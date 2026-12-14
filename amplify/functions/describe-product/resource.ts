import { defineFunction } from '@aws-amplify/backend'
import { NOVA_MODEL_ID } from '../ai-search/resource'

export const describeProduct = defineFunction({
  name: 'describe-product',
  entry: './handler.ts',
  resourceGroupName: 'data',
  timeoutSeconds: 20,
  environment: { NOVA_MODEL_ID },
})
