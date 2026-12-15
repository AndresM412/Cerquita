import { lazy, Suspense, useState } from 'react'
import type { LatLng } from '../lib/geo'
import { formatTime } from '../lib/hours'
import { getLocationConfig, shortPlaceName, type GeocodedPlace } from '../lib/location'
import { DELIVERY_DAYS, deliveryEndTime, LIMITS, type DeliveryDay, type DeliveryPointDraft } from '../lib/registration'
import { Icon } from './Icon'
import { CharCount } from './ShowcaseFields'

// MapLibre pesa: se descarga solo cuando aparece este formulario
const LocationPicker = lazy(() => import('./map/LocationPicker').then((m) => ({ default: m.LocationPicker })))

// Horas cada 15 min, para que llegada y espera se muestren igual ("4:15 pm")
const TIME_OPTIONS = Array.from({ length: 96 }, (_, index) =>
  String(Math.floor(index / 4)).padStart(2, '0') + ':' + String((index % 4) * 15).padStart(2, '0'))

function endLabel(time: string) {
  try {
    const end = deliveryEndTime(time)
    return formatTime(end) + (end < time ? ' (día siguiente)' : '')
  } catch { return 'Selecciona una hora' }
}

/**
 * Agregar o editar un punto de entrega. El lugar se elige en el buscador o en el mapa;
 * las coordenadas no se guardan: solo el nombre del lugar y la info adicional, que son públicos.
 * Para editar otro punto, quien lo usa cambia la `key` y el formulario se vuelve a llenar.
 */
export function DeliveryPointForm({ initial, start, full, idPrefix, onSave, onCancel }: {
  initial: DeliveryPointDraft | null
  start: LatLng | null
  /** Ya hay el máximo de puntos: solo se puede editar */
  full: boolean
  idPrefix: string
  onSave: (point: DeliveryPointDraft) => void
  onCancel?: () => void
}) {
  const editing = !!initial
  const [name, setName] = useState(initial?.name ?? '')
  const [spot, setSpot] = useState<GeocodedPlace | null>(null)
  const [type, setType] = useState<DeliveryPointDraft['type']>(initial?.type ?? 'Punto público')
  const [days, setDays] = useState<DeliveryDay[]>(initial?.days ?? [])
  const [time, setTime] = useState(initial?.startTime ?? '16:00')
  const [details, setDetails] = useState(initial?.details ?? '')
  const [error, setError] = useState('')
  const hasMap = !!getLocationConfig()

  function save() {
    setError('')
    if (!name.trim()) { setError(hasMap ? 'Busca y elige el lugar de entrega.' : 'Escribe el lugar de entrega.'); return }
    if (!days.length) { setError('Elige los días que estás en ese lugar.'); return }
    try { deliveryEndTime(time) } catch (issue) { setError(issue instanceof Error ? issue.message : 'Revisa la hora.'); return }
    onSave({ name: name.trim(), type, days: DELIVERY_DAYS.filter((day) => days.includes(day)), startTime: time, details: details.trim() })
    if (!editing) { setName(''); setSpot(null); setDays([]); setDetails('') }
  }

  const blocked = full && !editing
  return <div className="delivery-point-form">
    {editing && <p className="registration-zone-inline"><Icon name="pencil" size={16} /><span>Editando <strong>{initial.name}</strong></span></p>}

    <span className="seller-field">Lugar de entrega</span>
    {hasMap ? <>
      <Suspense fallback={<p className="seller-help" role="status">Cargando mapa…</p>}>
        <LocationPicker value={spot} start={start} searchLabel="Ubicación de entrega" placeholder="Digita tu ubicación de entrega"
          help="Busca el lugar o mueve el pin en el mapa."
          onChange={(place) => { setSpot(place); setName(shortPlaceName(place.label || place.zoneLabel, LIMITS.deliveryPoint)) }} />
      </Suspense>
      <p className="delivery-point-picked" aria-live="polite">
        <Icon name="pin" size={16} />
        {name ? <span>Lugar elegido: <strong>{name}</strong></span> : <span>Todavía no eliges un lugar.</span>}
      </p>
    </> : <input className="seller-input" id={idPrefix + '-name'} aria-label="Lugar de entrega" maxLength={LIMITS.deliveryPoint}
      value={name} onChange={(e) => setName(e.target.value)} placeholder="Digita tu ubicación de entrega" />}

    <label className="seller-field" htmlFor={idPrefix + '-details'}>Info adicional (opcional)</label>
    <textarea className="seller-textarea" id={idPrefix + '-details'} rows={2} maxLength={LIMITS.deliveryDetails} value={details}
      onChange={(e) => setDetails(e.target.value)} placeholder="Ej. salida norte, frente a la farmacia; llevo una bolsa morada" />
    <CharCount value={details} max={LIMITS.deliveryDetails} />

    <label className="seller-field" htmlFor={idPrefix + '-type'}>Tipo de entrega</label>
    <select className="seller-input" id={idPrefix + '-type'} value={type} onChange={(e) => setType(e.target.value as DeliveryPointDraft['type'])}>
      <option>Punto público</option><option>Recolección</option>
    </select>

    <span className="seller-field">Días que estás ahí</span>
    <div className="seller-days" role="group" aria-label="Días de entrega">
      {DELIVERY_DAYS.map((day) => <button key={day} type="button" aria-pressed={days.includes(day)}
        className={days.includes(day) ? 'seller-day is-selected' : 'seller-day'}
        onClick={() => setDays(days.includes(day) ? days.filter((item) => item !== day) : [...days, day])}>{day}</button>)}
    </div>

    <div className="seller-time-row">
      <div><label className="seller-field" htmlFor={idPrefix + '-time'}>Hora a la que llegas</label>
        <select className="seller-input" id={idPrefix + '-time'} value={time} onChange={(e) => setTime(e.target.value)}>
          {(TIME_OPTIONS.includes(time) ? TIME_OPTIONS : [time, ...TIME_OPTIONS]).map((option) =>
            <option key={option} value={option}>{formatTime(option)}</option>)}
        </select></div>
      <div><span className="seller-field">Esperas hasta</span><output className="seller-input registration-time-output" htmlFor={idPrefix + '-time'}>{endLabel(time)}</output></div>
    </div>

    {error && <p className="seller-error" role="alert">{error}</p>}
    <div className="delivery-point-actions">
      <button type="button" className="seller-add-point" onClick={save} disabled={blocked}>
        <Icon name={editing ? 'check' : 'plus'} size={18} />
        {editing ? 'Guardar cambios del punto' : blocked ? 'Ya tienes el máximo de puntos' : 'Agregar punto de entrega'}
      </button>
      {editing && onCancel && <button type="button" className="seller-btn seller-btn-outline" onClick={onCancel}>Cancelar</button>}
    </div>
  </div>
}
