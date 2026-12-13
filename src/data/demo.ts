export type OpenState = 'open' | 'closed'

export type BusinessSummary = {
  slug: string
  name: string
  category: string
  description: string
  image: string
  rating: number
  reviews?: number
  distance: string
  zone: string
  open: OpenState
  closes?: string
  opens?: string
  tags: string[]
  verified?: boolean
  badge?: string
}

export type ProfileProduct = {
  name: string
  description: string
  price?: string
  image: string
}

export type DemoProfile = {
  business: BusinessSummary
  ownerName: string
  ownerTag: string
  about: string
  gallery: string[]
  avatar: string
  mapImage: string
  address: string
  whatsapp: string
  instagram: string
  website: string
  paymentMethods: string
  delivery: string
  deliveryPoints: string[]
  products: ProfileProduct[]
}

/** Ruta pública de las imágenes extraídas de Figma. (`?.` porque scripts/seed.ts lo importa desde Node, sin Vite) */
export const asset = (file: string) => `${import.meta.env?.BASE_URL ?? '/'}figma/${file}`

export const mapBusinesses: BusinessSummary[] = [
  {
    slug: 'tamales-dona-lupe',
    name: 'Tamales Doña Lupe',
    category: 'Comida',
    description: 'Tamales y atole preparados cada mañana en la colonia.',
    image: asset('map-tamales.png'),
    rating: 4.9,
    distance: '~600 m',
    zone: 'Col. Narvarte',
    open: 'open',
    closes: '8 pm',
    tags: ['Comida casera', 'Para llevar'],
  },
  {
    slug: 'postres-de-karla',
    name: 'Postres de Karla',
    category: 'Postres',
    description: 'Pasteles artesanales y flanes hechos cada mañana con ingredientes naturales.',
    image: asset('map-postres.png'),
    rating: 4.8,
    distance: '~850 m',
    zone: 'Col. Narvarte',
    open: 'open',
    closes: '9 pm',
    tags: ['Repostería', 'Pedidos por encargo'],
  },
  {
    slug: 'tacos-el-guero',
    name: 'Tacos El Güero',
    category: 'Comida',
    description: 'Tacos y antojitos al momento, con servicio para llevar.',
    image: asset('map-tacos.png'),
    rating: 4.7,
    distance: '~400 m',
    zone: 'Col. Narvarte',
    open: 'open',
    closes: '11 pm',
    tags: ['Antojitos', 'Taquería'],
    verified: true,
  },
]

export const searchBusinesses: BusinessSummary[] = [
  {
    slug: 'reposteria-dulce-rosa',
    name: 'Repostería Dulce Rosa',
    category: 'Postres',
    description: 'Postres artesanales por encargo para cumpleaños y reuniones.',
    image: asset('search-dulce-rosa.png'),
    rating: 4.9,
    reviews: 42,
    distance: '~0.6 km',
    zone: 'Zona Roma Norte',
    open: 'open',
    tags: ['Verificado', 'Pedidos por encargo', 'Envío'],
    verified: true,
    badge: 'Nuevo en tu colonia',
  },
  {
    slug: 'galletas-la-guadalupana',
    name: 'Galletas La Guadalupana',
    category: 'Postres',
    description: 'Galletas caseras horneadas en la colonia.',
    image: asset('search-galletas.png'),
    rating: 4.8,
    reviews: 38,
    distance: '~1.2 km',
    zone: 'Zona Roma Sur',
    open: 'open',
    tags: [],
  },
  {
    slug: 'gelatinas-artisticas-lupita',
    name: 'Gelatinas Artísticas Lupita',
    category: 'Postres',
    description: 'Gelatinas artísticas para fiestas y celebraciones.',
    image: asset('search-gelatinas.png'),
    rating: 5,
    reviews: 24,
    distance: '~1.5 km',
    zone: 'Col. Condesa',
    open: 'closed',
    opens: '9 am',
    tags: [],
  },
  {
    slug: 'el-horno-de-tia-tere',
    name: 'El Horno de Tía Tere',
    category: 'Postres',
    description: 'Pan dulce y postres recién horneados.',
    image: asset('search-horno.png'),
    rating: 4.7,
    reviews: 64,
    distance: '~1.8 km',
    zone: 'Col. Doctores',
    open: 'open',
    tags: [],
  },
]

