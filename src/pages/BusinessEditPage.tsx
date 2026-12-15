import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { DeliveryPointForm } from '../components/DeliveryPointForm'
import { PhoneInput } from '../components/PhoneInput'
import { ScheduleEditor } from '../components/ScheduleEditor'
import { SellerAccessLinks } from '../components/SellerAccessLinks'
import { Sk } from '../components/Skeleton'
import { SellerTopbar } from '../components/SellerTopbar'
import { CharCount } from '../components/ShowcaseFields'
import { APP_NAME } from '../config/brand'
import { categoryOptions } from '../data/demo'
import { draftFromBusiness, loadBusinessForEdit, saveBusinessEdit, type BusinessEditDraft } from '../lib/business-edit'
import { usePhotoUrl } from '../hooks/usePhotoUrl'
import { groupedSchedule } from '../lib/hours'
import { instagramInput } from '../lib/input-filters'
import { geocodeAddress, type GeocodedPlace } from '../lib/location'
import { validatePhoto } from '../lib/photos'
import { MAX_SHIFTS, scheduleToHours } from '../lib/schedule'
import { deliveryEndTime, LIMITS, MAX_DELIVERY_POINTS } from '../lib/registration'
import './seller.css'
import './registration.css'

// MapLibre pesa: el mapa se descarga solo al abrir esta vista
const LocationPicker = lazy(() => import('../components/map/LocationPicker').then((m) => ({ default: m.LocationPicker })))

const PAYMENT_OPTIONS = [['efectivo', 'Efectivo'], ['transferencia', 'Transferencia'], ['tarjeta', 'Tarjeta']] as const

type LoadState = { status: 'loading' | 'error' } | { status: 'ready'; draft: BusinessEditDraft; photoKey?: string | null }

/** /vender/editar: toda la información del negocio en una sola vista. El muestrario se edita en el perfil. */
export function BusinessEditPage({ slug }: { slug: string }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    loadBusinessForEdit(slug)
      .then(({ business, privateLocation }) => {
        if (active) setState({ status: 'ready', draft: draftFromBusiness(business, privateLocation), photoKey: business.photoKeys?.[0] })
      })
      .catch(() => { if (active) setState({ status: 'error' }) })
    return () => { active = false }
  }, [slug, attempt])

  if (state.status === 'ready') return <EditForm slug={slug} initial={state.draft} photoKey={state.photoKey} />
  if (state.status === 'loading') return <EditSkeleton />
  return <main className="route-notice">
    <p role="alert">No pudimos cargar tu negocio.</p>
    <button type="button" onClick={() => { setState({ status: 'loading' }); setAttempt((value) => value + 1) }}>Reintentar</button>
    <Link to={`/negocio/${encodeURIComponent(slug)}`}>Volver a mi negocio</Link>
  </main>
}

/** Mientras llega el negocio: la misma barra y las tarjetas del formulario en gris. */
function EditSkeleton() {
  const card = (rows: number) => <section className="sk-form-card">
    <Sk className="sk-title" width="45%" />
    {Array.from({ length: rows }, (_, i) => <div key={i} className="sk-stack">
      <Sk width={i % 2 ? '30%' : '40%'} />
      <Sk className="sk-block" />
    </div>)}
  </section>
  return <div className="seller-page registration-page" role="status" aria-label="Cargando tu negocio…">
    <SellerTopbar eyebrow="Tu negocio" title="Editar información" end={<SellerAccessLinks className="edit-topbar-actions" signOutOnly />} />
    <main className="seller-main" aria-hidden="true">
      <div className="edit-grid">{card(3)}{card(2)}{card(2)}{card(3)}</div>
    </main>
  </div>
}

