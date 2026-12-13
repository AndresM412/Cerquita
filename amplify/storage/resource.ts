import { defineStorage } from '@aws-amplify/backend';

/**
 * v1: solo fotos de negocios y del muestrario, ya comprimidas en el navegador.
 * Cada quien sube a su carpeta business-photos/{identityId}/...; cualquiera puede verlas.
 */
export const storage = defineStorage({
  name: 'cerquitaPhotos',
  access: (allow) => ({
    'business-photos/{entity_id}/*': [
      allow.guest.to(['read']),
      allow.authenticated.to(['read']),
      allow.entity('identity').to(['read', 'write', 'delete']),
    ],
  }),
});