export const allBusinesses = [...mapBusinesses, ...searchBusinesses]

const karla: DemoProfile = {
  business: {
    ...mapBusinesses[1],
    category: 'Repostería casera',
    reviews: 42,
  },
  ownerName: 'Karla',
  ownerTag: 'Emprendedora local',
  about:
    '¡Hola! Soy Karla, repostera apasionada desde hace más de 4 años en la Col. Narvarte. Preparo postres caseros todos los días con ingredientes frescos, mantequilla real y recetas familiares. Ideal para tus reuniones, cumpleaños o simplemente para consentirte.',
  gallery: [
    asset('profile-gallery-1-full.png'),
    asset('profile-gallery-2-full.png'),
    asset('profile-gallery-3-full.png'),
  ],
  avatar: asset('profile-avatar.png'),
  mapImage: asset('profile-map-full.png'),
  address: 'Col. Narvarte Poniente, Benito Juárez, CDMX',
  whatsapp: '+52 55 1234 5678',
  instagram: '@postresdekarla.mx',
  website: 'cerquita.mx/postres-de-karla',
  paymentMethods: 'Efectivo, transferencia SPEI y tarjeta',
  delivery: 'Entrega local en Narvarte o recolección',
  deliveryPoints: [
    'Estaciones de metro, línea 1',
    'Metro Eugenia (Salida Pte.)',
    'Recolección en taller (Narvarte Pte.)',
  ],
  products: [
    {
      name: 'Pastel de Tres Leches',
      description: 'Bizcocho esponjoso bañado en tres leches con fresas frescas (8-10 porciones).',
      price: '$380 MXN',
      image: asset('profile-product-1.png'),
    },
    {
      name: 'Caja de Galletas Chispas',
      description: 'Caja con 6 galletas grandes estilo NY, crujientes por fuera y suaves por dentro.',
      image: asset('profile-product-2.png'),
    },
    {
      name: 'Pay de Limón Casero',
      description: 'Base de galleta artesanal con crema de limón fresco y merengue suave.',
      image: asset('profile-product-3.png'),
    },
    {
      name: 'Brownies de Chocolate',
      description: 'Caja con 6 cuadros de brownie húmedo con chocolate semiamargo y nuez.',
      price: '$180 MXN',
      image: asset('profile-product-4.png'),
    },
  ],
}

export const demoProfiles: Record<string, DemoProfile> = {
  'postres-de-karla': karla,
}

/** Perfil de respaldo para los demás negocios de la demo (misma estructura visual). */
export function getProfile(slug: string): DemoProfile | undefined {
  if (demoProfiles[slug]) return demoProfiles[slug]
  const business = allBusinesses.find((item) => item.slug === slug)
  if (!business) return undefined
  return {
    ...karla,
    business,
    ownerName: business.name,
    about: business.description,
    products: [],
  }
}

export const categoryOptions = [
  ['Postres y repostería', 'palette'],
  ['Comida casera', 'utensils'],
  ['Artesanías', 'sparkles'],
  ['Ropa y accesorios', 'shirt'],
  ['Belleza y cuidado', 'sparkles'],
  ['Plantas y hogar', 'plant'],
] as const

export const subcategories = ['Pasteles', 'Galletas', 'Gelatinas', 'Paletas', 'Pan dulce']

export const mapFilters = ['Abierto ahora', 'Verificados', 'Envío a domicilio', '< 1 km']

export const weekDays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export type DeliveryPoint = {
  name: string
  schedule: string
  type: 'Punto público' | 'Recolección'
}

export const initialDeliveryPoints: DeliveryPoint[] = [
  { name: 'Parque México (Kiosko)', schedule: 'Mar y Jue · 4:00 pm – 6:30 pm', type: 'Punto público' },
  { name: 'Metro Eugenia (Salida Pte.)', schedule: 'Sáb · 11:00 am – 1:30 pm', type: 'Punto público' },
  { name: 'Recolección en taller (Narvarte Pte.)', schedule: 'Lun a Sáb · previa cita', type: 'Recolección' },
]
