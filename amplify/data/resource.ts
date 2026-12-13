import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  Todo: a
    .model({
      content: a.string(),
    })
    .authorization((allow) => [allow.guest()]),

  Business: a
    .model({
	owner: a.string().authorization((allow) => [
  allow.owner().to(['read', 'delete']),
]),
      name: a.string().required(),
      slug: a.string(),
      category: a.string().required(),
      tags: a.string().array(),
      description: a.string(),

      whatsapp: a.string().required(),
      phone: a.string(),
      instagram: a.string(),
      website: a.string(),

      hours: a.json(),
      paymentMethods: a.string().array(),
      delivery: a.string().array(),
      photoKeys: a.string().array(),

      publicLat: a.float(),
      publicLng: a.float(),
      zoneLabel: a.string(),

      verificationStatus: a.enum(['NONE', 'VERIFIED']),
      showExactLocation: a.boolean(),
    })
    .authorization((allow) => [
      allow.guest().to(['read']),
      allow.owner(),
    ]),

  Product: a
    .model({
	owner: a.string().authorization((allow) => [
  allow.owner().to(['read', 'delete']),
]),
      businessId: a.id().required(),
      name: a.string().required(),
      price: a.float(),
      photoKey: a.string(),
      available: a.boolean(),
    })
    .authorization((allow) => [
      allow.guest().to(['read']),
      allow.owner(),
    ]),

  PrivateLocation: a
    .model({
	owner: a.string().authorization((allow) => [
  allow.owner().to(['read', 'delete']),
]),
      businessId: a.id().required(),
      lat: a.float(),
      lng: a.float(),
      addressText: a.string(),
    })
    .authorization((allow) => [
      allow.owner(),
    ]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'identityPool',
  },
});
