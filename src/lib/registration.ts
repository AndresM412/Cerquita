import { MX_PHONE_DIGITS, nationalPhone, normalizePhone } from './contact'
import { toPublicLocation } from './geo'
import { MAX_SHOWCASE_PRODUCTS } from './showcase'
import { validatePhoto } from './photos'
import { PRODUCT_DESCRIPTION_LIMIT, PRODUCT_NAME_LIMIT } from './product-suggestion-limits'

/** Máximo de caracteres de cada campo: lo usan los formularios (maxLength) y la validación al guardar. */
export const LIMITS = {
  businessName: 60,
  description: 160,
  tags: 150,
  phone: 20,
  instagram: 60,
  url: 300,
  productName: PRODUCT_NAME_LIMIT,
  productDescription: PRODUCT_DESCRIPTION_LIMIT,
  deliveryPoint: 80,
  deliveryDetails: 160,
  maxPrice: 99999,
} as const

export const DELIVERY_DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const
export type DeliveryDay = typeof DELIVERY_DAYS[number]
export type DeliveryPointDraft = {
  name: string
  type: 'Punto público' | 'Recolección'
  days: DeliveryDay[]
  startTime: string
  /** Info adicional pública para encontrar el punto */
  details?: string
}
export type ProductDraft = {
  draftId: string
  name: string
  description: string
  presentation: string
  price: string
  priceMode?: 'fixed' | 'starting'
  photo?: File
}
export type RegistrationDraft = {
  name: string
  category: string
  description: string
  whatsapp: string
  phone: string
  instagram: string
  website: string
  catalogUrl: string
  postalCode: string
  tags: string[]
  hours?: Record<string, string[][]>
  paymentMethods: string[]
  homeDelivery: boolean
  businessPhoto?: File
  location: { lat: number; lng: number; addressText: string; zoneLabel: string } | null
  products: ProductDraft[]
  deliveryPoints: DeliveryPointDraft[]
  privacyAccepted: boolean
}

export function requiredText(value: string, label: string, maxLength: number) {
  const text = value.trim()
  if (!text) throw new Error('Completa ' + label + '.')
  if (text.length > maxLength) throw new Error(label + ' supera el máximo de ' + maxLength + ' caracteres.')
  return text
}

export function optionalText(value: string, maxLength: number) {
  const text = value.trim()
  if (text.length > maxLength) throw new Error('Uno de los textos supera el máximo de ' + maxLength + ' caracteres.')
  return text || undefined
}

/** Teléfono mexicano: 10 dígitos; se guarda con la lada 52 para armar los links de WhatsApp. */
export function contactPhone(value: string, required: boolean) {
  const raw = normalizePhone(value)
  if (!raw && !required) return undefined
  const digits = nationalPhone(raw)
  // 10 dígitos, o los mismos con la lada 52 / 521 delante (números guardados antes)
  if (digits.length !== MX_PHONE_DIGITS || ![10, 12, 13].includes(raw.length)) {
    throw new Error(required ? 'Escribe tu WhatsApp de 10 dígitos, sin el +52.' : 'El teléfono adicional debe tener 10 dígitos, sin el +52.')
  }
  return '52' + digits
}

export function optionalUrl(value: string) {
  const text = value.trim()
  if (!text) return undefined
  if (text.length > LIMITS.url) throw new Error('Los enlaces pueden tener hasta ' + LIMITS.url + ' caracteres.')
  try {
    const url = new URL(text)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error()
    return url.href
  } catch {
    throw new Error('Los enlaces deben comenzar con https:// o http://.')
  }
}

/** La entrega termina 15 minutos después; el final puede caer al día siguiente. */
export function deliveryEndTime(startTime: string): string {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) {
    throw new Error('Selecciona una hora válida para la entrega.')
  }
  const [hours, minutes] = startTime.split(':').map(Number)
  const end = (hours * 60 + minutes + 15) % (24 * 60)
  return String(Math.floor(end / 60)).padStart(2, '0') + ':' + String(end % 60).padStart(2, '0')
}

/** Pocos puntos claros ayudan más al cliente que una lista larga. */
export const MAX_DELIVERY_POINTS = 5
export const TOO_MANY_POINTS = `Puedes registrar hasta ${MAX_DELIVERY_POINTS} puntos de entrega.`

/** Valida los puntos de entrega del formulario y les agrega la hora de fin. Los usan el registro y la edición. */
export function prepareDeliveryPoints(points: DeliveryPointDraft[]) {
  if (points.length > MAX_DELIVERY_POINTS) throw new Error(TOO_MANY_POINTS)
  return points.map(point => {
    const details = optionalText(point.details ?? '', LIMITS.deliveryDetails)
    if (!['Punto público', 'Recolección'].includes(point.type)) throw new Error('Selecciona un tipo de entrega válido.')
    if (!point.days.length || point.days.some(day => !DELIVERY_DAYS.includes(day))) {
      throw new Error('Selecciona los días de cada punto de entrega.')
    }
    return {
      name: requiredText(point.name, 'el lugar de entrega', LIMITS.deliveryPoint),
      type: point.type,
      days: [...new Set(point.days)],
      startTime: point.startTime,
      endTime: deliveryEndTime(point.startTime),
      // Solo si hay texto: así un backend sin el campo todavía acepta los puntos
      ...(details ? { details } : {}),
    }
  })
}

/** Business.delivery a partir de los puntos: "punto_medio" | "recoger" | "domicilio". */
export function deliveryModes(points: { type: string }[], homeDelivery: boolean): string[] {
  return [...new Set([
    ...points.map(point => point.type === 'Punto público' ? 'punto_medio' : 'recoger'),
    ...(homeDelivery ? ['domicilio'] : []),
  ])]
}