/** Resumen de lo que verá el cliente en el perfil, para revisar antes de guardar. */
function scheduleSummary({ schedule, paymentMethods }: BusinessEditDraft): string {
  const payments = PAYMENT_OPTIONS.filter(([value]) => paymentMethods.includes(value)).map(([, label]) => label)
  let groups: { days: string; text: string }[] = []
  try { groups = groupedSchedule(scheduleToHours(schedule)).filter((group) => group.text !== 'Cerrado') } catch { /* horario a medio llenar */ }
  const hours = groups.length ? groups.map((group) => group.days + ' ' + group.text).join(' · ') : 'Sin horario de atención'
  return hours + ' · ' + (payments.length ? payments.join(', ') : 'Sin formas de pago')
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

function EditForm({ slug, initial, photoKey }: { slug: string; initial: BusinessEditDraft; photoKey?: string | null }) {
  const navigate = useNavigate()
  const profileUrl = `/negocio/${encodeURIComponent(slug)}`
  const [draft, setDraft] = useState(initial)
  const set = (patch: Partial<BusinessEditDraft>) => setDraft((current) => ({ ...current, ...patch }))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)
  const [lookingUp, setLookingUp] = useState(false)
  const lookupVersion = useRef(0)
  /** Punto que se está editando en el formulario, o null para agregar uno nuevo */
  const [editingPoint, setEditingPoint] = useState<number | null>(null)

  const pointsFull = draft.points.length >= MAX_DELIVERY_POINTS
  const categories: string[] = categoryOptions.map(([label]) => label)
  const customCategory = draft.category && !categories.includes(draft.category) ? draft.category : null

  // Cambiar código postal o dirección obliga a volver a buscar la zona
  function changeLocationField(patch: Partial<BusinessEditDraft>) {
    lookupVersion.current += 1
    setLookingUp(false)
    set({ ...patch, location: null, locationChanged: true })
  }

  // Elegido en el mapa o en el buscador: ya trae punto, colonia y, casi siempre, código postal
  function pickPlace(place: GeocodedPlace) {
    lookupVersion.current += 1
    setLookingUp(false)
    setError('')
    setDraft((current) => ({
      ...current,
      location: { lat: place.lat, lng: place.lng, zoneLabel: place.zoneLabel },
      locationChanged: true,
      postalCode: place.postalCode ?? current.postalCode,
      address: place.label || current.address,
    }))
  }

  async function lookupLocation() {
    setError('')
    if (!/^\d{5}$/.test(draft.postalCode)) { setError('Escribe un código postal de 5 dígitos.'); return }
    const request = ++lookupVersion.current
    setLookingUp(true)
    try {
      const query = [draft.address.trim(), draft.postalCode, 'México'].filter(Boolean).join(', ')
      const found = await geocodeAddress(query)
      if (request !== lookupVersion.current) return
      if (!found) { setError('No encontramos esa ubicación. Revisa el código postal o agrega una referencia privada.'); return }
      set({ location: { lat: found.lat, lng: found.lng, zoneLabel: found.zoneLabel }, locationChanged: true })
    } catch (issue) {
      if (request === lookupVersion.current) setError(issue instanceof Error ? issue.message : 'No pudimos buscar la zona. Vuelve a intentarlo.')
    } finally {
      if (request === lookupVersion.current) setLookingUp(false)
    }
  }

  function endLabel(time: string) {
    try {
      const end = deliveryEndTime(time)
      return end + (end < time ? ' (día siguiente)' : '')
    } catch { return 'Selecciona una hora' }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingRef.current) return
    setError('')
    if (draft.locationChanged && !draft.location) { setError('Pulsa «Buscar mi zona» para confirmar tu nueva ubicación.'); return }
    savingRef.current = true
    setSaving(true)
    try {
      await saveBusinessEdit(slug, draft)
      navigate(profileUrl, { replace: true })
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'No pudimos guardar los cambios. Intenta de nuevo.')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  return <div className="seller-page registration-page">
    <SellerTopbar eyebrow="Tu negocio" title="Editar información" end={<SellerAccessLinks className="edit-topbar-actions" signOutOnly />} />

    <form onSubmit={(event) => { void submit(event) }}>
      <fieldset className="registration-fields" disabled={saving}>
        <main className="seller-main">
          {/* Filas de dos tarjetas con la misma altura; zona y puntos ocupan todo el ancho */}
          <div className="edit-grid">
              <section className="seller-card">
                <h1>Tu negocio</h1>
                <label className="seller-field" htmlFor="edit-name">Nombre del negocio</label>
                <input className="seller-input" id="edit-name" required maxLength={LIMITS.businessName} value={draft.name} onChange={(e) => set({ name: e.target.value })} />
                <CharCount value={draft.name} max={LIMITS.businessName} />
                <label className="seller-field" htmlFor="edit-description">Descripción corta (opcional)</label>
                <textarea className="seller-textarea" id="edit-description" rows={3} maxLength={LIMITS.description} value={draft.description} onChange={(e) => set({ description: e.target.value })} />
                <CharCount value={draft.description} max={LIMITS.description} />
                <span className="seller-field">Categoría principal</span>
                <div className="seller-categories" role="radiogroup" aria-label="Categoría del negocio">
                  {customCategory && <button type="button" role="radio" aria-checked className="seller-category is-selected">{customCategory}</button>}
                  {categoryOptions.map(([label, icon]) => (
                    <button key={label} type="button" role="radio" aria-checked={draft.category === label}
                      className={draft.category === label ? 'seller-category is-selected' : 'seller-category'} onClick={() => set({ category: label })}>
                      <Icon name={icon as IconName} size={18} />{label}
                    </button>
                  ))}
                </div>
                <label className="seller-field" htmlFor="edit-tags">Palabras para encontrarte (opcional)</label>
                <input className="seller-input" id="edit-tags" maxLength={LIMITS.tags} value={draft.tags} onChange={(e) => set({ tags: e.target.value })} placeholder="Tamales, desayunos, pedidos" />
              </section>

              <section className="seller-card">
                <h2>Cómo pueden contactarte</h2>
                <label className="seller-field" htmlFor="edit-whatsapp">WhatsApp</label>
                <PhoneInput id="edit-whatsapp" required describedBy="edit-whatsapp-help" value={draft.whatsapp} onChange={(whatsapp) => set({ whatsapp })} />
                <p className="seller-help" id="edit-whatsapp-help">Obligatorio: es como tus clientes te escriben. 10 dígitos, números de México.</p>
                <label className="seller-field" htmlFor="edit-phone">Teléfono adicional (opcional)</label>
                <PhoneInput id="edit-phone" value={draft.phone} onChange={(phone) => set({ phone })} />
                <label className="seller-field" htmlFor="edit-instagram">Instagram (opcional)</label>
                <input className="seller-input" id="edit-instagram" maxLength={LIMITS.instagram} value={draft.instagram} onChange={(e) => set({ instagram: instagramInput(e.target.value) })} placeholder="@tu.negocio" />
                <label className="seller-field" htmlFor="edit-website">Página web (opcional)</label>
                <input className="seller-input" id="edit-website" type="url" maxLength={LIMITS.url} value={draft.website} onChange={(e) => set({ website: e.target.value })} placeholder="https://" />
                <label className="seller-field" htmlFor="edit-catalog">Enlace al catálogo completo (opcional)</label>
                <input className="seller-input" id="edit-catalog" type="url" maxLength={LIMITS.url} value={draft.catalogUrl} onChange={(e) => set({ catalogUrl: e.target.value })} placeholder="https://" />
              </section>

              <section className="seller-card edit-wide">
                <h2>Pagos, horario y envíos</h2>
                <p className="seller-card-lead">Cuéntale a tus clientes cómo pueden pagarte, a qué horas les contestas y si les llevas el pedido a su casa. Todo es opcional.</p>
                <div className="edit-split">
                <div className="edit-card-flex">
                <span className="seller-field">¿Cómo te pueden pagar?</span>
                <div className="registration-checkboxes">
                  {PAYMENT_OPTIONS.map(([value, label]) => <label key={value}>
                    <input type="checkbox" checked={draft.paymentMethods.includes(value)} onChange={() => set({ paymentMethods: toggle(draft.paymentMethods, value) })} />{label}
                  </label>)}
                </div>
                <span className="seller-field">¿Llevas pedidos a domicilio?</span>
                <label className="registration-check"><input type="checkbox" checked={draft.homeDelivery} onChange={(e) => set({ homeDelivery: e.target.checked })} />Sí, llevo pedidos a la casa de mis clientes</label>
                <p className="seller-help">El costo del envío y la dirección los acuerdas con cada cliente por WhatsApp.</p>
                <p className="registration-zone-inline edit-card-foot" aria-live="polite">
                  <Icon name="clock" size={18} />
                  <span>Así lo verán tus clientes: {scheduleSummary(draft)}</span>
                </p>
                </div>
                <div>
                  <span className="seller-field">¿A qué horas atiendes?</span>
                  <p className="seller-help">Los días y horas en que contestas mensajes y tomas pedidos. Con esto tu perfil muestra «Abierto» o «Cerrado». Si un día trabajas en dos horarios, por ejemplo en la mañana y en la tarde, usa «Agregar turno». Hasta {MAX_SHIFTS} turnos por día.</p>
                  <ScheduleEditor idPrefix="edit-hours" value={draft.schedule} onChange={(schedule) => set({ schedule })} />
                </div>
                </div>
              </section>

              <section className="seller-card edit-wide">
                <h2>Tu zona</h2>
                <p className="seller-card-lead">Marca dónde está tu negocio. En el directorio solo se muestra una zona aproximada, nunca tu dirección.</p>
                <div className="edit-split">
                <div>
                <label className="seller-field" htmlFor="edit-postal">Código postal</label>
                <input className="seller-input" id="edit-postal" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} value={draft.postalCode}
                  onChange={(e) => changeLocationField({ postalCode: e.target.value.replace(/\D/g, '').slice(0, 5) })} placeholder="Ej. 03020" />
                <label className="seller-field" htmlFor="edit-address">Dirección o referencia privada (opcional)</label>
                <textarea className="seller-textarea" id="edit-address" rows={2} maxLength={500} value={draft.address}
                  onChange={(e) => changeLocationField({ address: e.target.value })} />
                <p className="seller-help">Solo tu cuenta puede ver esta dirección.</p>
                <div className="edit-zone-row" aria-live="polite">
                  <p className="registration-zone-inline">
                    <Icon name="pin" size={18} />
                    {draft.location?.zoneLabel ? <span>Zona pública: <strong>{draft.location.zoneLabel}</strong></span>
                      : draft.locationChanged ? <span>Confirma tu nueva zona.</span>
                        : <span>Sin zona guardada.</span>}
                  </p>
                  {draft.locationChanged && <button type="button" className="seller-btn seller-btn-primary seller-btn-small" disabled={lookingUp}
                    onClick={() => { void lookupLocation() }}>{lookingUp ? 'Buscando zona…' : 'Buscar mi zona'}</button>}
                </div>
                </div>
                <Suspense fallback={<p className="seller-help" role="status">Cargando mapa…</p>}>
                  <LocationPicker value={draft.location} onChange={pickPlace} />
                </Suspense>
                </div>
              </section>

              <EditPhotoCard file={draft.photo} existingPath={photoKey} name={draft.name} description={draft.description}
                category={draft.category} onChange={(photo) => set({ photo })} />

              <section className="seller-card edit-wide">
                <h2>Puntos de entrega</h2>
                <p className="seller-card-lead">Lugares públicos donde quedas con tus clientes para entregar en persona, como la salida de un metro o un parque. Aparecen en tu perfil, así que no pongas tu casa ni tu dirección. Hasta {MAX_DELIVERY_POINTS}.</p>
                <div className="edit-split">
                  <DeliveryPointForm key={editingPoint ?? 'nuevo'} idPrefix="edit-point" start={draft.location}
                    initial={editingPoint === null ? null : draft.points[editingPoint]} full={pointsFull}
                    onCancel={() => setEditingPoint(null)}
                    onSave={(point) => {
                      setDraft((current) => ({ ...current, points: editingPoint === null ? [...current.points, point] : current.points.map((item, i) => i === editingPoint ? point : item) }))
                      setEditingPoint(null)
                    }} />

                  <div className="edit-panel">
                    <div className="seller-preview-head">
                      <span>Tus puntos</span>
                      <span className="seller-chip seller-chip-purple">{draft.points.length} de {MAX_DELIVERY_POINTS}</span>
                    </div>
                    {draft.points.length === 0 ? <div className="edit-panel-empty">
                      <Icon name="pin" size={24} />
                      <span>Todavía no tienes puntos de entrega. Si solo llevas pedidos a domicilio, puedes dejarlo vacío.</span>
                    </div> : <ul className="edit-point-list">{draft.points.map((point, index) => (
                      <li key={point.name + '-' + index} className={editingPoint === index ? 'is-editing' : undefined}>
                        <div>
                          <strong>{point.name}</strong>
                          <span>{point.type} · {point.days.join(', ')} · {point.startTime} a {endLabel(point.startTime)}</span>
                          {point.details && <span>{point.details}</span>}
                        </div>
                        <div className="edit-point-actions">
                          <button type="button" className="seller-btn seller-btn-outline seller-btn-small" aria-pressed={editingPoint === index}
                            onClick={() => setEditingPoint(editingPoint === index ? null : index)} aria-label={'Editar punto ' + point.name}>Editar</button>
                          <button type="button" className="seller-btn seller-btn-outline seller-btn-small" aria-label={'Quitar punto ' + point.name}
                            onClick={() => { set({ points: draft.points.filter((_, itemIndex) => itemIndex !== index) }); setEditingPoint(null) }}>Quitar</button>
                        </div>
                      </li>
                    ))}</ul>}
                  </div>
                </div>
              </section>
          </div>
        </main>

        <footer className="seller-footer">
          <div className="seller-footer-inner">
            <Link className="seller-btn seller-btn-outline" to={profileUrl}>Cancelar</Link>
            <button type="submit" className="seller-btn seller-btn-primary" disabled={saving || lookingUp} aria-busy={saving}>{saving ? 'Guardando…' : 'Guardar cambios'}</button>
          </div>
          {error && <p className="seller-footer-error" role="alert">{error}</p>}
        </footer>
      </fieldset>
    </form>
  </div>
}

