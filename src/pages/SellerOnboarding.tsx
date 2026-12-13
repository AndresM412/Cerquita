import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import type { IconName } from '../components/Icon'
import {
  asset,
  categoryOptions,
  initialDeliveryPoints,
  weekDays,
  type DeliveryPoint,
} from '../data/demo'
import './seller.css'

const TOTAL_STEPS = 4

const stepTitles = [
  'Tu negocio',
  'Tu ubicación',
  'Tu primer producto',
  'Puntos de entrega',
]

type PriceMode = 'fixed' | 'variable'
type LocationMode = 'zone' | 'exact'

type ProductDraft = {
  title: string
  description: string
  price: string
  priceMode: PriceMode
  presentation: string
  photo: string
}

const EMPTY_PRODUCT: ProductDraft = {
  title: '',
  description: '',
  price: '',
  priceMode: 'fixed',
  presentation: 'Por pieza',
  photo: asset('profile-product-1.png'),
}

export function SellerOnboarding() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const initialStep = (() => {
    const value = params.get('paso')
    if (value === 'listo') return TOTAL_STEPS + 1
    const parsed = Number(value)
    return parsed >= 1 && parsed <= TOTAL_STEPS ? parsed : 1
  })()
  const [step, setStep] = useState(initialStep)

  // Paso 1 · negocio
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup')
  const [authHint, setAuthHint] = useState('')
  const [name, setName] = useState('Postres de Karla')
  const [category, setCategory] = useState<string>('Postres y repostería')
  const [description, setDescription] = useState(
    'Pasteles artesanales y flanes hechos cada mañana con ingredientes naturales.',
  )
  const [photo, setPhoto] = useState(asset('seller-avatar.png'))
  const [whatsapp, setWhatsapp] = useState('+52 55 1234 5678')
  const [instagram, setInstagram] = useState('@postresdekarla.mx')
  const [extraMethod, setExtraMethod] = useState('')
  const [extraAdded, setExtraAdded] = useState(false)

  // Paso 2 · ubicación
  const [locationMode, setLocationMode] = useState<LocationMode>('zone')
  const [colonia, setColonia] = useState('')
  const [proofName, setProofName] = useState('')

  // Paso 3 · producto
  const [product, setProduct] = useState<ProductDraft | null>({
    title: 'Pastel Tres Leches Clásico',
    description:
      'Bizcocho esponjoso bañado en tres leches con crema batida natural y fresas frescas.',
    price: '280',
    priceMode: 'fixed',
    presentation: 'Por pieza',
    photo: asset('profile-product-1.png'),
  })
  const [productError, setProductError] = useState('')

  // Paso 4 · puntos de entrega
  const [points, setPoints] = useState<DeliveryPoint[]>(initialDeliveryPoints)
  const [pointName, setPointName] = useState('')
  const [pointType, setPointType] = useState<DeliveryPoint['type']>('Punto público')
  const [pointDays, setPointDays] = useState<string[]>(['Mar', 'Jue'])
  const [pointFrom, setPointFrom] = useState('4:00 pm')
  const [pointTo, setPointTo] = useState('6:30 pm')
  const [pointError, setPointError] = useState('')
  const [stepError, setStepError] = useState('')

  const businessName = name.trim() || 'Tu negocio'

  function goTo(next: number) {
    setStepError('')
    setStep(next)
    setParams(next === TOTAL_STEPS + 1 ? { paso: 'listo' } : { paso: String(next) })
    window.scrollTo({ top: 0 })
  }

  function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) setPhoto(URL.createObjectURL(file))
  }

  function handleProductPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setProduct((current) =>
      current ? { ...current, photo: URL.createObjectURL(file) } : current,
    )
  }

  function updateProduct(patch: Partial<ProductDraft>) {
    setProduct((current) => ({ ...(current ?? EMPTY_PRODUCT), ...patch }))
  }

  function nextFromBusiness() {
    if (!name.trim()) {
      setStepError('Escribe el nombre de tu negocio para continuar.')
      return
    }
    if (!whatsapp.trim()) {
      setStepError('El WhatsApp es obligatorio: es como te van a escribir.')
      return
    }
    goTo(2)
  }

  function nextFromLocation() {
    if (locationMode === 'exact' && !proofName) {
      setStepError('Sube tu comprobante de domicilio para mostrar la ubicación exacta.')
      return
    }
    goTo(3)
  }

  function nextFromProduct() {
    if (product && !product.title.trim()) {
      setProductError('Ponle un título a tu producto o elige “Omitir por ahora”.')
      return
    }
    setProductError('')
    goTo(4)
  }

  function addPoint() {
    if (!pointName.trim()) {
      setPointError('Escribe el lugar o punto de referencia.')
      return
    }
    if (pointDays.length === 0) {
      setPointError('Elige al menos un día disponible.')
      return
    }
    setPoints((current) => [
      ...current,
      {
        name: pointName.trim(),
        schedule: `${pointDays.join(' y ')} · ${pointFrom} – ${pointTo}`,
        type: pointType,
      },
    ])
    setPointName('')
    setPointError('')
  }

  function removePoint(index: number) {
    setPoints((current) => current.filter((_, i) => i !== index))
  }

  function toggleDay(day: string) {
    setPointDays((current) =>
      current.includes(day) ? current.filter((item) => item !== day) : [...current, day],
    )
  }

  const progress = step === TOTAL_STEPS + 1 ? 100 : (step / TOTAL_STEPS) * 100
  const completed = step === TOTAL_STEPS + 1

  return (
    <div className="seller-page">
      <header className="seller-topbar">
        <Link className="seller-brand" to="/">
          <span className="seller-brand-mark">
            <Icon name="storefront" size={22} />
          </span>
          Cerquita
        </Link>

        <div className="seller-heading" aria-live="polite">
          <span>Registra tu negocio</span>
          <strong>
            {completed
              ? `Paso ${TOTAL_STEPS} de ${TOTAL_STEPS}: ¡Registro completado!`
              : `Paso ${step} de ${TOTAL_STEPS}: ${stepTitles[step - 1]}`}
          </strong>
        </div>

        {completed ? (
          <span className="seller-ready">
            <Icon name="check-circle" size={18} />
            Listo
          </span>
        ) : (
          <span className="seller-topbar-spacer" aria-hidden="true" />
        )}
      </header>

      <div className="seller-progress" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>

      <main className="seller-main">
        {step === 1 && (
          <div className="seller-columns">
            <div className="seller-stack">
              <section className="seller-card">
                <div className="seller-auth-tabs" role="tablist" aria-label="Acceso">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'login'}
                    className={authMode === 'login' ? 'seller-auth-tab is-active' : 'seller-auth-tab'}
                    onClick={() => setAuthMode('login')}
                  >
                    Iniciar sesión
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'signup'}
                    className={authMode === 'signup' ? 'seller-auth-tab is-active' : 'seller-auth-tab'}
                    onClick={() => setAuthMode('signup')}
                  >
                    Crear cuenta
                  </button>
                </div>
                <div className="seller-auth-options">
                  <button
                    type="button"
                    className="seller-auth-option"
                    onClick={() => setAuthHint('En la demo el acceso con Google se conecta a Cognito.')}
                  >
                    <Icon name="google" size={18} />
                    Con Google
                  </button>
                  <button
                    type="button"
                    className="seller-auth-option"
                    onClick={() => setAuthHint('En la demo el acceso con celular se conecta a Cognito.')}
                  >
                    <Icon name="message" size={18} />
                    Celular (SMS)
                  </button>
                </div>
                {authHint && <p className="seller-hint">{authHint}</p>}
              </section>

              <section className="seller-card">
                <h1>¿Cómo se llama tu negocio?</h1>
                <p className="seller-card-lead">
                  Así te encontrarán tus vecinos en el mapa y en las búsquedas de Cerquita.
                </p>
                <label className="seller-field" htmlFor="business-name">
                  Nombre del negocio
                </label>
                <div className="seller-input-wrap">
                  <Icon name="storefront" size={18} className="seller-input-icon" />
                  <input
                    id="business-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Ej. Postres de Karla"
                  />
                </div>
                <p className="seller-help">Usa un nombre claro y fácil de recordar.</p>
              </section>

              <section className="seller-card">
                <h2>Temática de tu negocio</h2>
                <p className="seller-card-lead">
                  Elige la categoría principal para mostrar tu perfil a las personas indicadas.
                </p>
                <div className="seller-categories" role="radiogroup" aria-label="Temática">
                  {categoryOptions.map(([label, icon]) => (
                    <button
                      key={label}
                      type="button"
                      role="radio"
                      aria-checked={category === label}
                      className={
                        category === label ? 'seller-category is-selected' : 'seller-category'
                      }
                      onClick={() => setCategory(label)}
                    >
                      <Icon name={icon as IconName} size={20} />
                      {label}
                    </button>
                  ))}
                </div>

                <label className="seller-field" htmlFor="business-description">
                  Descripción corta (opcional)
                </label>
                <textarea
                  id="business-description"
                  className="seller-textarea"
                  rows={3}
                  maxLength={160}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Cuéntale a tus vecinos qué vendes y qué te hace especial."
                />
              </section>
            </div>

            <div className="seller-stack">
              <section className="seller-card">
                <h2>Foto de perfil del negocio</h2>
                <p className="seller-card-lead">
                  Sube tu logotipo o una foto real de tus productos. Genera más confianza en tu
                  colonia.
                </p>
                <div className="seller-photo-row">
                  <img className="seller-photo-thumb" src={photo} alt="" />
                  <div className="seller-photo-info">
                    <strong>Foto cargada correctamente</strong>
                    <span>JPG o PNG, formato cuadrado recomendado (máx. 5 MB).</span>
                    <label className="seller-btn seller-btn-outline seller-btn-small">
                      <Icon name="camera" size={18} />
                      Cambiar foto
                      <input
                        type="file"
                        accept="image/*"
                        className="visually-hidden"
                        onChange={handlePhoto}
                      />
                    </label>
                  </div>
                </div>
              </section>

              <section className="seller-card">
                <h2>Métodos de contacto</h2>
                <p className="seller-card-lead">
                  Agrega al menos un medio para que tus clientes te escriban. WhatsApp es
                  obligatorio.
                </p>

                <div className="seller-contact seller-contact-required">
                  <div className="seller-contact-head">
                    <span className="seller-contact-label">
                      <Icon name="whatsapp" size={18} />
                      WhatsApp
                    </span>
                    <span className="seller-chip seller-chip-green">Obligatorio</span>
                  </div>
                  <input
                    aria-label="Número de WhatsApp"
                    value={whatsapp}
                    onChange={(event) => setWhatsapp(event.target.value)}
                    placeholder="+52 55 1234 5678"
                  />
                </div>

                <div className="seller-contact">
                  <div className="seller-contact-head">
                    <span className="seller-contact-label">
                      <Icon name="instagram" size={18} />
                      <input
                        aria-label="Usuario de Instagram"
                        value={instagram}
                        onChange={(event) => setInstagram(event.target.value)}
                        placeholder="@tu.negocio"
                      />
                    </span>
                    {instagram && (
                      <button
                        type="button"
                        className="seller-icon-btn"
                        aria-label="Quitar Instagram"
                        onClick={() => setInstagram('')}
                      >
                        <Icon name="trash" size={18} />
                      </button>
                    )}
                  </div>
                </div>

                {extraAdded && (
                  <div className="seller-contact">
                    <div className="seller-contact-head">
                      <span className="seller-contact-label">
                        <Icon name="phone" size={18} />
                        <input
                          aria-label="Teléfono adicional"
                          value={extraMethod}
                          onChange={(event) => setExtraMethod(event.target.value)}
                          placeholder="55 1234 5678"
                        />
                      </span>
                      <button
                        type="button"
                        className="seller-icon-btn"
                        aria-label="Quitar teléfono"
                        onClick={() => {
                          setExtraAdded(false)
                          setExtraMethod('')
                        }}
                      >
                        <Icon name="trash" size={18} />
                      </button>
                    </div>
                  </div>
                )}

                <p className="seller-help">Agregar otro método (opcional)</p>
                <div className="seller-add-contact">
                  <select aria-label="Tipo de método de contacto" defaultValue="Teléfono">
                    <option>Teléfono</option>
                    <option>Sitio web</option>
                    <option>Facebook</option>
                  </select>
                  <input
                    aria-label="Dato del método de contacto"
                    placeholder="Usuario, teléfono o enlace"
                    value={extraMethod}
                    onChange={(event) => setExtraMethod(event.target.value)}
                    disabled={extraAdded}
                  />
                  <button
                    type="button"
                    className="seller-btn seller-btn-outline"
                    onClick={() => setExtraAdded(true)}
                  >
                    <Icon name="plus" size={16} />
                    Agregar
                  </button>
                </div>
              </section>

              <section className="seller-card seller-preview">
                <div className="seller-preview-head">
                  <span>Vista previa en Cerquita</span>
                  <span className="seller-chip seller-chip-green">
                    <span className="seller-chip-dot" />
                    Perfil activo
                  </span>
                </div>
                <div className="seller-preview-row">
                  <img src={photo} alt="" />
                  <div>
                    <strong className="seller-preview-name">{businessName}</strong>
                    <span className="seller-preview-category">
                      <Icon name="palette" size={14} />
                      {category}
                    </span>
                    <p>{description || 'Aquí va tu descripción corta.'}</p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="seller-columns">
            <div className="seller-stack">
              <section className="seller-card">
                <h1>¿Cómo quieres mostrar tu ubicación?</h1>
                <p className="seller-card-lead">
                  Elige qué tan precisa será tu dirección para tus clientes cercanos.
                </p>

                <div className="seller-choices" role="radiogroup" aria-label="Precisión de la ubicación">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={locationMode === 'zone'}
                    className={
                      locationMode === 'zone' ? 'seller-choice is-selected' : 'seller-choice'
                    }
                    onClick={() => setLocationMode('zone')}
                  >
                    <span className="seller-radio" aria-hidden="true" />
                    <span>
                      <strong>Zona aproximada (recomendado)</strong>
                      <span className="seller-choice-text">
                        Muestra un radio de ~500 m alrededor de tu zona. Ideal para vender desde
                        casa, sin comprobante.
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={locationMode === 'exact'}
                    className={
                      locationMode === 'exact' ? 'seller-choice is-selected' : 'seller-choice'
                    }
                    onClick={() => setLocationMode('exact')}
                  >
                    <span className="seller-radio" aria-hidden="true" />
                    <span>
                      <span className="seller-choice-title">
                        <strong>Ubicación exacta</strong>
                        <span className="seller-chip seller-chip-green">
                          <Icon name="check-circle" size={13} />
                          Verificado
                        </span>
                      </span>
                      <span className="seller-choice-text">
                        Muestra tu punto exacto en el mapa para entregas o visitas en local.
                        Requiere comprobante.
                      </span>
                    </span>
                  </button>
                </div>
              </section>

              <section className="seller-card seller-info-card">
                <span className="seller-info-icon">
                  <Icon name="shield" size={20} />
                </span>
                <div>
                  <h2>Tus datos están protegidos</h2>
                  <p>
                    Nunca compartimos tu dirección privada ni tu teléfono sin tu permiso. Tú
                    decides cuándo y cómo te contactan.
                  </p>
                </div>
              </section>
            </div>

            <div className="seller-stack">
              <section className="seller-card">
                <label className="seller-field" htmlFor="colonia">
                  Colonia / Código postal
                </label>
                <div className="seller-input-wrap">
                  <Icon name="pin" size={18} className="seller-input-icon" />
                  <input
                    id="colonia"
                    value={colonia}
                    onChange={(event) => setColonia(event.target.value)}
                    placeholder="Ej. Narvarte Poniente, 03020"
                  />
                </div>

                <div className="seller-map">
                  <img src={asset('seller-map.png')} alt="Vista previa del mapa de la zona" />
                  <span
                    className={locationMode === 'exact' ? 'seller-map-radius is-exact' : 'seller-map-radius'}
                    aria-hidden="true"
                  />
                  <span className="seller-map-pin" aria-hidden="true">
                    <Icon name="storefront" size={18} />
                  </span>
                </div>
                <p className="seller-map-note">
                  <span className="seller-map-dot" />
                  {locationMode === 'exact' ? 'Ubicación exacta verificada' : 'Radio aproximado ~500 m'}
                </p>
              </section>

              <section className="seller-card seller-proof">
                <span className="seller-info-icon">
                  <Icon name="calendar" size={20} />
                </span>
                <div className="seller-proof-body">
                  <h2>
                    Sube tu comprobante de domicilio
                    <span className="seller-required">
                      {locationMode === 'exact' ? ' (obligatorio para ubicación exacta)' : ' (opcional)'}
                    </span>
                  </h2>
                  <p>Recibo de luz, agua o teléfono (PDF, JPG o PNG, máx. 5 MB).</p>
                  {proofName && (
                    <p className="seller-proof-file">
                      <Icon name="check-circle" size={16} />
                      {proofName}
                    </p>
                  )}
                </div>
                <label className="seller-btn seller-btn-outline">
                  <Icon name="upload" size={18} />
                  {proofName ? 'Cambiar' : 'Subir'}
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="visually-hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file) {
                        setProofName(file.name)
                        setStepError('')
                      }
                    }}
                  />
                </label>
              </section>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="seller-columns">
            <div className="seller-stack">
              <section className="seller-card">
                <h1>Foto del producto</h1>
                <p className="seller-card-lead">
                  Una buena foto con luz natural ayuda a vender más rápido.
                </p>
                <div className="seller-product-photo">
                  <img src={product?.photo ?? EMPTY_PRODUCT.photo} alt="" />
                  <label className="seller-photo-button">
                    <Icon name="camera" size={18} />
                    Cambiar foto
                    <input
                      type="file"
                      accept="image/*"
                      className="visually-hidden"
                      onChange={handleProductPhoto}
                    />
                  </label>
                </div>
                <p className="seller-help">Formatos aceptados: JPG, PNG o WEBP (máx. 5 MB).</p>
              </section>

              <section className="seller-card seller-preview">
                <div className="seller-preview-head">
                  <span>Así se verá en tu perfil</span>
                </div>
                <div className="seller-preview-product">
                  <img src={product?.photo ?? EMPTY_PRODUCT.photo} alt="" />
                  <div>
                    <strong>{product?.title.trim() || 'Título de tu producto'}</strong>
                    <p>{product?.description.trim() || 'Aquí va la descripción de tu producto.'}</p>
                    <span className="seller-preview-price">
                      {product?.price ? `$${product.price} MXN` : '$0 MXN'}
                    </span>
                  </div>
                </div>
              </section>
            </div>

            <div className="seller-stack">
              <section className="seller-card">
                <h2>Detalles del producto</h2>
                <p className="seller-card-lead">
                  Describe qué incluye, porciones o sabores disponibles.
                </p>

                <label className="seller-field" htmlFor="product-title">
                  Título del producto
                </label>
                <input
                  id="product-title"
                  className="seller-input"
                  value={product?.title ?? ''}
                  onChange={(event) => updateProduct({ title: event.target.value })}
                  placeholder="Ej. Pastel Tres Leches Clásico"
                />

                <div className="seller-label-row">
                  <label className="seller-field" htmlFor="product-description">
                    Descripción
                  </label>
                  <div className="seller-label-tools">
                    <button
                      type="button"
                      className="seller-ai-btn"
                      onClick={() =>
                        updateProduct({
                          description:
                            'Bizcocho esponjoso bañado en tres leches, con crema batida natural y fresas frescas de temporada. Ideal para 8 a 10 personas.',
                        })
                      }
                    >
                      <Icon name="sparkles" size={16} />
                      Generar con IA
                    </button>
                    <span className="seller-counter">
                      {(product?.description ?? '').length} / 240
                    </span>
                  </div>
                </div>
                <textarea
                  id="product-description"
                  className="seller-textarea"
                  rows={4}
                  maxLength={240}
                  value={product?.description ?? ''}
                  onChange={(event) => updateProduct({ description: event.target.value })}
                  placeholder="Cuéntale a tus clientes qué incluye y cómo sabe."
                />
                {productError && <p className="seller-error">{productError}</p>}
              </section>

              <section className="seller-card">
                <h2>Precio</h2>
                <p className="seller-card-lead">
                  Elige si tiene un costo fijo o si varía según tamaño o personalización.
                </p>

                <div className="seller-price-choices" role="radiogroup" aria-label="Tipo de precio">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={product?.priceMode === 'fixed'}
                    className={
                      product?.priceMode === 'fixed' ? 'seller-choice is-selected' : 'seller-choice'
                    }
                    onClick={() => updateProduct({ priceMode: 'fixed' })}
                  >
                    <span className="seller-radio" aria-hidden="true" />
                    <span>
                      <strong>Precio específico</strong>
                      <span className="seller-choice-text">Un solo precio fijo</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={product?.priceMode === 'variable'}
                    className={
                      product?.priceMode === 'variable' ? 'seller-choice is-selected' : 'seller-choice'
                    }
                    onClick={() => updateProduct({ priceMode: 'variable' })}
                  >
                    <span className="seller-radio" aria-hidden="true" />
                    <span>
                      <strong>Precio variado</strong>
                      <span className="seller-choice-text">Rango o desde un monto</span>
                    </span>
                  </button>
                </div>

                <div className="seller-price-row">
                  <div>
                    <label className="seller-field" htmlFor="product-price">
                      Monto (MXN)
                    </label>
                    <div className="seller-input-wrap seller-price-input">
                      <span className="seller-prefix">$</span>
                      <input
                        id="product-price"
                        inputMode="numeric"
                        value={product?.price ?? ''}
                        onChange={(event) =>
                          updateProduct({ price: event.target.value.replace(/[^\d]/g, '') })
                        }
                        placeholder="280"
                      />
                      <span className="seller-suffix">MXN</span>
                    </div>
                  </div>
                  <div>
                    <label className="seller-field" htmlFor="product-presentation">
                      Presentación
                    </label>
                    <select
                      id="product-presentation"
                      className="seller-input seller-select"
                      value={product?.presentation ?? 'Por pieza'}
                      onChange={(event) => updateProduct({ presentation: event.target.value })}
                    >
                      <option>Por pieza</option>
                      <option>Por porción</option>
                      <option>Por caja</option>
                      <option>Por docena</option>
                      <option>Por pedido</option>
                    </select>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="seller-columns">
            <div className="seller-stack">
              <section className="seller-card">
                <h1>Establece tus puntos de entrega</h1>
                <p className="seller-card-lead">
                  Define los lugares y horarios donde tus clientes pueden recoger sus pedidos.
                </p>

                <label className="seller-field" htmlFor="point-name">
                  Lugar o punto de referencia
                </label>
                <div className="seller-input-wrap">
                  <Icon name="pin" size={18} className="seller-input-icon" />
                  <input
                    id="point-name"
                    value={pointName}
                    onChange={(event) => setPointName(event.target.value)}
                    placeholder="Ej. Metro Etiopía, Parque Hundido o Mi taller"
                  />
                </div>

                <span className="seller-field">Tipo de entrega</span>
                <div className="seller-price-choices" role="radiogroup" aria-label="Tipo de entrega">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={pointType === 'Punto público'}
                    className={
                      pointType === 'Punto público' ? 'seller-choice is-selected' : 'seller-choice'
                    }
                    onClick={() => setPointType('Punto público')}
                  >
                    <span className="seller-radio" aria-hidden="true" />
                    <span>
                      <strong>Punto público</strong>
                    </span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={pointType === 'Recolección'}
                    className={
                      pointType === 'Recolección' ? 'seller-choice is-selected' : 'seller-choice'
                    }
                    onClick={() => setPointType('Recolección')}
                  >
                    <span className="seller-radio" aria-hidden="true" />
                    <span>
                      <strong>Recolección</strong>
                    </span>
                  </button>
                </div>

                <span className="seller-field">Días disponibles</span>
                <div className="seller-days" role="group" aria-label="Días disponibles">
                  {weekDays.map((day) => (
                    <button
                      key={day}
                      type="button"
                      className={pointDays.includes(day) ? 'seller-day is-selected' : 'seller-day'}
                      aria-pressed={pointDays.includes(day)}
                      onClick={() => toggleDay(day)}
                    >
                      {day}
                    </button>
                  ))}
                </div>

                <div className="seller-time-row">
                  <div>
                    <label className="seller-field" htmlFor="point-from">
                      Desde
                    </label>
                    <input
                      id="point-from"
                      className="seller-input"
                      value={pointFrom}
                      onChange={(event) => setPointFrom(event.target.value)}
                    />
                  </div>
                  <div>
                    <label className="seller-field" htmlFor="point-to">
                      Hasta
                    </label>
                    <input
                      id="point-to"
                      className="seller-input"
                      value={pointTo}
                      onChange={(event) => setPointTo(event.target.value)}
                    />
                  </div>
                </div>

                <button type="button" className="seller-add-point" onClick={addPoint}>
                  <Icon name="plus" size={18} />
                  Agregar punto de entrega
                </button>
                {pointError && <p className="seller-error">{pointError}</p>}
              </section>

              <section className="seller-card seller-info-card">
                <span className="seller-info-icon">
                  <Icon name="info" size={20} />
                </span>
                <div>
                  <h2>Control total sobre tus entregas</h2>
                  <p>
                    Tus clientes verán estas opciones en tu perfil antes de hacer su pedido.
                    Puedes editarlas o pausarlas en cualquier momento.
                  </p>
                </div>
              </section>
            </div>

            <div className="seller-stack">
              <section className="seller-card">
                <div className="seller-card-head">
                  <div>
                    <h2>Puntos establecidos</h2>
                    <p className="seller-card-lead">Opciones visibles para tus compradores</p>
                  </div>
                  <span className="seller-chip">
                    {points.length} {points.length === 1 ? 'activo' : 'activos'}
                  </span>
                </div>

                <ul className="seller-points">
                  {points.map((point, index) => (
                    <li key={`${point.name}-${index}`} className="seller-point">
                      <span className="seller-point-icon">
                        <Icon name={point.type === 'Recolección' ? 'home' : 'pin'} size={18} />
                      </span>
                      <div className="seller-point-body">
                        <strong>{point.name}</strong>
                        <span>{point.schedule}</span>
                        <span className="seller-chip seller-chip-small">{point.type}</span>
                      </div>
                      <button
                        type="button"
                        className="seller-icon-btn"
                        aria-label={`Quitar ${point.name}`}
                        onClick={() => removePoint(index)}
                      >
                        <Icon name="trash" size={18} />
                      </button>
                    </li>
                  ))}
                </ul>
                {points.length === 0 && (
                  <p className="seller-empty">
                    Aún no agregas puntos. Puedes publicar tu negocio y agregarlos después.
                  </p>
                )}
              </section>
            </div>
          </div>
        )}

        {completed && (
          <div className="seller-completed">
            <span className="seller-success-icon">
              <span className="seller-success-glyph">
                <Icon name="check" size={28} />
              </span>
            </span>
            <h1>¡Tu negocio ya está en Cerquita!</h1>
            <p className="seller-completed-lead">
              {businessName} quedó publicado junto con tu primer producto. Tus vecinos ya pueden
              encontrarte en el mapa y enviarte mensaje.
            </p>

            <section className="seller-card seller-summary">
              <div className="seller-card-head">
                <h2>Resumen de tu negocio</h2>
                <span className="seller-chip seller-chip-green">
                  <span className="seller-chip-dot" />
                  Visible en Cerquita
                </span>
              </div>

              <div className="seller-summary-row">
                <img src={photo} alt="" />
                <div>
                  <strong>{businessName}</strong>
                  <div className="seller-summary-tags">
                    <span className="seller-chip seller-chip-purple">
                      <Icon name={categoryIcon(category)} size={13} />
                      {category}
                    </span>
                    <span className="seller-chip">
                      <Icon name="pin" size={13} />
                      {colonia.trim() || 'Narvarte Poniente'} · ~500 m
                    </span>
                  </div>
                </div>
              </div>

              <hr className="seller-divider" />

              <span className="seller-summary-label">Primer producto publicado</span>
              {product ? (
                <div className="seller-summary-product">
                  <img src={product.photo} alt="" />
                  <div>
                    <div className="seller-summary-product-head">
                      <strong>{product.title}</strong>
                      <span className="seller-preview-price">
                        {product.price ? `$${product.price} MXN` : ''}
                      </span>
                    </div>
                    <p>{product.description}</p>
                  </div>
                </div>
              ) : (
                <p className="seller-empty">Omitiste este paso. Puedes subir tu primer producto después.</p>
              )}
            </section>

            <div className="seller-next-grid">
              <article className="seller-next">
                <span className="seller-info-icon">
                  <Icon name="image" size={20} />
                </span>
                <h3>Amplía tu catálogo</h3>
                <p>Sube más productos para que tus clientes tengan variedad.</p>
              </article>
              <article className="seller-next">
                <span className="seller-info-icon">
                  <Icon name="clock" size={20} />
                </span>
                <h3>Define tus horarios</h3>
                <p>Indica cuándo estás disponible para entregas o pedidos.</p>
              </article>
              <article className="seller-next">
                <span className="seller-info-icon">
                  <Icon name="share" size={20} />
                </span>
                <h3>Comparte tu enlace</h3>
                <p>Envía tu perfil por WhatsApp o redes a tus clientes actuales.</p>
              </article>
            </div>
          </div>
        )}
      </main>

      <footer className="seller-footer">
        <div className="seller-footer-inner">
          {completed ? (
            <>
              <button
                type="button"
                className="seller-btn seller-btn-outline"
                onClick={() => {
                  setProduct(EMPTY_PRODUCT)
                  goTo(3)
                }}
              >
                Subir otro producto
              </button>
              <Link className="seller-btn seller-btn-primary" to="/negocio/postres-de-karla">
                Ver mi perfil de negocio
                <Icon name="arrow-right" size={18} />
              </Link>
            </>
          ) : (
            <>
              <button
                type="button"
                className="seller-btn seller-btn-outline"
                onClick={() => {
                  if (step === 1) {
                    navigate('/')
                    return
                  }
                  goTo(step - 1)
                }}
              >
                {step === 1 ? 'Cancelar' : 'Atrás'}
              </button>

              <div className="seller-footer-actions">
                {step === 3 && (
                  <button
                    type="button"
                    className="seller-btn seller-btn-ghost"
                    onClick={() => {
                      setProduct(null)
                      setProductError('')
                      goTo(4)
                    }}
                  >
                    Omitir por ahora
                  </button>
                )}
                <button
                  type="button"
                  className="seller-btn seller-btn-primary"
                  onClick={() => {
                    if (step === 1) nextFromBusiness()
                    else if (step === 2) nextFromLocation()
                    else if (step === 3) nextFromProduct()
                    else goTo(TOTAL_STEPS + 1)
                  }}
                >
                  Continuar
                </button>
              </div>
            </>
          )}
        </div>
        {stepError && (
          <p className="seller-footer-error" role="alert">
            {stepError}
          </p>
        )}
      </footer>
    </div>
  )
}

function categoryIcon(category: string): IconName {
  const found = categoryOptions.find(([label]) => label === category)
  return (found?.[1] as IconName) ?? 'storefront'
}
