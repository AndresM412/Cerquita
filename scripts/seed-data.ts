/**
 * Datos de los negocios de demo que carga scripts/seed.ts.
 *
 * - `demoExtras`: lo que les falta a los 7 negocios de src/data/demo.ts (ubicación, horario, contacto).
 * - `moreBusinesses`: negocios inventados para llegar a ~30 en Narvarte y Del Valle.
 *
 * Todo es ficticio: nombres, ubicaciones y precios. Las ubicaciones exactas solo se
 * guardan en PrivateLocation; el público ve el centro de la celda (salvo los pines).
 */
import type { LatLng } from '../src/lib/geo'

type Day = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom'
export type Hours = Record<Day, [string, string][]>
type Range = [string, string]

const DAYS: Day[] = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom']

/** Lunes a viernes con el mismo horario; sábado y domingo opcionales. */
export const weekdays = (open: string, close: string, sat?: Range, sun?: Range): Hours => ({
  lun: [[open, close]],
  mar: [[open, close]],
  mie: [[open, close]],
  jue: [[open, close]],
  vie: [[open, close]],
  sab: sat ? [sat] : [],
  dom: sun ? [sun] : [],
})

/** Mismo horario solo los días indicados; los demás, cerrado. */
const onDays = (days: Day[], open: string, close: string): Hours =>
  Object.fromEntries(DAYS.map((day) => [day, days.includes(day) ? [[open, close]] : []])) as Hours

const NARVARTE_PTE = 'Col. Narvarte Poniente, Benito Juárez, CDMX'
const NARVARTE_OTE = 'Col. Narvarte Oriente, Benito Juárez, CDMX'
const DEL_VALLE_NTE = 'Col. Del Valle Norte, Benito Juárez, CDMX'
const DEL_VALLE_CTR = 'Col. Del Valle Centro, Benito Juárez, CDMX'
const DEL_VALLE_SUR = 'Col. Del Valle Sur, Benito Juárez, CDMX'

export type SeedExtra = {
  exact: LatLng // inventada; en la vida real viene del onboarding
  address: string
  hours: Hours
  paymentMethods: string[]
  delivery: string[]
  verified?: boolean
  showExactLocation?: boolean
  withCatalog?: boolean // muestra "Ver catálogo completo" (catálogo de WhatsApp)
}

export type SeedProduct = { name: string; price?: number; photo?: string }

export type SeedBusiness = SeedExtra & {
  slug: string
  name: string
  category: string
  description: string
  tags: string[]
  zone: string
  photos: string[] // rutas dentro de public/
  instagram?: string
  products: SeedProduct[]
}

// ---------- Los 7 negocios de src/data/demo.ts ----------

export const demoExtras: Record<string, SeedExtra> = {
  'tamales-dona-lupe': {
    exact: { lat: 19.3948, lng: -99.1571 },
    address: NARVARTE_PTE,
    hours: weekdays('07:00', '20:00', ['07:00', '14:00'], ['07:00', '12:00']),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['recoger', 'punto_medio'],
  },
  'postres-de-karla': {
    exact: { lat: 19.3982, lng: -99.1549 },
    address: NARVARTE_PTE,
    hours: weekdays('09:00', '21:00', ['10:00', '18:00']),
    paymentMethods: ['efectivo', 'transferencia', 'tarjeta'],
    delivery: ['recoger', 'domicilio', 'punto_medio'],
    withCatalog: true,
  },
  'tacos-el-guero': {
    exact: { lat: 19.3925, lng: -99.159 },
    address: NARVARTE_PTE,
    hours: weekdays('18:00', '23:00', ['18:00', '23:30'], ['18:00', '22:00']),
    paymentMethods: ['efectivo'],
    delivery: ['recoger'],
    // Verificado y con ubicación exacta visible: aparece como pin
    verified: true,
    showExactLocation: true,
  },
  'reposteria-dulce-rosa': {
    exact: { lat: 19.4175, lng: -99.162 },
    address: 'Col. Roma Norte, Cuauhtémoc, CDMX',
    hours: weekdays('10:00', '19:00', ['10:00', '15:00']),
    paymentMethods: ['transferencia', 'tarjeta'],
    delivery: ['domicilio', 'punto_medio'],
    // Verificado pero prefiere no mostrar su ubicación: sigue como zona
    verified: true,
    showExactLocation: false,
  },
  'galletas-la-guadalupana': {
    exact: { lat: 19.406, lng: -99.16 },
    address: 'Col. Roma Sur, Cuauhtémoc, CDMX',
    hours: weekdays('09:00', '18:00', ['09:00', '14:00']),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['recoger', 'domicilio'],
  },
  'gelatinas-artisticas-lupita': {
    exact: { lat: 19.412, lng: -99.1735 },
    address: 'Col. Condesa, Cuauhtémoc, CDMX',
    hours: weekdays('09:00', '17:00'),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['punto_medio'],
  },
  'el-horno-de-tia-tere': {
    exact: { lat: 19.4205, lng: -99.146 },
    address: 'Col. Doctores, Cuauhtémoc, CDMX',
    hours: weekdays('06:30', '20:00', ['07:00', '20:00'], ['07:00', '14:00']),
    paymentMethods: ['efectivo'],
    delivery: ['recoger', 'domicilio'],
  },
}