/** Foto del negocio y cómo se ve tu tarjeta en el directorio, igual que en el registro. */
function EditPhotoCard({ file, existingPath, name, description, category, onChange }: {
  file?: File; existingPath?: string | null; name: string; description: string; category: string
  onChange: (file: File | undefined) => void
}) {
  const existing = usePhotoUrl(existingPath)
  const thumbnail = useRef<HTMLImageElement>(null)
  const preview = useRef<HTMLImageElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const categoryIcon = categoryOptions.find(([label]) => label === category)?.[1] as IconName | undefined

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    const images = [thumbnail.current, preview.current]
    images.forEach((image) => { if (image) image.src = url })
    return () => {
      images.forEach((image) => image?.removeAttribute('src'))
      URL.revokeObjectURL(url)
    }
  }, [file])

  return <section className="seller-card edit-wide" aria-labelledby="edit-photo-title">
    <h2 id="edit-photo-title">Foto del negocio</h2>
    <p className="seller-card-lead">Tu logotipo o una foto de tus productos. Recomendamos una imagen cuadrada.</p>
    <div className="edit-split">
      <div className="seller-photo-row registration-business-photo">
        {file ? <img ref={thumbnail} className="seller-photo-thumb" alt="Foto nueva del negocio" />
          : existing ? <img src={existing} className="seller-photo-thumb" alt="Foto actual del negocio" />
            : <div className="seller-photo-thumb registration-photo-placeholder"><Icon name="camera" size={24} /></div>}
        <div className="seller-photo-info">
          <strong>{file ? 'Foto nueva (se guarda al guardar cambios)' : existingPath ? 'Foto actual' : 'Sin foto todavía'}</strong>
          <span id="edit-photo-help">JPG, PNG o WebP, máximo 5 MB. La foto será pública en tu negocio.</span>
          <div className="registration-photo-actions">
            <label className="seller-btn seller-btn-outline seller-btn-small registration-photo-picker">
              <Icon name="camera" size={16} /> {file || existingPath ? 'Cambiar foto' : 'Elegir foto'}
              <input ref={input} type="file" className="visually-hidden" accept="image/jpeg,image/png,image/webp"
                aria-describedby="edit-photo-help" onChange={(event) => {
                  const selected = event.currentTarget.files?.[0]
                  event.currentTarget.value = ''
                  if (!selected) return
                  try { validatePhoto(selected); setError(''); onChange(selected) }
                  catch (issue) { setError(issue instanceof Error ? issue.message : 'No pudimos abrir esa foto.') }
                }} />
            </label>
            {file && <button type="button" className="seller-btn seller-btn-outline seller-btn-small" onClick={() => {
              onChange(undefined); setError(''); input.current?.focus()
            }}>{existingPath ? 'Conservar foto actual' : 'Quitar foto'}</button>}
          </div>
          {error && <p className="seller-error" role="alert">{error}</p>}
        </div>
      </div>

      <div className="edit-panel">
        <div className="seller-preview-head">
          <span>Vista previa en {APP_NAME}</span>
          <span className="seller-chip seller-chip-green">Así te ven</span>
        </div>
        <div className="seller-preview-row registration-business-preview">
          {file ? <img ref={preview} alt="" /> : existing ? <img src={existing} alt="" /> : <div className="registration-photo-placeholder registration-preview-placeholder"><Icon name="storefront" size={22} /></div>}
          <div>
            <strong className="seller-preview-name">{name.trim() || 'Nombre de tu negocio'}</strong>
            {category && <span className="seller-preview-category">{categoryIcon && <Icon name={categoryIcon} size={14} />}{category}</span>}
            <p>{description.trim() || 'Aquí aparecerá la descripción de tu negocio.'}</p>
          </div>
        </div>
      </div>
    </div>
  </section>
}
