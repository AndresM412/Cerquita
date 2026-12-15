import { lazy, Suspense, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { categoryOptions } from '../data/demo'
import { geocodeAddress, type GeocodedPlace } from '../lib/location'
import { RegistrationProductDetails, RegistrationProductPhoto, RegistrationProductPrice } from '../components/RegistrationProductFields'
import { RegistrationProductPreview } from '../components/RegistrationProductPreview'
import { BusinessPhotoPreview } from '../components/BusinessPhotoPreview'
import { MAX_SHOWCASE_PRODUCTS } from '../lib/showcase'
import { emptySchedule, MAX_SHIFTS, scheduleToHours, type WeekSchedule } from '../lib/schedule'
import { ScheduleEditor } from '../components/ScheduleEditor'
import { DeliveryPointForm } from '../components/DeliveryPointForm'
import { PhoneInput } from '../components/PhoneInput'
import { SellerTopbar } from '../components/SellerTopbar'
import { groupedSchedule } from '../lib/hours'
import { digitsOnly, instagramInput } from '../lib/input-filters'
import {
  contactPhone, deliveryEndTime, LIMITS, MAX_DELIVERY_POINTS, newProduct,
  type DeliveryPointDraft, type ProductDraft, type RegistrationDraft,
} from '../lib/registration'
import {
  createRegistrationProgress, saveRegistration, type RegistrationResult,
} from '../lib/registration-save'
import './seller.css'
import './registration.css'

// MapLibre pesa: el mapa se descarga solo al llegar al paso de la zona
const LocationPicker = lazy(() => import('../components/map/LocationPicker').then((m) => ({ default: m.LocationPicker })))

const TITLES = ['Tu negocio', 'Tu ubicación', 'Tu muestrario', 'Puntos de entrega']
const PAYMENT_OPTIONS = [
  ['efectivo', 'Efectivo'], ['transferencia', 'Transferencia'], ['tarjeta', 'Tarjeta'],
] as const

/** Resumen de horario y pagos como lo verán tus clientes (igual que en la vista de editar). */
function scheduleSummary(schedule: WeekSchedule, paymentMethods: string[]): string {
  const payments = PAYMENT_OPTIONS.filter(([value]) => paymentMethods.includes(value)).map(([, label]) => label)
  let groups: { days: string; text: string }[] = []
  try { groups = groupedSchedule(scheduleToHours(schedule)).filter((group) => group.text !== 'Cerrado') } catch { /* horario a medio llenar */ }
  const hours = groups.length ? groups.map((group) => group.days + ' ' + group.text).join(' · ') : 'Sin horario de atención'
  return hours + ' · ' + (payments.length ? payments.join(', ') : 'Sin formas de pago')
}

export function SellerOnboarding() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [step, setStep] = useState(() => {
    const parsed = Number(params.get('paso'))
    return Number.isInteger(parsed) && parsed >= 1 && parsed <= 4 ? parsed : 1
  })
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [phone, setPhone] = useState('')
  const [instagram, setInstagram] = useState('')
  const [website, setWebsite] = useState('')
  const [catalogUrl, setCatalogUrl] = useState('')
  const [tags, setTags] = useState('')
  const [businessPhoto, setBusinessPhoto] = useState<File>()
  const [paymentMethods, setPaymentMethods] = useState<string[]>([])
  const [schedule, setSchedule] = useState<WeekSchedule>(emptySchedule)
  const [postalCode, setPostalCode] = useState('')
  const [address, setAddress] = useState('')
  const [location, setLocation] = useState<GeocodedPlace | null>(null)
  const [lookingUp, setLookingUp] = useState(false)
  const lookupVersion = useRef(0)
  const [products, setProducts] = useState<ProductDraft[]>(() => [newProduct()])
  const [selectedProduct, setSelectedProduct] = useState(0)
  const [points, setPoints] = useState<DeliveryPointDraft[]>([])
  /** Punto que se está editando en el formulario, o null para agregar uno nuevo */
  const [editingPoint, setEditingPoint] = useState<number | null>(null)
  const [homeDelivery, setHomeDelivery] = useState(false)
  const [privacyAccepted, setPrivacyAccepted] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)
  const [result, setResult] = useState<RegistrationResult | null>(null)
  const [progress] = useState(() => createRegistrationProgress())
  const product = products[selectedProduct]

  function goTo(next: number) {
    if (savingRef.current) return
    setError(''); setStep(next); setParams((current) => {
      const updated = new URLSearchParams(current)
      updated.set('paso', String(next))
      return updated
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function invalidateLocation() {
    lookupVersion.current += 1
    setLocation(null); setLookingUp(false)
  }
  // Elegido en el mapa o en el buscador: ya trae punto, colonia y, casi siempre, código postal
  function pickPlace(place: GeocodedPlace) {
    lookupVersion.current += 1
    setLookingUp(false); setError('')
    setLocation(place)
    if (place.postalCode) setPostalCode(place.postalCode)
    if (place.label) setAddress(place.label)
  }
  async function lookupLocation() {
    setError('')
    if (!/^\d{5}$/.test(postalCode)) { setError('Escribe un código postal de 5 dígitos.'); return }
    const request = ++lookupVersion.current
    setLookingUp(true); setLocation(null)
    try {
      const query = [address.trim(), postalCode, 'México'].filter(Boolean).join(', ')
      const found = await geocodeAddress(query)
      if (request !== lookupVersion.current) return
      if (!found) { setError('No encontramos esa ubicación. Revisa el código postal o agrega una referencia privada.'); return }
      setLocation(found)
    } catch (issue) {
      if (request === lookupVersion.current) {
        setError(issue instanceof Error ? issue.message : 'No pudimos buscar la zona. Vuelve a intentarlo.')
      }
    } finally {
      if (request === lookupVersion.current) setLookingUp(false)
    }
  }
  function updateProduct(patch: Partial<ProductDraft>) {
    setProducts(current => current.map((item, index) => index === selectedProduct ? { ...item, ...patch } : item))
  }
  function draft(): RegistrationDraft {
    const hours = scheduleToHours(schedule) ?? undefined
    return {
      name, category, description, whatsapp, phone, instagram, website, catalogUrl,
      tags: tags.split(',').map(tag => tag.trim()).filter(Boolean), postalCode,
      hours, paymentMethods, homeDelivery, businessPhoto,
      location: location ? { ...location, addressText: address.trim() || location.label } : null,
      products, deliveryPoints: points, privacyAccepted,
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingRef.current || result) return
    setError('')
    if (step === 1) {
      if (!name.trim() || !category || !whatsapp.trim()) { setError('Completa el nombre, la categoría y WhatsApp.'); return }
      try { contactPhone(whatsapp, true); contactPhone(phone, false) } catch (issue) { setError(issue instanceof Error ? issue.message : 'Revisa tus teléfonos.'); return }
      try { scheduleToHours(schedule) } catch (issue) { setError(issue instanceof Error ? issue.message : 'Revisa tu horario de atención.'); return }
      goTo(2); return
    }
    if (step === 2) {
      if (!location || !/^\d{5}$/.test(postalCode)) { setError('Busca y confirma tu zona antes de continuar.'); return }
      goTo(3); return
    }
    if (step === 3) {
      const missing = products.findIndex(item => !item.name.trim() || !item.presentation.trim())
      if (missing >= 0) { setSelectedProduct(missing); setError('Completa el nombre y la presentación de cada producto.'); return }
      goTo(4); return
    }
    savingRef.current = true; setSaving(true)
    try {
      const saved = await saveRegistration(draft(), progress)
      setResult(saved)
      navigate(`/negocio/${encodeURIComponent(saved.slug)}`, { replace: true })
    }
    catch (issue) { setError(issue instanceof Error ? issue.message : 'No pudimos completar el registro. Puedes reintentar en esta página.') }
    finally { savingRef.current = false; setSaving(false) }
  }

  return (
    <div className="seller-page registration-page">
      <SellerTopbar live eyebrow={result ? 'Registra tu negocio' : 'Registra tu negocio · Paso ' + step + ' de 4'}
        title={result ? 'Registro guardado' : TITLES[step - 1]} />
      <div className="seller-progress" aria-hidden="true"><span style={{ width: (result ? 100 : step * 25) + '%' }} /></div>

      {result ? (
        <main className="seller-main">
          <section className="seller-card registration-success" role="status">
            <Icon name="check-circle" size={42} />
            <h1>Tu registro se guardó</h1>
            <p>Guardamos los datos de {result.name}, su zona pública, la ubicación privada y los puntos de entrega.</p>
            <p>Productos guardados en el muestrario: {result.productCount}.</p>
            <p>Las fotos que seleccionaste también quedaron asociadas al negocio y a sus productos.</p>
            <Link className="seller-btn seller-btn-primary" to={`/negocio/${encodeURIComponent(result.slug)}`}>Ver mi negocio</Link>
          </section>
        </main>
      ) : (
        <form onSubmit={event => { void submit(event) }}>
          <fieldset className="registration-fields" disabled={saving}>
            <main className="seller-main">
              {step === 1 && (
                // Filas de dos tarjetas con la misma altura, como en la vista de editar
                <div className="edit-grid">
                    <section className="seller-card">
                      <h1>Tu negocio</h1>
                      <label className="seller-field" htmlFor="business-name">Nombre del negocio</label>
                      <input className="seller-input" id="business-name" required maxLength={LIMITS.businessName} value={name} onChange={e => setName(e.target.value)} placeholder="Ej. Tamales de Luan" />
                      <label className="seller-field" htmlFor="business-description">Descripción corta (opcional)</label>
                      <textarea className="seller-textarea" id="business-description" rows={3} maxLength={LIMITS.description} value={description} onChange={e => setDescription(e.target.value)} />
                      <span className="seller-field">Categoría principal</span>
                      <div className="seller-categories" role="radiogroup" aria-label="Categoría del negocio">
                        {categoryOptions.map(([label, icon]) => (
                          <button key={label} type="button" role="radio" aria-checked={category === label}
                            className={category === label ? 'seller-category is-selected' : 'seller-category'} onClick={() => setCategory(label)}>
                            <Icon name={icon as IconName} size={18} />{label}
                          </button>
                        ))}
                      </div>
                      <label className="seller-field" htmlFor="business-tags">Palabras para encontrarte (opcional)</label>
                      <input className="seller-input" id="business-tags" value={tags} onChange={e => setTags(e.target.value)} placeholder="Tamales, desayunos, pedidos" maxLength={LIMITS.tags} />
                    </section>
                    <section className="seller-card">
                      <h2>Cómo pueden contactarte</h2>
                      <label className="seller-field" htmlFor="business-whatsapp">WhatsApp</label>
                      <PhoneInput id="business-whatsapp" required describedBy="business-whatsapp-help" value={whatsapp} onChange={setWhatsapp} />
                      <p className="seller-help" id="business-whatsapp-help">Obligatorio: es como tus clientes te escriben. 10 dígitos, números de México.</p>
                      <label className="seller-field" htmlFor="business-phone">Teléfono adicional (opcional)</label>
                      <PhoneInput id="business-phone" value={phone} onChange={setPhone} />
                      <label className="seller-field" htmlFor="business-instagram">Instagram (opcional)</label>
                      <input className="seller-input" id="business-instagram" maxLength={LIMITS.instagram} value={instagram} onChange={e => setInstagram(instagramInput(e.target.value))} placeholder="@tu.negocio" />
                      <label className="seller-field" htmlFor="business-website">Página web (opcional)</label>
                      <input className="seller-input" id="business-website" type="url" maxLength={LIMITS.url} value={website} onChange={e => setWebsite(e.target.value.trim())} placeholder="https://" />
                      <label className="seller-field" htmlFor="business-catalog">Enlace al catálogo completo (opcional)</label>
                      <input className="seller-input" id="business-catalog" type="url" maxLength={LIMITS.url} value={catalogUrl} onChange={e => setCatalogUrl(e.target.value.trim())} placeholder="https://" />
                    </section>

                    <section className="seller-card edit-wide">
                      <h2>Pagos, horario y envíos</h2>
                      <p className="seller-card-lead">Cuéntale a tus clientes cómo pueden pagarte, a qué horas les contestas y si les llevas el pedido a su casa. Todo es opcional.</p>
                      <div className="edit-split">
                        <div className="edit-card-flex">
                          <span className="seller-field">¿Cómo te pueden pagar?</span>
                          <div className="registration-checkboxes">
                            {PAYMENT_OPTIONS.map(([value, label]) => (
                              <label key={value}><input type="checkbox" checked={paymentMethods.includes(value)} onChange={() => setPaymentMethods(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value])} />{label}</label>
                            ))}
                          </div>
                          <span className="seller-field">¿Llevas pedidos a domicilio?</span>
                          <label className="registration-check"><input type="checkbox" checked={homeDelivery} onChange={e => setHomeDelivery(e.target.checked)} />Sí, llevo pedidos a la casa de mis clientes</label>
                          <p className="seller-help">El costo del envío y la dirección los acuerdas con cada cliente por WhatsApp.</p>
                          <p className="registration-zone-inline edit-card-foot" aria-live="polite">
                            <Icon name="clock" size={18} />
                            <span>Así lo verán tus clientes: {scheduleSummary(schedule, paymentMethods)}</span>
                          </p>
                        </div>
                        <div>
                          <span className="seller-field">¿A qué horas atiendes?</span>
                          <p className="seller-help">Los días y horas en que contestas mensajes y tomas pedidos. Con esto tu perfil muestra «Abierto» o «Cerrado». Si un día trabajas en dos horarios, por ejemplo en la mañana y en la tarde, usa «Agregar turno». Hasta {MAX_SHIFTS} turnos por día.</p>
                          <ScheduleEditor idPrefix="business-hours" value={schedule} onChange={setSchedule} />
                        </div>
                      </div>
                    </section>

                    {/* Foto y vista previa: dos tarjetas de la misma fila */}
                    <BusinessPhotoPreview file={businessPhoto} name={name} description={description} category={category}
                      categoryIcon={categoryOptions.find(([label]) => label === category)?.[1] as IconName | undefined}
                      onChange={setBusinessPhoto} />
                </div>
              )}

              {step === 2 && (
                <section className="seller-card">
                  <h1>Tu zona</h1>
                  <p className="seller-card-lead">Marca dónde está tu negocio: busca tu dirección o mueve el pin en el mapa. En el directorio solo se muestra una zona aproximada, nunca tu dirección.</p>
                  <div className="edit-split">
                    <div className="edit-card-flex">
                      <label className="seller-field" htmlFor="business-postal">Código postal</label>
                      <input className="seller-input" id="business-postal" required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} value={postalCode}
                        onChange={e => { setPostalCode(digitsOnly(e.target.value, 5)); invalidateLocation() }} placeholder="Ej. 03020" />
                      <label className="seller-field" htmlFor="business-private-address">Dirección o referencia privada (opcional)</label>
                      <textarea className="seller-textarea" id="business-private-address" rows={3} maxLength={500} value={address}
                        onChange={e => { setAddress(e.target.value); invalidateLocation() }} />
                      <p className="seller-help">Solo tu cuenta puede ver esta dirección. Si no quieres darla, busca solo con el código postal.</p>
                      <div className="edit-zone-row edit-card-foot" aria-live="polite">
                        <p className="registration-zone-inline">
                          <Icon name="pin" size={18} />
                          {location ? <span>Zona que se mostrará: <strong>{location.zoneLabel}</strong></span>
                            : <span>Todavía no eliges tu zona.</span>}
                        </p>
                        <button type="button" className="seller-btn seller-btn-primary seller-btn-small" disabled={lookingUp} onClick={() => { void lookupLocation() }}>{lookingUp ? 'Buscando zona…' : 'Buscar mi zona'}</button>
                      </div>
                    </div>
                    <Suspense fallback={<p className="seller-help" role="status">Cargando mapa…</p>}>
                      <LocationPicker value={location} onChange={pickPlace} />
                    </Suspense>
                  </div>
                </section>
              )}

              {step === 3 && product && (
                <div className="registration-showcase">
                  <section className="seller-card registration-showcase-selector">
                    <div className="registration-showcase-heading">
                      <div>
                        <h1>{products.length === 1 ? 'Tu primer producto' : 'Tu muestrario'}</h1>
                        <p className="seller-card-lead">Agrega de 1 a {MAX_SHOWCASE_PRODUCTS} productos. El catálogo completo puede ir en el enlace de tu negocio.</p>
                      </div>
                      <button type="button" className="seller-btn seller-btn-outline" disabled={products.length >= MAX_SHOWCASE_PRODUCTS} onClick={() => { setSelectedProduct(products.length); setProducts(current => [...current, newProduct()]) }}>
                        <Icon name="plus" size={18} /> Agregar producto
                      </button>
                    </div>
                    <div className="registration-product-tabs" role="group" aria-label="Productos del muestrario">
                      {products.map((item, index) => <button key={item.draftId} type="button" className={selectedProduct === index ? 'seller-day is-selected' : 'seller-day'} aria-pressed={selectedProduct === index} onClick={() => setSelectedProduct(index)}>{item.name.trim() || `Producto ${index + 1}`}</button>)}
                    </div>
                    {products.length > 1 && <button type="button" className="seller-btn seller-btn-outline seller-btn-small" onClick={() => { setProducts(current => current.filter((_, index) => index !== selectedProduct)); setSelectedProduct(Math.max(0, selectedProduct - 1)) }}>
                      <Icon name="trash" size={16} /> Quitar este producto
                    </button>}
                  </section>
                  <div className="registration-showcase-content">
                    <section className="seller-card registration-showcase-photo">
                      <h2>Foto del producto</h2>
                      <p className="seller-card-lead">Una foto con luz natural ayuda a mostrar tu producto.</p>
                      <RegistrationProductPhoto key={product.draftId} product={product} onChange={updateProduct} />
                    </section>
                    <div className="seller-stack registration-showcase-fields">
                      <section className="seller-card">
                        <h2>Detalles del producto</h2>
                        <p className="seller-card-lead">Describe qué vendes y qué distingue a tu producto.</p>
                        <RegistrationProductDetails key={product.draftId} product={product} onChange={updateProduct} />
                      </section>
                      <section className="seller-card">
                        <h2>Precio</h2>
                        <p className="seller-card-lead">Indica si el precio es fijo o varía según el tamaño o la personalización.</p>
                        <RegistrationProductPrice product={product} onChange={updateProduct} />
                      </section>
                    </div>
                    <RegistrationProductPreview product={product} />
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="edit-grid">
                  <section className="seller-card edit-wide">
                    <h1>Puntos de entrega</h1>
                    <p className="seller-card-lead">Lugares públicos donde quedas con tus clientes para entregar en persona, como la salida de un metro o un parque. Aparecen en tu perfil, así que no pongas tu casa ni tu dirección. Hasta {MAX_DELIVERY_POINTS}. Tus clientes saben que esperas 15 minutos después de la hora indicada.</p>
                    <div className="edit-split">
                      <DeliveryPointForm key={editingPoint ?? 'nuevo'} idPrefix="delivery" start={location}
                        initial={editingPoint === null ? null : points[editingPoint]} full={points.length >= MAX_DELIVERY_POINTS}
                        onCancel={() => setEditingPoint(null)}
                        onSave={(point) => {
                          setPoints(current => editingPoint === null ? [...current, point] : current.map((item, i) => i === editingPoint ? point : item))
                          setEditingPoint(null)
                        }} />
                      <div className="edit-panel">
                        <div className="seller-preview-head">
                          <span>Tus puntos</span>
                          <span className="seller-chip seller-chip-purple">{points.length} de {MAX_DELIVERY_POINTS}</span>
                        </div>
                        {points.length === 0 ? <div className="edit-panel-empty">
                          <Icon name="pin" size={24} />
                          <span>Todavía no tienes puntos de entrega. Agrega al menos uno, o marca en el paso 1 que llevas pedidos a domicilio.</span>
                        </div> : <ul className="edit-point-list">{points.map((point, index) => (
                          <li key={point.name + '-' + index} className={editingPoint === index ? 'is-editing' : undefined}>
                            <div>
                              <strong>{point.name}</strong>
                              <span>{point.type} · {point.days.join(', ')} · {point.startTime} a {deliveryEndTime(point.startTime)}{deliveryEndTime(point.startTime) < point.startTime ? ' (día siguiente)' : ''}</span>
                              {point.details && <span>{point.details}</span>}
                            </div>
                            <div className="edit-point-actions">
                              <button type="button" className="seller-btn seller-btn-outline seller-btn-small" aria-pressed={editingPoint === index}
                                onClick={() => setEditingPoint(editingPoint === index ? null : index)} aria-label={'Editar punto ' + point.name}>Editar</button>
                              <button type="button" className="seller-btn seller-btn-outline seller-btn-small" aria-label={'Quitar punto ' + point.name}
                                onClick={() => { setPoints(current => current.filter((_, itemIndex) => itemIndex !== index)); setEditingPoint(null) }}>Quitar</button>
                            </div>
                          </li>
                        ))}</ul>}
                        {homeDelivery && <p className="registration-zone-inline edit-panel-foot"><Icon name="delivery" size={18} /><span>También llevas pedidos a domicilio.</span></p>}
                      </div>
                    </div>
                  </section>
                  <section className="seller-card edit-wide registration-confirm">
                    <div>
                      <h2>Antes de guardar</h2>
                      <p>{name} · {products.length} producto(s) · {points.length} punto(s) de entrega.</p>
                      <p className="seller-help">Los datos públicos del negocio y las fotos podrán consultarse en el directorio. La dirección exacta se guarda de forma privada.</p>
                    </div>
                    <label className="registration-check"><input type="checkbox" required checked={privacyAccepted} onChange={e => setPrivacyAccepted(e.target.checked)} /><span>He leído el <Link to="/privacidad" target="_blank" rel="noopener noreferrer">aviso de privacidad de la demo</Link> y acepto el uso de mis datos como se explica ahí.</span></label>
                  </section>
                </div>
              )}
            </main>
            <footer className="seller-footer">
              <div className="seller-footer-inner registration-footer">
                {step === 1 ? <Link className="seller-btn seller-btn-outline" to="/">Cancelar</Link>
                  : <button type="button" className="seller-btn seller-btn-outline" onClick={() => goTo(step - 1)}><Icon name="arrow-left" size={16} /> Atrás</button>}
                {/* Los 4 pasos: los que ya hiciste quedan marcados */}
                <ol className="registration-steps" aria-label={'Paso ' + step + ' de 4'}>
                  {TITLES.map((title, index) => <li key={title} className={index + 1 < step ? 'is-done' : index + 1 === step ? 'is-current' : undefined}
                    aria-current={index + 1 === step ? 'step' : undefined}>
                    <span className="registration-step-dot" aria-hidden="true">{index + 1 < step ? <Icon name="check" size={12} /> : index + 1}</span>
                    <span className="registration-step-label">{title}</span>
                  </li>)}
                </ol>
                <button type="submit" className="seller-btn seller-btn-primary" disabled={saving || lookingUp} aria-busy={saving}>
                  {saving ? 'Guardando registro…' : step === 4 ? 'Guardar registro' : <>Continuar <Icon name="arrow-right" size={16} /></>}
                </button>
              </div>
              {error && <p className="seller-footer-error" role="alert">{error}</p>}
              {saving && <p className="registration-saving" role="status">Estamos guardando tus datos y las fotos. Mantén esta página abierta.</p>}
            </footer>
          </fieldset>
        </form>
      )}
    </div>
  )
}