// ---------- Negocios extra (Narvarte y Del Valle) ----------

const NARVARTE = 'Col. Narvarte'
const DEL_VALLE = 'Col. Del Valle'

export const moreBusinesses: SeedBusiness[] = [
  // Los 4 destacados de la landing (mismos slugs para que sus enlaces abran el perfil)
  {
    slug: 'antojitos-dona-lupita',
    name: 'Antojitos Doña Lupita',
    category: 'Comida',
    description: 'Quesadillas, sopes y gorditas hechos al momento con masa azul.',
    tags: ['Antojitos', 'Comida casera', 'Para llevar'],
    zone: NARVARTE,
    photos: ['cerquita-inicio/antojitos-18e626.png'],
    exact: { lat: 19.3962, lng: -99.1528 },
    address: NARVARTE_PTE,
    hours: onDays(['lun', 'mar', 'mie', 'jue', 'vie', 'sab'], '09:00', '17:00'),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['recoger'],
    verified: true,
    products: [
      { name: 'Quesadilla de flor de calabaza', price: 35 },
      { name: 'Sope de chicharrón', price: 30 },
      { name: 'Gordita de requesón', price: 30 },
    ],
  },
  {
    slug: 'estudio-bella-nails',
    name: 'Estudio Bella Nails',
    category: 'Belleza',
    description: 'Uñas acrílicas, gelish y diseño personalizado con cita previa.',
    tags: ['Uñas', 'Con cita'],
    zone: DEL_VALLE,
    photos: ['cerquita-inicio/bella-nails-18e626.png'],
    exact: { lat: 19.3845, lng: -99.1662 },
    address: DEL_VALLE_CTR,
    hours: onDays(['mar', 'mie', 'jue', 'vie', 'sab', 'dom'], '10:00', '19:00'),
    paymentMethods: ['efectivo', 'transferencia', 'tarjeta'],
    delivery: ['recoger'],
    // Local a la calle, verificado: aparece como pin
    verified: true,
    showExactLocation: true,
    products: [
      { name: 'Gelish en manos', price: 250 },
      { name: 'Uñas acrílicas', price: 450 },
      { name: 'Pedicure spa', price: 350 },
    ],
  },
  {
    slug: 'postres-la-abejita',
    name: 'Postres La Abejita',
    category: 'Postres',
    description: 'Pasteles de tres leches, flan napolitano y galletas por pedido.',
    tags: ['Repostería', 'Pedidos por encargo', 'Pasteles'],
    zone: NARVARTE,
    photos: ['cerquita-inicio/la-abejita-18e626.png', 'figma/profile-product-1.png'],
    exact: { lat: 19.399, lng: -99.1505 },
    address: NARVARTE_OTE,
    hours: weekdays('09:00', '20:00', ['09:00', '20:00'], ['10:00', '16:00']),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['recoger', 'domicilio'],
    withCatalog: true,
    products: [
      { name: 'Pastel de tres leches', price: 320, photo: 'figma/profile-product-1.png' },
      { name: 'Pay de limón', price: 220, photo: 'figma/profile-product-3.png' },
      { name: 'Flan napolitano', price: 200 },
    ],
  },
  {
    slug: 'bazar-colibri',
    name: 'Bazar Colibrí',
    category: 'Ropa',
    description: 'Ropa pre-loved en excelente estado, accesorios y bolsas tejidas.',
    tags: ['Segunda mano', 'Accesorios'],
    zone: DEL_VALLE,
    photos: ['cerquita-inicio/bazar-colibri-18e626.png'],
    exact: { lat: 19.3878, lng: -99.1705 },
    address: DEL_VALLE_NTE,
    hours: onDays(['jue', 'vie', 'sab', 'dom'], '11:00', '19:00'),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['recoger', 'punto_medio'],
    products: [
      { name: 'Bolsa tejida a mano', price: 280 },
      { name: 'Chamarra de mezclilla', price: 350 },
      { name: 'Vestido floral' },
    ],
  },

  // Comida
  {
    slug: 'tacos-de-canasta-mary',
    name: 'Tacos de Canasta Mary',
    category: 'Comida',
    description: 'Tacos de canasta de papa, chicharrón y frijol. Pedidos para oficinas desde 20 piezas.',
    tags: ['Tacos', 'Desayunos', 'Para oficinas'],
    zone: DEL_VALLE,
    photos: ['figma/map-tacos.png'],
    exact: { lat: 19.3812, lng: -99.1641 },
    address: DEL_VALLE_CTR,
    hours: weekdays('08:00', '14:00'),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['domicilio', 'punto_medio'],
    products: [
      { name: 'Orden de 5 tacos', price: 50 },
      { name: 'Paquete oficina (20 tacos)', price: 180 },
    ],
  },
  {
    slug: 'quesadillas-la-guera',
    name: 'Quesadillas La Güera',
    category: 'Comida',
    description: 'Quesadillas de comal con o sin queso, tlacoyos y agua fresca del día.',
    tags: ['Antojitos', 'Comida casera'],
    zone: DEL_VALLE,
    photos: ['cerquita-inicio/antojitos-18e626.png'],
    exact: { lat: 19.3768, lng: -99.1689 },
    address: DEL_VALLE_SUR,
    hours: onDays(['mar', 'mie', 'jue', 'vie', 'sab', 'dom'], '10:00', '16:00'),
    paymentMethods: ['efectivo'],
    delivery: ['recoger'],
    products: [],
  },
  {
    slug: 'tamales-oaxaquenos-dona-rosa',
    name: 'Tamales Oaxaqueños Doña Rosa',
    category: 'Comida',
    description: 'Tamales en hoja de plátano y champurrado. Puesto fijo afuera del mercado.',
    tags: ['Tamales', 'Desayunos', 'Comida oaxaqueña'],
    zone: NARVARTE,
    photos: ['figma/map-tamales.png'],
    exact: { lat: 19.3936, lng: -99.1462 },
    address: NARVARTE_OTE,
    hours: weekdays('07:00', '11:30', ['07:00', '12:00'], ['07:30', '12:00']),
    paymentMethods: ['efectivo'],
    delivery: ['recoger'],
    // Puesto en la vía pública, verificado: aparece como pin
    verified: true,
    showExactLocation: true,
    products: [
      { name: 'Tamal oaxaqueño de mole', price: 30 },
      { name: 'Champurrado', price: 20 },
    ],
  },
  {
    slug: 'pozole-los-jueves-de-mago',
    name: 'Pozole Los Jueves de Mago',
    category: 'Comida',
    description: 'Pozole rojo y blanco por litro, solo jueves y sábado. Aparta tu pedido un día antes.',
    tags: ['Pozole', 'Comida casera', 'Pedidos por encargo'],
    zone: DEL_VALLE,
    photos: [],
    exact: { lat: 19.3829, lng: -99.1733 },
    address: DEL_VALLE_CTR,
    hours: onDays(['jue', 'sab'], '13:00', '19:00'),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['recoger', 'domicilio'],
    products: [
      { name: 'Pozole rojo (1 litro)', price: 140 },
      { name: 'Pozole blanco (1 litro)', price: 130 },
    ],
  },
  {
    slug: 'cocina-vegana-raiz',
    name: 'Cocina Vegana Raíz',
    category: 'Comida',
    description: 'Comida corrida vegana de lunes a viernes: sopa, guisado y agua. Menú nuevo cada semana.',
    tags: ['Vegano', 'Comida corrida', 'Saludable'],
    zone: DEL_VALLE,
    photos: [],
    exact: { lat: 19.3871, lng: -99.1618 },
    address: DEL_VALLE_NTE,
    hours: weekdays('13:00', '17:00'),
    paymentMethods: ['efectivo', 'transferencia', 'tarjeta'],
    delivery: ['domicilio'],
    withCatalog: true,
    products: [{ name: 'Comida corrida del día', price: 110 }],
  },
  {
    slug: 'chilaquiles-dona-chela',
    name: 'Chilaquiles Doña Chela',
    category: 'Comida',
    description: 'Chilaquiles verdes y rojos con huevo o pollo, para desayunar o para llevar.',
    tags: ['Desayunos', 'Comida casera', 'Para llevar'],
    zone: NARVARTE,
    photos: [],
    exact: { lat: 19.4008, lng: -99.1583 },
    address: NARVARTE_PTE,
    hours: weekdays('08:00', '13:00', ['08:00', '14:00'], ['09:00', '14:00']),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['recoger', 'domicilio'],
    products: [],
  },

  // Postres
  {
    slug: 'brownies-y-mas-sofi',
    name: 'Brownies y Más Sofi',
    category: 'Postres',
    description: 'Brownies húmedos, blondies y cajas de regalo. Entregas en punto medio en la Narvarte.',
    tags: ['Brownies', 'Regalos', 'Pedidos por encargo'],
    zone: NARVARTE,
    photos: ['figma/profile-product-4.png'],
    exact: { lat: 19.3953, lng: -99.1609 },
    address: NARVARTE_PTE,
    hours: weekdays('10:00', '19:00', ['10:00', '15:00']),
    paymentMethods: ['transferencia'],
    delivery: ['punto_medio', 'domicilio'],
    products: [
      { name: 'Caja de 6 brownies', price: 180, photo: 'figma/profile-product-4.png' },
      { name: 'Caja de regalo mixta', price: 260 },
    ],
  },
  {
    slug: 'pays-de-la-abuela',
    name: 'Pays de la Abuela',
    category: 'Postres',
    description: 'Pays de limón, queso y manzana con receta familiar. Enteros o por rebanada.',
    tags: ['Pays', 'Repostería'],
    zone: DEL_VALLE,
    photos: ['figma/profile-product-3.png'],
    exact: { lat: 19.3794, lng: -99.1597 },
    address: DEL_VALLE_CTR,
    hours: onDays(['mie', 'jue', 'vie', 'sab', 'dom'], '11:00', '19:00'),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['recoger', 'domicilio'],
    products: [
      { name: 'Pay de limón entero', price: 230, photo: 'figma/profile-product-3.png' },
      { name: 'Pay de queso entero', price: 250 },
      { name: 'Rebanada de pay', price: 45 },
    ],
  },
  {
    slug: 'galletas-decoradas-ale',
    name: 'Galletas Decoradas Ale',
    category: 'Postres',
    description: 'Galletas de mantequilla decoradas con glaseado para cumpleaños, bautizos y empresas.',
    tags: ['Galletas', 'Fiestas', 'Pedidos por encargo'],
    zone: NARVARTE,
    photos: ['figma/profile-product-2.png', 'figma/search-galletas.png'],
    exact: { lat: 19.3917, lng: -99.1527 },
    address: NARVARTE_PTE,
    hours: weekdays('09:00', '18:00'),
    paymentMethods: ['transferencia', 'tarjeta'],
    delivery: ['domicilio', 'punto_medio'],
    withCatalog: true,
    products: [
      { name: 'Docena de galletas decoradas', price: 300, photo: 'figma/profile-product-2.png' },
      { name: 'Galleta gigante personalizada', price: 150 },
    ],
  },
  {
    slug: 'pasteles-mimi',
    name: 'Pasteles Mimí',
    category: 'Postres',
    description: 'Pasteles de tres leches y chocolate por encargo, con 2 días de anticipación.',
    tags: ['Pasteles', 'Fiestas', 'Pedidos por encargo'],
    zone: DEL_VALLE,
    photos: ['figma/map-postres.png', 'figma/search-dulce-rosa.png'],
    exact: { lat: 19.3732, lng: -99.1654 },
    address: DEL_VALLE_SUR,
    hours: weekdays('10:00', '18:00', ['10:00', '14:00']),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['recoger', 'domicilio'],
    verified: true,
    products: [
      { name: 'Pastel tres leches (12 porciones)', price: 420, photo: 'figma/profile-product-1.png' },
      { name: 'Pastel de chocolate (12 porciones)', price: 450 },
    ],
  },
  {
    slug: 'paletas-heladas-el-oso',
    name: 'Paletas Heladas El Oso',
    category: 'Postres',
    description: 'Paletas de agua y de leche con fruta natural, hechas en casa. Sabores de temporada.',
    tags: ['Paletas', 'Helados'],
    zone: NARVARTE,
    photos: [],
    exact: { lat: 19.3978, lng: -99.1452 },
    address: NARVARTE_OTE,
    hours: onDays(['vie', 'sab', 'dom'], '12:00', '19:00'),
    paymentMethods: ['efectivo'],
    delivery: ['recoger'],
    products: [
      { name: 'Paleta de agua', price: 18 },
      { name: 'Paleta de leche', price: 25 },
    ],
  },

  // Belleza
  {
    slug: 'pestanas-y-cejas-vane',
    name: 'Pestañas y Cejas Vane',
    category: 'Belleza',
    description: 'Lifting de pestañas, laminado y diseño de cejas en estudio en casa, con cita.',
    tags: ['Pestañas', 'Cejas', 'Con cita'],
    zone: NARVARTE,
    photos: [],
    exact: { lat: 19.3941, lng: -99.1543 },
    address: NARVARTE_PTE,
    hours: onDays(['lun', 'mar', 'mie', 'jue', 'vie', 'sab'], '10:00', '19:00'),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['recoger'],
    products: [
      { name: 'Lifting de pestañas', price: 380 },
      { name: 'Diseño de cejas', price: 200 },
    ],
  },
  {
    slug: 'cortes-a-domicilio-jorge',
    name: 'Cortes a Domicilio Jorge',
    category: 'Belleza',
    description: 'Corte de cabello para toda la familia a domicilio en Del Valle y Narvarte.',
    tags: ['Barbería', 'A domicilio'],
    zone: DEL_VALLE,
    photos: [],
    exact: { lat: 19.3858, lng: -99.1588 },
    address: DEL_VALLE_NTE,
    hours: weekdays('09:00', '20:00', ['09:00', '15:00']),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['domicilio'],
    products: [{ name: 'Corte a domicilio', price: 200 }],
  },

  // Ropa
  {
    slug: 'ropa-tejida-para-bebe-carmen',
    name: 'Ropa Tejida para Bebé Carmen',
    category: 'Ropa',
    description: 'Chambritas, gorritos y cobijas tejidas a mano. Se hacen sobre pedido en el color que elijas.',
    tags: ['Bebés', 'Tejido', 'Pedidos por encargo'],
    zone: DEL_VALLE,
    photos: [],
    exact: { lat: 19.3747, lng: -99.1721 },
    address: DEL_VALLE_SUR,
    hours: weekdays('10:00', '18:00'),
    paymentMethods: ['transferencia'],
    delivery: ['punto_medio', 'domicilio'],
    products: [
      { name: 'Chambrita tejida', price: 250 },
      { name: 'Cobija de bebé', price: 480 },
    ],
  },

  // Manualidades
  {
    slug: 'velas-aromaticas-luna',
    name: 'Velas Aromáticas Luna',
    category: 'Manualidades',
    description: 'Velas de cera de soya con aromas naturales, en frasco reutilizable. Ideales para regalo.',
    tags: ['Velas', 'Regalos', 'Hecho a mano'],
    zone: NARVARTE,
    photos: [],
    exact: { lat: 19.3999, lng: -99.1567 },
    address: NARVARTE_PTE,
    hours: weekdays('11:00', '19:00', ['11:00', '16:00']),
    paymentMethods: ['transferencia', 'tarjeta'],
    delivery: ['punto_medio', 'domicilio'],
    withCatalog: true,
    products: [
      { name: 'Vela mediana', price: 160 },
      { name: 'Set de 3 velas pequeñas', price: 250 },
    ],
  },
  {
    slug: 'pinatas-artesanales-don-beto',
    name: 'Piñatas Artesanales Don Beto',
    category: 'Manualidades',
    description: 'Piñatas de estrella tradicionales y de personajes por encargo. Pedidos con 3 días de anticipación.',
    tags: ['Piñatas', 'Fiestas', 'Pedidos por encargo'],
    zone: NARVARTE,
    photos: [],
    exact: { lat: 19.3907, lng: -99.1481 },
    address: NARVARTE_OTE,
    hours: onDays(['lun', 'mar', 'mie', 'jue', 'vie', 'sab'], '10:00', '19:00'),
    paymentMethods: ['efectivo'],
    delivery: ['recoger'],
    products: [
      { name: 'Piñata de estrella (7 picos)', price: 350 },
      { name: 'Piñata personalizada' },
    ],
  },
  {
    slug: 'bisuteria-itzel',
    name: 'Bisutería Itzel',
    category: 'Manualidades',
    description: 'Aretes, pulseras y collares de chaquira y piedras hechos a mano.',
    tags: ['Bisutería', 'Accesorios', 'Hecho a mano'],
    zone: DEL_VALLE,
    photos: [],
    exact: { lat: 19.3801, lng: -99.1706 },
    address: DEL_VALLE_CTR,
    hours: onDays(['mie', 'jue', 'vie', 'sab', 'dom'], '12:00', '20:00'),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['punto_medio'],
    products: [
      { name: 'Aretes de chaquira', price: 120 },
      { name: 'Pulsera de piedras', price: 150 },
    ],
  },

  // Servicios
  {
    slug: 'arreglos-de-ropa-dona-mari',
    name: 'Arreglos de Ropa Doña Mari',
    category: 'Servicios',
    description: 'Dobladillos, cierres, ajustes y arreglos de ropa. Entrega en 2 o 3 días.',
    tags: ['Costura', 'Arreglo de ropa'],
    zone: NARVARTE,
    photos: [],
    exact: { lat: 19.3969, lng: -99.1591 },
    address: NARVARTE_PTE,
    hours: weekdays('09:00', '18:00', ['09:00', '14:00']),
    paymentMethods: ['efectivo'],
    delivery: ['recoger'],
    products: [
      { name: 'Dobladillo de pantalón', price: 60 },
      { name: 'Cambio de cierre', price: 90 },
    ],
  },
  {
    slug: 'regularizacion-maestra-paty',
    name: 'Regularización Maestra Paty',
    category: 'Servicios',
    description: 'Clases de regularización de primaria y secundaria: matemáticas, español y tareas.',
    tags: ['Clases', 'Primaria', 'Secundaria'],
    zone: DEL_VALLE,
    photos: [],
    exact: { lat: 19.3836, lng: -99.1625 },
    address: DEL_VALLE_CTR,
    hours: weekdays('15:00', '20:00'),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['recoger', 'domicilio'],
    verified: true,
    products: [
      { name: 'Clase individual (1 hora)', price: 200 },
      { name: 'Paquete de 8 clases', price: 1400 },
    ],
  },
  {
    slug: 'plomeria-y-electricidad-don-ramon',
    name: 'Plomería y Electricidad Don Ramón',
    category: 'Servicios',
    description: 'Reparación de fugas, boilers, contactos y apagadores. Visitas en Narvarte y Del Valle.',
    tags: ['Plomería', 'Electricidad', 'A domicilio'],
    zone: NARVARTE,
    photos: [],
    exact: { lat: 19.3921, lng: -99.1508 },
    address: NARVARTE_PTE,
    hours: weekdays('08:00', '19:00', ['08:00', '14:00']),
    paymentMethods: ['efectivo', 'transferencia'],
    delivery: ['domicilio'],
    products: [{ name: 'Visita de diagnóstico', price: 150 }],
  },
]
