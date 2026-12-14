/**
 * Horario de atención semanal con varios turnos por día (ej. lunes 8–11 am y 5–9 pm).
 * Lo usan el registro y la edición; se guarda en Business.hours con el formato de hours.ts:
 * { lun: [["08:00","11:00"],["17:00","21:00"]], ..., dom: [] }
 */
import { parseHours } from './hours'
import { DELIVERY_DAYS, type DeliveryDay } from './registration'

/** Turnos por día: suficientes para mañana, tarde y noche */
export const MAX_SHIFTS = 3

export type Shift = { opens: string; closes: string }
export type WeekSchedule = Record<DeliveryDay, Shift[]>

const DAY_KEYS: Record<DeliveryDay, string> = {
  Lun: 'lun', Mar: 'mar', Mié: 'mie', Jue: 'jue', Vie: 'vie', Sáb: 'sab', Dom: 'dom',
}
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

export function emptySchedule(): WeekSchedule {
  return Object.fromEntries(DELIVERY_DAYS.map((day) => [day, []])) as unknown as WeekSchedule
}

export const DEFAULT_SHIFT: Shift = { opens: '09:00', closes: '18:00' }

/** Business.hours guardado → horario editable. Ignora turnos mal formados. */
export function scheduleFromHours(raw: unknown): WeekSchedule {
  const hours = (parseHours(raw) ?? {}) as Record<string, unknown>
  const schedule = emptySchedule()
  for (const day of DELIVERY_DAYS) {
    const intervals = hours[DAY_KEYS[day]]
    if (!Array.isArray(intervals)) continue
    schedule[day] = intervals
      .filter((item): item is [string, string] => Array.isArray(item) && TIME.test(String(item[0])) && TIME.test(String(item[1])))
      .slice(0, MAX_SHIFTS)
      .map(([opens, closes]) => ({ opens, closes }))
  }
  return schedule
}

/**
 * Horario editable → Business.hours. null si no abre ningún día.
 * Cada turno debe cerrar después de abrir y no encimarse con otro del mismo día.
 */
export function scheduleToHours(schedule: WeekSchedule): Record<string, [string, string][]> | null {
  const result: Record<string, [string, string][]> = {}
  for (const day of DELIVERY_DAYS) {
    const shifts = schedule[day] ?? []
    if (!shifts.length) continue
    if (shifts.length > MAX_SHIFTS) throw new Error(`Puedes poner hasta ${MAX_SHIFTS} turnos por día.`)
    const sorted = [...shifts].sort((a, b) => a.opens.localeCompare(b.opens))
    sorted.forEach((shift, index) => {
      if (!TIME.test(shift.opens) || !TIME.test(shift.closes)) throw new Error(`Revisa las horas del ${day}.`)
      if (shift.closes <= shift.opens) throw new Error(`El ${day}: la hora de cierre debe ser posterior a la apertura.`)
      if (index > 0 && shift.opens < sorted[index - 1].closes) throw new Error(`El ${day} tiene turnos que se enciman.`)
    })
    result[DAY_KEYS[day]] = sorted.map((shift) => [shift.opens, shift.closes])
  }
  return Object.keys(result).length ? result : null
}