/** No usa id de DynamoDB: Amplify lo genera. El sufijo evita colisiones de URL. */
export function registrationSlug(name: string, token: string): string {
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(token)) throw new Error('El identificador del registro no es válido.')
  const base = name.trim().toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/g, '') || 'negocio'
  return base + '-' + token
}

/** Separa los campos públicos de la ubicación y el consentimiento privados. */
export function prepareRegistration(input: RegistrationDraft, token: string, privacyAcceptedAt: string) {
  if (!input.privacyAccepted) throw new Error('Acepta el aviso de privacidad para continuar.')
  if (!Number.isFinite(Date.parse(privacyAcceptedAt))) throw new Error('La fecha de aceptación no es válida.')
  const name = requiredText(input.name, 'el nombre del negocio', LIMITS.businessName)
  const category = requiredText(input.category, 'la categoría', 80)
  if (!/^\d{5}$/.test(input.postalCode.trim())) throw new Error('Escribe un código postal de 5 dígitos.')
  const exact = input.location
  if (!exact || !Number.isFinite(exact.lat) || !Number.isFinite(exact.lng)
    || Math.abs(exact.lat) > 90 || Math.abs(exact.lng) > 180) {
    throw new Error('Busca y confirma la ubicación antes de guardar.')
  }
  const zoneLabel = requiredText(exact.zoneLabel, 'la zona del negocio', 160)
  if (!input.products.length || input.products.length > MAX_SHOWCASE_PRODUCTS) {
    throw new Error('Agrega de 1 a ' + MAX_SHOWCASE_PRODUCTS + ' productos al muestrario.')
  }
  // Quien solo lleva a domicilio no necesita puntos de entrega
  if (!input.deliveryPoints.length && !input.homeDelivery) throw new Error('Agrega un punto de entrega o marca que haces envíos a domicilio.')
  if (input.businessPhoto) validatePhoto(input.businessPhoto)
  const products = prepareShowcaseProducts(input.products)

  const deliveryPoints = prepareDeliveryPoints(input.deliveryPoints)
  const paymentMethods = [...new Set(input.paymentMethods)]
  if (paymentMethods.some(method => !['efectivo', 'transferencia', 'tarjeta'].includes(method))) {
    throw new Error('Selecciona una forma de pago válida.')
  }
  const delivery = deliveryModes(deliveryPoints, input.homeDelivery)
  if (input.hours) {
    for (const [day, intervals] of Object.entries(input.hours)) {
      if (!['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'].includes(day)) throw new Error('El horario contiene un día inválido.')
      for (const interval of intervals) {
        if (interval.length !== 2) throw new Error('El horario no está completo.')
        deliveryEndTime(interval[0])
        deliveryEndTime(interval[1])
        if (interval[1] <= interval[0]) throw new Error('El cierre de atención debe ser posterior a la apertura.')
      }
    }
  }
  const approximate = toPublicLocation(exact)
  return {
    business: {
      name,
      slug: registrationSlug(name, token),
      category,
      description: optionalText(input.description, LIMITS.description),
      whatsapp: contactPhone(input.whatsapp, true)!,
      phone: contactPhone(input.phone, false),
      instagram: optionalText(input.instagram, LIMITS.instagram),
      website: optionalUrl(input.website),
      catalogUrl: optionalUrl(input.catalogUrl),
      postalCode: input.postalCode.trim(),
      tags: input.tags.map(tag => tag.trim()).filter(Boolean).slice(0, 20),
      hours: input.hours ? JSON.stringify(input.hours) : undefined,
      paymentMethods,
      delivery,
      deliveryPoints,
      publicLat: approximate.lat,
      publicLng: approximate.lng,
      zoneLabel,
      verificationStatus: 'NONE' as const,
      showExactLocation: false,
    },
    privateLocation: {
      lat: exact.lat,
      lng: exact.lng,
      addressText: optionalText(exact.addressText, 500),
      privacyAcceptedAt,
    },
    products,
  }
}

export function newProduct(): ProductDraft {
  return { draftId: crypto.randomUUID(), name: '', description: '', presentation: 'Por pieza', price: '' }
}

export function prepareShowcaseProducts(products: ProductDraft[]) {
  if (products.length > MAX_SHOWCASE_PRODUCTS) throw new Error(`Puedes guardar hasta ${MAX_SHOWCASE_PRODUCTS} productos.`)
  if (new Set(products.map(product => product.draftId)).size !== products.length) {
    throw new Error('Hay un producto repetido en el formulario.')
  }
  return products.map(product => {
    if (!/^[a-zA-Z0-9-]+$/.test(product.draftId)) throw new Error('El identificador del producto no es válido.')
    const price = product.price.trim() ? Number(product.price) : undefined
    if (price !== undefined && (!/^\d+(?:\.\d{1,2})?$/.test(product.price.trim()) || !Number.isFinite(price) || price <= 0)) {
      throw new Error('El precio debe ser mayor que cero y tener como máximo dos decimales.')
    }
    if (price !== undefined && price > LIMITS.maxPrice) throw new Error('El precio no puede ser mayor a $' + LIMITS.maxPrice + '.')
    if (product.photo) validatePhoto(product.photo)
    return {
      draftId: product.draftId,
      name: requiredText(product.name, 'el nombre del producto', LIMITS.productName),
      description: optionalText(product.description, LIMITS.productDescription),
      presentation: requiredText(product.presentation, 'la presentación del producto', 80),
      price,
      available: true,
    }
  })
}
