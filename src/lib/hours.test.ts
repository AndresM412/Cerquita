import { describe, expect, it } from 'vitest'
import { formatTime, getOpenStatus, groupedSchedule, mexicoCityTime, weeklySchedule } from './hours'

describe('groupedSchedule', () => {
  it('junta los días con el mismo horario y escribe los seguidos como rango', () => {
    const hours = { lun: [['09:00', '14:00']], mar: [['09:00', '14:00']], mie: [['09:00', '14:00']], vie: [['09:00', '14:00']], sab: [['10:00', '14:00'], ['16:00', '20:00']] }
    expect(groupedSchedule(JSON.stringify(hours))).toEqual([
      { days: 'Lun a Mié, Vie', text: '9 am – 2 pm' },
      { days: 'Sáb', text: '10 am – 2 pm, 4 pm – 8 pm' },
      { days: 'Jue, Dom', text: 'Cerrado' },
    ])
  })

  it('no inventa horario si no hay y junta dos días sin rango', () => {
    expect(groupedSchedule(null)).toEqual([])
    expect(groupedSchedule({ lun: [['08:00', '12:00']], mar: [['08:00', '12:00']] })[0]).toEqual({ days: 'Lun, Mar', text: '8 am – 12 pm' })
  })
})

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
