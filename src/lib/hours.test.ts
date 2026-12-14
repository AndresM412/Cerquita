import { describe, expect, it } from 'vitest'
import { formatTime, getOpenStatus, mexicoCityTime, weeklySchedule } from './hours'

// Lunes 14 dic 2026, 15:00 en CDMX (UTC-6) = 21:00 UTC
const mondayAfternoon = new Date('2026-12-14T21:00:00Z')
const weekdays = JSON.stringify({ lun: [['09:00', '20:00']], mar: [['09:00', '20:00']], dom: [] })

describe('hours', () => {
  it('usa la hora de la Ciudad de México', () => {
    expect(mexicoCityTime(mondayAfternoon)).toEqual({ day: 'lun', minutes: 15 * 60 })
  })

  it('dice si está abierto y a qué hora cierra (acepta el JSON como texto)', () => {
    expect(getOpenStatus(weekdays, mondayAfternoon)).toEqual({ open: true, closesAt: '8 pm' })
  })

  it('cerrado: cuándo vuelve a abrir, o null sin horario', () => {
    const mondayNight = new Date('2026-12-15T04:00:00Z') // lunes 22:00 en CDMX
    expect(getOpenStatus(weekdays, mondayNight)).toEqual({ open: false, opensAt: 'mañana 9 am' })
    expect(getOpenStatus(null, mondayAfternoon)).toEqual({ open: false, opensAt: null })
    expect(formatTime('09:30')).toBe('9:30 am')
  })

  it('arma el horario de la semana, con días cerrados, o nada si no hay horario', () => {
    const week = weeklySchedule(weekdays)
    expect(week).toHaveLength(7)
    expect(week[0]).toEqual({ day: 'Lunes', text: '9 am – 8 pm' })
    expect(week[6]).toEqual({ day: 'Domingo', text: 'Cerrado' })
    expect(weeklySchedule('{"lun":[]}')).toEqual([])
  })
})
