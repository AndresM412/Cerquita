import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { APP_NAME } from '../config/brand'
import { categoryOptions } from '../data/demo'
import { geocodeAddress, type GeocodedPlace } from '../lib/location'
import { validatePhoto } from '../lib/photos'
import { MAX_SHOWCASE_PRODUCTS } from '../lib/showcase'
import {
  DELIVERY_DAYS, deliveryEndTime,
  type DeliveryDay, type DeliveryPointDraft, type ProductDraft, type RegistrationDraft,
} from '../lib/registration'
import {
  createRegistrationProgress, saveRegistration, type RegistrationResult,
} from '../lib/registration-save'
import './seller.css'
import './registration.css'

const TITLES = ['Tu negocio', 'Tu ubicación', 'Tu muestrario', 'Puntos de entrega']
const DAY_KEYS: Record<DeliveryDay, string> = {
  Lun: 'lun', Mar: 'mar', Mié: 'mie', Jue: 'jue', Vie: 'vie', Sáb: 'sab', Dom: 'dom',
}
const PAYMENT_OPTIONS = [
  ['efectivo', 'Efectivo'], ['transferencia', 'Transferencia'], ['tarjeta', 'Tarjeta'],
] as const

function newProduct(): ProductDraft {
  return { draftId: crypto.randomUUID(), name: '', description: '', presentation: 'Por pieza', price: '' }
}

function PhotoInput({ id, label, file, onChange }: {
  id: string; label: string; file?: File; onChange: (file: File | undefined) => void
}) {
  const previewRef = useRef<HTMLImageElement>(null)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const image = previewRef.current
    if (!file || !image) return
    const url = URL.createObjectURL(file)
    image.src = url
    return () => {
      image.removeAttribute('src')
      URL.revokeObjectURL(url)
    }
  }, [file])
  return (
    <div className="registration-photo-field">
      <label className="seller-field" htmlFor={id}>{label} (opcional)</label>
      {file && <img ref={previewRef} className="registration-photo" alt={label + ': vista previa'} />}
      <input id={id} ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp"
        onChange={event => {
          const selected = event.target.files?.[0]
          if (!selected) return
          try { validatePhoto(selected); setError(''); onChange(selected) }
          catch (issue) {
            setError(issue instanceof Error ? issue.message : 'No pudimos abrir esa foto.')
            event.target.value = ''
          }
        }} />
      <p className="seller-help">JPG, PNG o WebP, máximo 5 MB. La foto será pública en tu negocio.</p>
      {file && <button type="button" className="seller-btn seller-btn-outline seller-btn-small"
        onClick={() => {
          onChange(undefined); setError('')
          if (inputRef.current) inputRef.current.value = ''
        }}>Quitar foto</button>}
      {error && <p className="seller-error" role="alert">{error}</p>}
    </div>
  )
}

