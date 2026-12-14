import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { searchNearby } from '../functions/search-nearby/resource';
import { publishShowcase } from '../functions/publish-showcase/resource';

/**
 * Quién puede leer:
 *  - guest(): visitante sin sesión (identity pool, authMode 'identityPool')
 *  - authenticated('identityPool'): alguien con sesión que navega lo público con 'identityPool'
 *  - authenticated(): alguien con sesión que usa authMode 'userPool' (panel de quien vende)
 * Escribir siempre requiere ser dueño (authMode 'userPool').
 */
const schema = a.schema({
  Business: a
    .model({
      // Nadie puede cambiar de dueño un negocio
      owner: a.string().authorization((allow) => [allow.owner().to(['read', 'delete'])]),
      name: a.string().required(),
      slug: a.string().required(),
      category: a.string().required(),
      tags: a.string().array(),
      description: a.string(),

      whatsapp: a.string().required(),
      phone: a.string(),
      instagram: a.string(),
      website: a.string(),
      // Catálogo completo fuera de la app (Drive, Instagram, WhatsApp Business...)
      catalogUrl: a.url(),

      hours: a.json(), // { lun: [["09:00","18:00"]], ..., dom: [] }
      paymentMethods: a.string().array(), // "efectivo" | "transferencia" | "tarjeta"
      delivery: a.string().array(), // "recoger" | "domicilio" | "punto_medio"
      photoKeys: a.string().array(),

      // SIEMPRE aproximadas (centro de la celda geohash 6, ver src/lib/geo.ts)
      publicLat: a.float(),
      publicLng: a.float(),
      zoneLabel: a.string(),

      // v1: solo se asigna en el seed o a mano en DynamoDB
      verificationStatus: a.enum(['NONE', 'VERIFIED']),
      showExactLocation: a.boolean(),
    })
    .disableOperations(['create'])
    .secondaryIndexes((index) => [index('slug')])
    .authorization((allow) => [
      allow.guest().to(['read']),
      allow.authenticated('identityPool').to(['read']),
      allow.authenticated().to(['read']),
      allow.owner(),
    ]),

  // Muestrario: máximo MAX_SHOWCASE_PRODUCTS (6) por negocio, se valida en la UI y en el seed
  Product: a
    .model({
      owner: a.string().authorization((allow) => [allow.owner().to(['read', 'delete'])]),
      businessId: a.id().required().authorization((allow) => [
        allow.guest().to(['read']),
        allow.authenticated('identityPool').to(['read']),
        allow.authenticated().to(['read']),
        allow.owner().to(['read', 'delete']),
      ]),
      name: a.string().required(),
      description: a.string(),
      price: a.float(), // opcional; se muestra como "Desde $X"
      photoKey: a.string(),
      available: a.boolean(),
    })
    .disableOperations(['create'])
    .secondaryIndexes((index) => [index('businessId')])
    .authorization((allow) => [
      allow.guest().to(['read']),
      allow.authenticated('identityPool').to(['read']),
      allow.authenticated().to(['read']),
      allow.owner(),
    ]),

  // Dirección exacta: SOLO la persona dueña puede leerla o escribirla
  PrivateLocation: a
    .model({
      owner: a.string().authorization((allow) => [allow.owner().to(['read', 'delete'])]),
      businessId: a.id().required(),
      lat: a.float(),
      lng: a.float(),
      addressText: a.string(),
    })
    .authorization((allow) => [allow.owner()]),

  publishShowcase: a.mutation()
    .arguments({
      businessName: a.string().required(),
      category: a.string().required(),
      whatsapp: a.string().required(),
      businessDescription: a.string(),
      businessPhoto: a.string(),
      instagram: a.string(),
      zoneLabel: a.string().required(),
      productId: a.id(),
      productName: a.string(),
      productDescription: a.string(),
      price: a.float(),
      photo: a.string(),
    })
    .returns(a.string().required())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(publishShowcase)),

  // Resultado público de searchNearby (sin `owner`)
  NearbyBusiness: a.customType({
    id: a.id().required(),
    name: a.string().required(),
    slug: a.string(),
    category: a.string(),
    tags: a.string().array(),
    description: a.string(),
    whatsapp: a.string(),
    phone: a.string(),
    instagram: a.string(),
    website: a.string(),
    catalogUrl: a.string(),
    hours: a.json(),
    paymentMethods: a.string().array(),
    delivery: a.string().array(),
    photoKeys: a.string().array(),
    publicLat: a.float(),
    publicLng: a.float(),
    zoneLabel: a.string(),
    verificationStatus: a.string(),
    showExactLocation: a.boolean(),
    distanceKm: a.float().required(),
  }),

  // Negocios cerca de un punto, ordenados por distancia (máx. 50). Ver amplify/functions/search-nearby
  searchNearby: a
    .query()
    .arguments({
      lat: a.float().required(),
      lng: a.float().required(),
      radiusKm: a.float(),
      text: a.string(),
      category: a.string(),
    })
    .returns(a.ref('NearbyBusiness').array())
    .authorization((allow) => [
      allow.guest(),
      allow.authenticated('identityPool'),
      allow.authenticated(),
    ])
    .handler(a.handler.function(searchNearby)),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'identityPool',
  },
});
