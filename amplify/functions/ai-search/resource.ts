import { defineFunction } from '@aws-amplify/backend'

export const NOVA_MODEL_ID = 'us.amazon.nova-2-lite-v1:0'

export const aiSearch = defineFunction({
  name: 'ai-search',
  entry: './handler.ts',
  timeoutSeconds: 20,
  resourceGroupName: 'data',
  environment: { NOVA_MODEL_ID },
})
