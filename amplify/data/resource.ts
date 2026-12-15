import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { searchNearby } from '../functions/search-nearby/resource';
import { aiSearch } from '../functions/ai-search/resource';
import { describeProduct } from '../functions/describe-product/resource';

/**
 * Quién puede leer:
 *  - guest(): visitante sin sesión (identity pool, authMode 'identityPool')
 *  - authenticated('identityPool'): alguien con sesión que navega lo público con 'identityPool'
 *  - authenticated(): alguien con sesión que usa authMode 'userPool' (panel de quien vende)
 * Escribir siempre requiere ser dueño (authMode 'userPool').
 */
const schema = a.schema({
  // Los puntos heredan los permisos del negocio; no son registros independientes.
  DeliveryPointInfo: a.customType({
    name: a.string().required(),
    type: a.string().required(),
    days: a.string().array(),
    startTime: a.string(),
    endTime: a.string(),
    // Referencias públicas para encontrar el punto: "frente a la farmacia, junto al quiosco"
    details: a.string(),
  }),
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
      postalCode: a.string(),
      deliveryPoints: a.ref('DeliveryPointInfo').array(),

      // v1: solo se asigna en el seed o a mano en DynamoDB
      verificationStatus: a.enum(['NONE', 'VERIFIED']),
      showExactLocation: a.boolean(),
    })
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
      businessId: a.id().required(),
      name: a.string().required(),
      description: a.string(),
      presentation: a.string(),
      price: a.float(), // opcional; se muestra como "Desde $X"
      photoKey: a.string(),
      available: a.boolean(),
    })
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
      // Evidencia de aceptación: solo la persona dueña puede consultarla.
      privacyAcceptedAt: a.datetime(),
    })
    .authorization((allow) => [allow.owner()]),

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

  AiSearchResult: a.customType({
    usedAI: a.boolean().required(),
    category: a.string(),
    keywords: a.string().array().required(),
    openNow: a.boolean(),
    delivery: a.boolean(),
  }),

  // Solo interpreta texto. No lee tablas, no recibe coordenadas ni datos privados.
  aiSearch: a
    .query()
    .arguments({
      text: a.string().required(),
      categories: a.string().array().required(),
    })
    .returns(a.ref('AiSearchResult'))
    .authorization((allow) => [
      allow.guest(),
      allow.authenticated('identityPool'),
      allow.authenticated(),
    ])
    .handler(a.handler.function(aiSearch)),

  ProductSuggestion: a.customType({
    status: a.string().required(),
    name: a.string(),
    description: a.string(),
  }),

  describeProduct: a
    .mutation()
    .arguments({ image: a.string().required(), name: a.string(), hint: a.string() })
    .returns(a.ref('ProductSuggestion'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(describeProduct)),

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
