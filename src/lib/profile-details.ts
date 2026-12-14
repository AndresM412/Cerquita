import { formatTime } from './hours'

/** Textos en español para el perfil público. */

const PAYMENT_LABELS: Record<string, string> = { efectivo: 'efectivo', transferencia: 'transferencia', tarjeta: 'tarjeta' }
const DELIVERY_LABELS: Record<string, string> = {
  recoger: 'recoger en punto acordado',
  punto_medio: 'entrega en punto medio',
  domicilio: 'envío a domicilio',
}

/** ["a", "b", "c"] → "a, b y c" */
function joinSpanish(items: string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`
}

function capitalize(text: string): string {
  return text ? text[0].toUpperCase() + text.slice(1) : text
}

function labelList(values: (string | null)[] | null | undefined, labels: Record<string, string>): string | null {
  const known = [...new Set((values ?? []).filter((value): value is string => !!value && value in labels))]
  return known.length ? capitalize(joinSpanish(known.map((value) => labels[value]))) : null
}

/** ["efectivo", "tarjeta"] → "Efectivo y tarjeta"; null si no hay ninguna válida. */
export function paymentText(methods: (string | null)[] | null | undefined): string | null {
  return labelList(methods, PAYMENT_LABELS)
}

/** ["domicilio", "punto_medio"] → "Envío a domicilio y entrega en punto medio". */
export function deliveryText(delivery: (string | null)[] | null | undefined): string | null {
  return labelList(delivery, DELIVERY_LABELS)
}

export type PublicDeliveryPoint = {
  name: string
  type: string
  days?: (string | null)[] | null
  startTime?: string | null
  endTime?: string | null
}

/** { days: ['Mar','Jue'], startTime: '16:00', endTime: '16:15' } → "Mar y Jue · 4 pm – 4:15 pm" */
export function deliveryPointSchedule(point: PublicDeliveryPoint): string {
  const days = joinSpanish((point.days ?? []).filter((day): day is string => !!day))
  const valid = (time?: string | null) => !!time && /^\d{2}:\d{2}$/.test(time)
  const time = valid(point.startTime)
    ? valid(point.endTime) ? `${formatTime(point.startTime!)} – ${formatTime(point.endTime!)}` : formatTime(point.startTime!)
    : ''
  return [days, time].filter(Boolean).join(' · ')
}
