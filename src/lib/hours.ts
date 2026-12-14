/**
 * Horarios de los negocios: "¿abierto ahora?" y "cierra a las 8 pm".
 * Siempre en hora de la Ciudad de México, sin importar dónde esté quien mira la página.
 *
 * Formato guardado en Business.hours: { lun: [["09:00","18:00"]], ..., dom: [] }
 */

export const DAYS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'] as const
export type Day = (typeof DAYS)[number]
export type Hours = Partial<Record<Day, [string, string][]>>

export type OpenStatus = {
  open: boolean
  /** Si está abierto: "8 pm" */
  closesAt?: string
  /** Si está cerrado: "9 am", "mañana 9 am", "sab 10 am" o null si no tiene horario */
  opensAt?: string | null
}

const TIME_ZONE = 'America/Mexico_City'

/** AppSync regresa los campos JSON como texto; también acepta el objeto ya leído. */
export function parseHours(value: unknown): Hours | null {
  let data = value
  if (typeof value === 'string') {
    try {
      data = JSON.parse(value)
    } catch {
      return null
    }
  }
  return data && typeof data === 'object' ? (data as Hours) : null
}

/** Día (lun…dom) y minuto del día en CDMX. */
export function mexicoCityTime(date: Date): { day: Day; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(get('weekday'))
  return { day: DAYS[weekday < 0 ? 0 : weekday], minutes: Number(get('hour')) * 60 + Number(get('minute')) }
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + (m || 0)
}

/** "20:00" → "8 pm", "09:30" → "9:30 am" */
export function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number)
  const suffix = h >= 12 && h < 24 ? 'pm' : 'am'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return m ? `${hour12}:${String(m).padStart(2, '0')} ${suffix}` : `${hour12} ${suffix}`
}

const DAY_NAMES: Record<Day, string> = {
  lun: 'Lunes', mar: 'Martes', mie: 'Miércoles', jue: 'Jueves', vie: 'Viernes', sab: 'Sábado', dom: 'Domingo',
}

/** Horario de la semana para mostrarlo: [{ day: 'Lunes', text: '9 am – 6 pm' }]. Vacío si no hay horario. */
export function weeklySchedule(rawHours: unknown): { day: string; text: string }[] {
  const hours = parseHours(rawHours)
  if (!hours || !DAYS.some((day) => hours[day]?.length)) return []
  return DAYS.map((day) => {
    const ranges = hours[day] ?? []
    return {
      day: DAY_NAMES[day],
      text: ranges.length ? ranges.map(([start, end]) => `${formatTime(start)} – ${formatTime(end)}`).join(', ') : 'Cerrado',
    }
  })
}

const SHORT_DAYS: Record<Day, string> = {
  lun: 'Lun', mar: 'Mar', mie: 'Mié', jue: 'Jue', vie: 'Vie', sab: 'Sáb', dom: 'Dom',
}

/**
 * Horario agrupado para leerlo rápido: los días con el mismo horario van juntos.
 * [{ days: 'Lun a Mié, Vie', text: '9 am – 2 pm' }, { days: 'Jue, Dom', text: 'Cerrado' }]
 * Tres o más días seguidos se escriben como rango; los cerrados van al final. Vacío si no hay horario.
 */
export function groupedSchedule(rawHours: unknown): { days: string; text: string }[] {
  const week = weeklySchedule(rawHours)
  if (!week.length) return []
  const groups = new Map<string, number[]>()
  week.forEach(({ text }, index) => groups.set(text, [...(groups.get(text) ?? []), index]))
  const rows = [...groups].map(([text, indexes]) => ({ text, indexes }))
  rows.sort((a, b) => Number(a.text === 'Cerrado') - Number(b.text === 'Cerrado') || a.indexes[0] - b.indexes[0])
  return rows.map(({ text, indexes }) => ({ days: dayRuns(indexes), text }))
}

function dayRuns(indexes: number[]): string {
  const runs: number[][] = []
  for (const index of indexes) {
    const last = runs[runs.length - 1]
    if (last && index === last[last.length - 1] + 1) last.push(index)
    else runs.push([index])
  }
  return runs.map((run) => run.length >= 3
    ? SHORT_DAYS[DAYS[run[0]]] + ' a ' + SHORT_DAYS[DAYS[run[run.length - 1]]]
    : run.map((index) => SHORT_DAYS[DAYS[index]]).join(', ')).join(', ')
}

/** ¿Está abierto en este momento? y cuándo cierra o abre. */
export function getOpenStatus(rawHours: unknown, now: Date = new Date()): OpenStatus {
  const hours = parseHours(rawHours)
  if (!hours) return { open: false, opensAt: null }
  const { day, minutes } = mexicoCityTime(now)
  const today = hours[day] ?? []

  for (const [start, end] of today) {
    if (minutes >= toMinutes(start) && minutes < toMinutes(end)) {
      return { open: true, closesAt: formatTime(end) }
    }
  }

  const later = today.find(([start]) => toMinutes(start) > minutes)
  if (later) return { open: false, opensAt: formatTime(later[0]) }

  // Buscar el siguiente día con horario
  const index = DAYS.indexOf(day)
  for (let offset = 1; offset <= 7; offset++) {
    const next = DAYS[(index + offset) % 7]
    const first = hours[next]?.[0]
    if (first) return { open: false, opensAt: `${offset === 1 ? 'mañana' : next} ${formatTime(first[0])}` }
  }
  return { open: false, opensAt: null }
}
