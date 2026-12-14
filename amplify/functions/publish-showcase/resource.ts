import { defineFunction } from '@aws-amplify/backend'

export const publishShowcase = defineFunction({
  name: 'publish-showcase',
  entry: './handler.ts',
  timeoutSeconds: 15,
  resourceGroupName: 'data',
})
