import { DELIVERY_DAYS, type DeliveryDay } from '../lib/registration'
import { DEFAULT_SHIFT, MAX_SHIFTS, type Shift, type WeekSchedule } from '../lib/schedule'
import { Icon } from './Icon'

/** Horario de atención: cada día se abre o se cierra y puede tener hasta MAX_SHIFTS turnos. */
export function ScheduleEditor({ value, onChange, idPrefix }: { value: WeekSchedule; onChange: (next: WeekSchedule) => void; idPrefix: string }) {
  const setDay = (day: DeliveryDay, shifts: Shift[]) => onChange({ ...value, [day]: shifts })
  const firstOpen = DELIVERY_DAYS.find((day) => value[day].length > 0)

  return <div className="schedule-editor">
    {DELIVERY_DAYS.map((day) => {
      const shifts = value[day]
      const open = shifts.length > 0
      return <div key={day} className={open ? 'schedule-day is-open' : 'schedule-day'}>
        <button type="button" className={open ? 'seller-day is-selected' : 'seller-day'} aria-pressed={open}
          aria-label={`${day}: ${open ? 'abierto' : 'cerrado'}`}
          onClick={() => setDay(day, open ? [] : [{ ...(shifts[0] ?? (firstOpen ? value[firstOpen][0] : DEFAULT_SHIFT)) }])}>{day}</button>
        {!open ? <span className="schedule-closed">Cerrado</span> : <div className="schedule-shifts">
          {shifts.map((shift, index) => <div key={index} className="schedule-shift">
            <input className="seller-input" type="time" required aria-label={`${day}, turno ${index + 1}: abres a las`} id={`${idPrefix}-${day}-${index}-opens`}
              value={shift.opens} onChange={(e) => setDay(day, shifts.map((item, i) => i === index ? { ...item, opens: e.target.value } : item))} />
            <span aria-hidden="true">a</span>
            <input className="seller-input" type="time" required aria-label={`${day}, turno ${index + 1}: cierras a las`}
              value={shift.closes} onChange={(e) => setDay(day, shifts.map((item, i) => i === index ? { ...item, closes: e.target.value } : item))} />
            {shifts.length > 1 && <button type="button" className="schedule-icon-btn" aria-label={`Quitar turno ${index + 1} del ${day}`}
              onClick={() => setDay(day, shifts.filter((_, i) => i !== index))}><Icon name="x" size={16} /></button>}
          </div>)}
          {shifts.length < MAX_SHIFTS && <button type="button" className="schedule-add"
            onClick={() => setDay(day, [...shifts, { opens: shifts[shifts.length - 1].closes, closes: '23:00' }])}>
            <Icon name="plus" size={14} />Agregar turno</button>}
        </div>}
      </div>
    })}
    {firstOpen && <button type="button" className="seller-btn seller-btn-outline seller-btn-small schedule-copy"
      onClick={() => onChange(Object.fromEntries(DELIVERY_DAYS.map((day) => [day, value[day].length ? value[firstOpen].map((s) => ({ ...s })) : []])) as unknown as WeekSchedule)}>
      Usar el horario del {firstOpen} en todos los días abiertos
    </button>}
  </div>
}