export function SellerOnboarding() {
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
  const [businessDays, setBusinessDays] = useState<DeliveryDay[]>([])
  const [opens, setOpens] = useState('09:00')
  const [closes, setCloses] = useState('18:00')
  const [postalCode, setPostalCode] = useState('')
  const [address, setAddress] = useState('')
  const [location, setLocation] = useState<GeocodedPlace | null>(null)
  const [lookingUp, setLookingUp] = useState(false)
  const lookupVersion = useRef(0)
  const [products, setProducts] = useState<ProductDraft[]>(() => [newProduct()])
  const [selectedProduct, setSelectedProduct] = useState(0)
  const [points, setPoints] = useState<DeliveryPointDraft[]>([])
  const [pointName, setPointName] = useState('')
  const [pointType, setPointType] = useState<DeliveryPointDraft['type']>('Punto público')
  const [pointDays, setPointDays] = useState<DeliveryDay[]>([])
  const [pointTime, setPointTime] = useState('16:00')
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
    setError(''); setStep(next); setParams({ paso: String(next) })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function invalidateLocation() {
    lookupVersion.current += 1
    setLocation(null); setLookingUp(false)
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
  function addPoint() {
    setError('')
    if (!pointName.trim() || !pointDays.length) { setError('Completa el lugar y los días de entrega.'); return }
    if (points.length >= 20) { setError('Puedes registrar hasta 20 puntos de entrega.'); return }
    try { deliveryEndTime(pointTime) }
    catch (issue) { setError(issue instanceof Error ? issue.message : 'Revisa la hora de entrega.'); return }
    setPoints(current => [...current, { name: pointName.trim(), type: pointType, days: [...pointDays], startTime: pointTime }])
    setPointName('')
  }
  function draft(): RegistrationDraft {
    const hours = businessDays.length
      ? Object.fromEntries(businessDays.map(day => [DAY_KEYS[day], [[opens, closes]]]))
      : undefined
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
      if (businessDays.length && closes <= opens) { setError('La hora de cierre debe ser posterior a la apertura.'); return }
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
    try { setResult(await saveRegistration(draft(), progress)) }
    catch (issue) { setError(issue instanceof Error ? issue.message : 'No pudimos completar el registro. Puedes reintentar en esta página.') }
    finally { savingRef.current = false; setSaving(false) }
  }
  function endLabel() {
    try {
      const end = deliveryEndTime(pointTime)
      return end + (end < pointTime ? ' (día siguiente)' : '')
    } catch { return 'Selecciona una hora' }
  }

  return (
    <div className="seller-page registration-page">
      <header className="seller-topbar">
        <Link className="seller-brand" to="/">
          <span className="seller-brand-mark"><Icon name="storefront" size={22} /></span>{APP_NAME}
        </Link>
        <div className="seller-heading" aria-live="polite">
          <span>Registra tu negocio</span>
          <strong>{result ? 'Registro guardado' : 'Paso ' + step + ' de 4: ' + TITLES[step - 1]}</strong>
        </div>
        <span className="seller-topbar-spacer" aria-hidden="true" />
      </header>
      <div className="seller-progress" aria-hidden="true"><span style={{ width: (result ? 100 : step * 25) + '%' }} /></div>

      {result ? (
        <main className="seller-main">
          <section className="seller-card registration-success" role="status">
            <Icon name="check-circle" size={42} />
            <h1>Tu registro se guardó</h1>
            <p>Guardamos los datos de {result.name}, su zona pública, la ubicación privada y los puntos de entrega.</p>
            <p>Productos guardados en el muestrario: {result.productCount}.</p>
            <p>Las fotos que seleccionaste también quedaron asociadas al negocio y a sus productos.</p>
            <Link className="seller-btn seller-btn-primary" to="/">Volver al inicio</Link>
          </section>
        </main>
      ) : (
        <form onSubmit={event => { void submit(event) }}>
          <fieldset className="registration-fields" disabled={saving}>
            <main className="seller-main">
              {step === 1 && (
                <div className="seller-columns">
                  <div className="seller-stack">
                    <section className="seller-card">
                      <h1>Tu negocio</h1>
                      <label className="seller-field" htmlFor="business-name">Nombre del negocio</label>
                      <input className="seller-input" id="business-name" required maxLength={120} value={name} onChange={e => setName(e.target.value)} placeholder="Ej. Tamales de Luan" />
                      <label className="seller-field" htmlFor="business-description">Descripción corta (opcional)</label>
                      <textarea className="seller-textarea" id="business-description" rows={3} maxLength={160} value={description} onChange={e => setDescription(e.target.value)} />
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
                      <input className="seller-input" id="business-tags" value={tags} onChange={e => setTags(e.target.value)} placeholder="Tamales, desayunos, pedidos" maxLength={300} />
                    </section>
                    <section className="seller-card">
                      <h2>Foto del negocio</h2>
                      <PhotoInput id="business-photo" label="Foto de perfil del negocio" file={businessPhoto} onChange={setBusinessPhoto} />
                    </section>
                  </div>
                  <div className="seller-stack">
                    <section className="seller-card">
                      <h2>Cómo pueden contactarte</h2>
                      <label className="seller-field" htmlFor="business-whatsapp">WhatsApp</label>
                      <input className="seller-input" id="business-whatsapp" type="tel" required maxLength={30} autoComplete="tel" value={whatsapp} onChange={e => setWhatsapp(e.target.value)} placeholder="+52 55 1234 5678" />
                      <label className="seller-field" htmlFor="business-phone">Teléfono adicional (opcional)</label>
                      <input className="seller-input" id="business-phone" type="tel" maxLength={30} value={phone} onChange={e => setPhone(e.target.value)} />
                      <label className="seller-field" htmlFor="business-instagram">Instagram (opcional)</label>
                      <input className="seller-input" id="business-instagram" maxLength={160} value={instagram} onChange={e => setInstagram(e.target.value)} placeholder="@tu.negocio" />
                      <label className="seller-field" htmlFor="business-website">Página web (opcional)</label>
                      <input className="seller-input" id="business-website" type="url" value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://" />
                      <label className="seller-field" htmlFor="business-catalog">Enlace al catálogo completo (opcional)</label>
                      <input className="seller-input" id="business-catalog" type="url" value={catalogUrl} onChange={e => setCatalogUrl(e.target.value)} placeholder="https://" />
                    </section>
                    <section className="seller-card">
                      <h2>Pagos y atención</h2>
                      <span className="seller-field">Formas de pago (opcional)</span>
                      <div className="registration-checkboxes">
                        {PAYMENT_OPTIONS.map(([value, label]) => (
                          <label key={value}><input type="checkbox" checked={paymentMethods.includes(value)} onChange={() => setPaymentMethods(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value])} />{label}</label>
                        ))}
                      </div>
                      <span className="seller-field">Días de atención (opcional)</span>
                      <div className="seller-days" role="group" aria-label="Días de atención">
                        {DELIVERY_DAYS.map(day => (
                          <button key={day} type="button" aria-pressed={businessDays.includes(day)} className={businessDays.includes(day) ? 'seller-day is-selected' : 'seller-day'}
                            onClick={() => setBusinessDays(current => current.includes(day) ? current.filter(value => value !== day) : [...current, day])}>{day}</button>
                        ))}
                      </div>
                      {businessDays.length > 0 && (
                        <div className="seller-time-row">
                          <div><label className="seller-field" htmlFor="business-opens">Abres a las</label><input className="seller-input" id="business-opens" type="time" required value={opens} onChange={e => setOpens(e.target.value)} /></div>
                          <div><label className="seller-field" htmlFor="business-closes">Cierras a las</label><input className="seller-input" id="business-closes" type="time" required value={closes} onChange={e => setCloses(e.target.value)} /></div>
                        </div>
                      )}
                    </section>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="seller-columns">
                  <section className="seller-card">
                    <h1>Tu zona</h1>
                    <p>En el directorio se mostrará una zona aproximada.</p>
                    <label className="seller-field" htmlFor="business-postal">Código postal</label>
                    <input className="seller-input" id="business-postal" required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} value={postalCode}
                      onChange={e => { setPostalCode(e.target.value.replace(/\D/g, '').slice(0, 5)); invalidateLocation() }} placeholder="Ej. 03020" />
                    <label className="seller-field" htmlFor="business-private-address">Dirección o referencia privada (opcional)</label>
                    <textarea className="seller-textarea" id="business-private-address" rows={3} maxLength={500} value={address}
                      onChange={e => { setAddress(e.target.value); invalidateLocation() }} />
                    <p className="seller-help">Si compartes una dirección exacta, solo tu cuenta podrá consultarla. También puedes buscar únicamente con el código postal.</p>
                    <button type="button" className="seller-btn seller-btn-primary" disabled={lookingUp} onClick={() => { void lookupLocation() }}>{lookingUp ? 'Buscando zona…' : 'Buscar mi zona'}</button>
                  </section>
                  <section className="seller-card registration-zone" aria-live="polite">
                    <Icon name="pin" size={36} />
                    <h2>Zona que se mostrará</h2>
                    {location ? <><strong>{location.zoneLabel}</strong><p>Ubicación encontrada. Puedes continuar.</p></> : <p>Escribe el código postal y pulsa «Buscar mi zona».</p>}
                  </section>
                </div>
              )}

              {step === 3 && product && (
                <div className="seller-columns">
                  <section className="seller-card">
                    <h1>Tu muestrario</h1>
                    <p>Agrega de 1 a {MAX_SHOWCASE_PRODUCTS} productos. El catálogo completo puede ir en el enlace de tu negocio.</p>
                    <div className="registration-product-tabs" role="group" aria-label="Productos del muestrario">
                      {products.map((item, index) => <button key={item.draftId} type="button" className={selectedProduct === index ? 'seller-day is-selected' : 'seller-day'} aria-pressed={selectedProduct === index} onClick={() => setSelectedProduct(index)}>{index + 1}</button>)}
                    </div>
                    <PhotoInput key={product.draftId} id={'product-photo-' + product.draftId} label="Foto del producto" file={product.photo} onChange={file => updateProduct({ photo: file })} />
                    <div className="registration-product-actions">
                      <button type="button" className="seller-btn seller-btn-outline" disabled={products.length >= MAX_SHOWCASE_PRODUCTS} onClick={() => { setSelectedProduct(products.length); setProducts(current => [...current, newProduct()]) }}>Agregar otro producto</button>
                      {products.length > 1 && <button type="button" className="seller-btn seller-btn-outline" onClick={() => { setProducts(current => current.filter((_, index) => index !== selectedProduct)); setSelectedProduct(0) }}>Quitar este producto</button>}
                    </div>
                  </section>
                  <section className="seller-card">
                    <h2>Producto {selectedProduct + 1} de {products.length}</h2>
                    <label className="seller-field" htmlFor="product-name">Nombre del producto</label>
                    <input className="seller-input" id="product-name" required maxLength={120} value={product.name} onChange={e => updateProduct({ name: e.target.value })} />
                    <label className="seller-field" htmlFor="product-description">Descripción (opcional)</label>
                    <textarea className="seller-textarea" id="product-description" rows={4} maxLength={240} value={product.description} onChange={e => updateProduct({ description: e.target.value })} />
                    <label className="seller-field" htmlFor="product-price">Precio desde, en MXN (opcional)</label>
                    <input className="seller-input" id="product-price" type="number" min="0.01" step="0.01" value={product.price} onChange={e => updateProduct({ price: e.target.value })} />
                    <label className="seller-field" htmlFor="product-presentation">Presentación</label>
                    <select className="seller-input seller-select" id="product-presentation" value={product.presentation} onChange={e => updateProduct({ presentation: e.target.value })}>
                      {['Por pieza', 'Por porción', 'Por caja', 'Por docena', 'Por pedido'].map(value => <option key={value}>{value}</option>)}
                    </select>
                  </section>
                </div>
              )}

              {step === 4 && (
                <div className="seller-columns">
                  <section className="seller-card">
                    <h1>Puntos de entrega</h1>
                    <label className="seller-field" htmlFor="delivery-name">Lugar o referencia pública</label>
                    <input className="seller-input" id="delivery-name" maxLength={160} value={pointName} onChange={e => setPointName(e.target.value)} placeholder="Ej. quiosco del parque" />
                    <p className="seller-help">Esta referencia será pública. Usa un lugar que quieras compartir con tus clientes.</p>
                    <label className="seller-field" htmlFor="delivery-type">Tipo de entrega</label>
                    <select className="seller-input" id="delivery-type" value={pointType} onChange={e => setPointType(e.target.value as DeliveryPointDraft['type'])}><option>Punto público</option><option>Recolección</option></select>
                    <span className="seller-field">Días disponibles</span>
                    <div className="seller-days" role="group" aria-label="Días de entrega">
                      {DELIVERY_DAYS.map(day => <button key={day} type="button" aria-pressed={pointDays.includes(day)} className={pointDays.includes(day) ? 'seller-day is-selected' : 'seller-day'} onClick={() => setPointDays(current => current.includes(day) ? current.filter(value => value !== day) : [...current, day])}>{day}</button>)}
                    </div>
                    <div className="seller-time-row">
                      <div><label className="seller-field" htmlFor="delivery-time">Hora de entrega</label><input className="seller-input" id="delivery-time" type="time" value={pointTime} onChange={e => setPointTime(e.target.value)} /></div>
                      <div><span className="seller-field">Puedes entregar hasta</span><output className="registration-time-output" htmlFor="delivery-time">{endLabel()}</output></div>
                    </div>
                    <p className="seller-help">Cada entrega tiene un margen de 15 minutos después de la hora indicada.</p>
                    <button type="button" className="seller-add-point" onClick={addPoint}><Icon name="plus" size={18} />Agregar punto de entrega</button>
                  </section>
                  <div className="seller-stack">
                    <section className="seller-card">
                      <h2>Puntos registrados en el formulario</h2>
                      {points.length === 0 ? <p>Agrega al menos un punto para completar el registro.</p> : (
                        <ul className="registration-point-list">{points.map((point, index) => (
                          <li key={point.name + '-' + index}>
                            <strong>{point.name}</strong><span>{point.type} · {point.days.join(', ')}</span>
                            <span>{point.startTime} a {deliveryEndTime(point.startTime)}{deliveryEndTime(point.startTime) < point.startTime ? ' (día siguiente)' : ''}</span>
                            <button type="button" className="seller-btn seller-btn-outline seller-btn-small" onClick={() => setPoints(current => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={'Quitar punto ' + point.name}>Quitar</button>
                          </li>
                        ))}</ul>
                      )}
                      <label className="registration-check"><input type="checkbox" checked={homeDelivery} onChange={e => setHomeDelivery(e.target.checked)} />También ofrezco envío a domicilio</label>
                    </section>
                    <section className="seller-card">
                      <h2>Antes de guardar</h2>
                      <p>{name} · {products.length} producto(s) · {points.length} punto(s) de entrega.</p>
                      <label className="registration-check"><input type="checkbox" required checked={privacyAccepted} onChange={e => setPrivacyAccepted(e.target.checked)} /><span>He leído el <Link to="/privacidad" target="_blank" rel="noopener noreferrer">aviso de privacidad de la demo</Link> y acepto el uso de mis datos como se explica ahí.</span></label>
                      <p className="seller-help">Los datos públicos del negocio y las fotos podrán consultarse en el directorio. La dirección exacta se guarda de forma privada.</p>
                    </section>
                  </div>
                </div>
              )}
            </main>
            <footer className="seller-footer">
              <div className="seller-footer-inner">
                {step === 1 ? <Link className="seller-btn seller-btn-outline" to="/">Cancelar</Link> : <button type="button" className="seller-btn seller-btn-outline" onClick={() => goTo(step - 1)}>Atrás</button>}
                <button type="submit" className="seller-btn seller-btn-primary" disabled={saving || lookingUp} aria-busy={saving}>{saving ? 'Guardando registro…' : step === 4 ? 'Guardar registro completo' : 'Continuar'}</button>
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
