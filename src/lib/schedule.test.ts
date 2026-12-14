import { describe, expect, it } from 'vitest'
import { emptySchedule, MAX_SHIFTS, scheduleFromHours, scheduleToHours } from './schedule'

describe('horario con turnos', () => {
  it('guarda varios turnos por día ordenados y omite los días cerrados', () => {
    const schedule = emptySchedule()
    schedule.Lun = [{ opens: '17:00', closes: '21:00' }, { opens: '08:00', closes: '11:00' }]
    expect(scheduleToHours(schedule)).toEqual({ lun: [['08:00', '11:00'], ['17:00', '21:00']] })
    expect(scheduleToHours(emptySchedule())).toBeNull()
  })

  it('rechaza turnos al revés, encimados o de más', () => {
    const backwards = emptySchedule()
    backwards.Mar = [{ opens: '18:00', closes: '09:00' }]
    expect(() => scheduleToHours(backwards)).toThrow('posterior')
    const overlap = emptySchedule()
    overlap.Mié = [{ opens: '08:00', closes: '12:00' }, { opens: '11:00', closes: '14:00' }]
    expect(() => scheduleToHours(overlap)).toThrow('enciman')
    const many = emptySchedule()
    many.Jue = Array.from({ length: MAX_SHIFTS + 1 }, (_, i) => ({ opens: `0${i}:00`, closes: `0${i}:30` }))
    expect(() => scheduleToHours(many)).toThrow(String(MAX_SHIFTS))
  })

  it('lee el horario guardado como texto y descarta lo mal formado', () => {
    const schedule = scheduleFromHours(JSON.stringify({ lun: [['09:00', '14:00'], ['16:00', '20:00']], mar: [['x', '10:00']], dom: [] }))
    expect(schedule.Lun).toEqual([{ opens: '09:00', closes: '14:00' }, { opens: '16:00', closes: '20:00' }])
    expect(schedule.Mar).toEqual([])
    expect(scheduleFromHours(null).Vie).toEqual([])
  })
})
