import { defineFunction } from '@aws-amplify/backend'

export const searchNearby = defineFunction({
  name: 'search-nearby',
  entry: './handler.ts',
  timeoutSeconds: 10,
  // Va en el stack de data para evitar la dependencia circular data <-> función
  resourceGroupName: 'data',
})
