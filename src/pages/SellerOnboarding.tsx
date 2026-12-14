import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCurrentUser } from 'aws-amplify/auth'
import { Icon } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { getOwnBusiness, listShowcase, publishShowcase, type Business } from '../lib/amplify-client'
import { normalizePhone } from '../lib/contact'
import { MAX_PHOTO_INPUT_BYTES, prepareProductPhoto, PRODUCT_PHOTO_TYPES } from '../lib/product-photo'
import { canAddShowcaseProduct, MAX_PRODUCT_DESCRIPTION } from '../lib/showcase'
import {
  asset,
  categoryOptions,
} from '../data/demo'
import './seller.css'

const TOTAL_STEPS = 4

const stepTitles = [
  'Tu negocio',
  'Tu ubicación',
  'Tu primer producto',
  'Revisar publicación',
]

type PriceMode = 'fixed' | 'variable'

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

export function SellerOnboarding({ business, onPublished, onCancel }: {
  business?: Business
  onPublished: (slug: string) => void
  onCancel?: () => void
}) {
  const navigate = useNavigate()
  const [step, setStep] = useState(business ? 3 : 1)
  const [productFile, setProductFile] = useState<File | null>(null)
  const [publishing, setPublishing] = useState(false)
  const publishLock = useRef(false)
  const draftId = useRef<string | null>(null)

  // Paso 1 · negocio
  const [name, setName] = useState(business?.name ?? '')
  const [category, setCategory] = useState(business?.category ?? 'Postres y repostería')
  const [description, setDescription] = useState(business?.description ?? '')
  const [businessPhoto, setBusinessPhoto] = useState<{ file: File; preview: string } | null>(null)
  const [businessPhotoError, setBusinessPhotoError] = useState('')
  const photo = businessPhoto?.preview ?? asset('seller-avatar.png')
  const [whatsapp, setWhatsapp] = useState(business?.whatsapp ?? '')
  const [instagram, setInstagram] = useState(business?.instagram ?? '')
  const [extraMethod, setExtraMethod] = useState('')
  const [extraAdded, setExtraAdded] = useState(false)

  // Paso 2 · ubicación
  const [colonia, setColonia] = useState(business?.zoneLabel ?? '')

  // Paso 3 · producto
  const [product, setProduct] = useState<ProductDraft | null>(EMPTY_PRODUCT)
  const [productError, setProductError] = useState('')

  const [stepError, setStepError] = useState('')

  const businessName = name.trim() || 'Tu negocio'
  const productPreview = product?.photo

  useEffect(() => () => {
    if (productPreview?.startsWith('blob:')) URL.revokeObjectURL(productPreview)
  }, [productPreview])

  useEffect(() => () => {
    if (businessPhoto) URL.revokeObjectURL(businessPhoto.preview)
  }, [businessPhoto])

  function goTo(next: number) {
    setStepError('')
    setStep(next)
    window.scrollTo({ top: 0 })
  }

  function handleProductPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!PRODUCT_PHOTO_TYPES.includes(file.type) || !file.size || file.size > MAX_PHOTO_INPUT_BYTES) {
      setProductError('Elige una foto JPG, PNG o WEBP de hasta 5 MB.')
      return
    }
    setProductError('')
    setProductFile(file)
    updateProduct({ photo: URL.createObjectURL(file) })
  }

  function handleBusinessPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!PRODUCT_PHOTO_TYPES.includes(file.type) || !file.size || file.size > MAX_PHOTO_INPUT_BYTES) {
      setBusinessPhotoError('Elige una foto JPG, PNG o WEBP de hasta 5 MB.')
      return
    }
    setBusinessPhotoError('')
    setBusinessPhoto({ file, preview: URL.createObjectURL(file) })
  }

  function updateProduct(patch: Partial<ProductDraft>) {
    setProduct((current) => ({ ...(current ?? EMPTY_PRODUCT), ...patch }))
  }

  function nextFromBusiness() {
    if (!name.trim()) {
      setStepError('Escribe el nombre de tu negocio para continuar.')
      return
    }
    if (!/^[1-9]\d{9,14}$/.test(normalizePhone(whatsapp))) {
      setStepError('Escribe un número de WhatsApp válido con lada de país.')
      return
    }
    goTo(2)
  }

  function nextFromLocation() {
    if (!colonia.trim()) {
      setStepError('Escribe solo tu colonia o código postal. Este dato será público.')
      return
    }
    goTo(3)
  }

  function nextFromProduct() {
    if (product && !product.title.trim()) {
      setProductError('Ponle un título a tu producto o elige “Omitir por ahora”.')
      return
    }
    if (product && !productFile) {
      setProductError('Elige una foto del producto o elige “Omitir por ahora”.')
      return
    }
    setProductError('')
    goTo(4)
  }

  async function confirmPublication() {
    if (publishLock.current) return
    publishLock.current = true
    setPublishing(true)
    setStepError('')
    try {
      let count = 0
      if (product) {
        if (!productFile || !product.title.trim()) throw new Error('Agrega un título y una foto del producto.')
        const existing = await getOwnBusiness(await getCurrentUser())
        count = existing ? (await listShowcase(existing.id)).length : 0
        if (!canAddShowcaseProduct(count) && !draftId.current) {
          throw new Error('Tu muestrario ya tiene el máximo de 6 productos.')
        }
      }
      const price = product?.price.trim() ? Number(product.price) : undefined
      if (price != null && (!Number.isFinite(price) || price < 0)) throw new Error('Escribe un precio válido.')
      const encoded = product && productFile ? await prepareProductPhoto(productFile) : undefined
      const encodedBusinessPhoto = businessPhoto ? await prepareProductPhoto(businessPhoto.file).catch((error: unknown) => {
        throw new Error(`Foto del negocio: ${error instanceof Error ? error.message : 'No se pudo preparar.'}`)
      }) : undefined
      if (product) draftId.current ??= crypto.randomUUID()
      const slug = await publishShowcase({
        businessName: name,
        category,
        businessDescription: description,
        ...(encodedBusinessPhoto && { businessPhoto: encodedBusinessPhoto }),
        whatsapp,
        instagram,
        zoneLabel: colonia,
        ...(product && { productId: draftId.current, productName: product.title,
          productDescription: product.description, price, photo: encoded }),
      })
      onPublished(slug)
    } catch (error) {
      setStepError(error instanceof Error ? error.message : 'No pudimos publicar. Intenta de nuevo.')
    } finally {
      publishLock.current = false
      setPublishing(false)
    }
  }

  const progress = (step / TOTAL_STEPS) * 100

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
          <span>{business ? 'Agrega un producto' : 'Registra tu negocio'}</span>
          <strong>{business ? (step === 3 ? 'Tu producto' : 'Revisar publicación') : `Paso ${step} de ${TOTAL_STEPS}: ${stepTitles[step - 1]}`}</strong>
        </div>

        <span className="seller-topbar-spacer" aria-hidden="true" />
      </header>

      <div className="seller-progress" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>

      <main className="seller-main">
        {step === 1 && (
          <div className="seller-columns">
            <div className="seller-stack">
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
                <div className="seller-business-photo">
                  <div className="seller-business-photo-heading">
                    <span className="seller-field" id="business-photo-title">Foto del negocio</span>
                    <span className="seller-business-photo-optional">Opcional</span>
                  </div>
                  <p className="seller-help" id="business-photo-help">Se mostrará como portada en tu perfil.</p>
                  <label className={`seller-business-photo-picker${businessPhoto ? ' has-photo' : ''}`}>
                    <input
                      type="file"
                      className="visually-hidden"
                      accept="image/jpeg,image/png,image/webp"
                      aria-labelledby="business-photo-title business-photo-action"
                      aria-describedby={`business-photo-help business-photo-format${businessPhotoError ? ' business-photo-error' : ''}`}
                      aria-invalid={Boolean(businessPhotoError)}
                      onChange={handleBusinessPhoto}
                    />
                    {businessPhoto ? (
                      <img src={businessPhoto.preview} alt="Vista previa de la portada" />
                    ) : (
                      <span className="seller-business-photo-icon"><Icon name="camera" size={24} /></span>
                    )}
                    <span className="seller-business-photo-copy">
                      <strong id="business-photo-action">{businessPhoto ? 'Cambiar foto' : 'Elige una foto'}</strong>
                      {businessPhoto && <span className="seller-business-photo-filename">{businessPhoto.file.name}</span>}
                      <span id="business-photo-format">JPG, PNG o WEBP · Hasta 5 MB</span>
                    </span>
                  </label>
                  {businessPhoto && (
                    <button type="button" className="seller-business-photo-remove" onClick={(event) => {
                      setBusinessPhoto(null)
                      setBusinessPhotoError('')
                      event.currentTarget.parentElement?.querySelector('input')?.focus()
                    }}>
                      <Icon name="trash" size={16} /> Quitar foto
                    </button>
                  )}
                  {businessPhotoError && <p className="seller-error" id="business-photo-error" role="alert">{businessPhotoError}</p>}
                </div>
              </section>
            </div>

            <div className="seller-stack">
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
                <h1>¿En qué zona está tu negocio?</h1>
                <p className="seller-card-lead">
                  En el perfil se mostrará solo la colonia o el código postal que indiques.
                </p>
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
                  Colonia o código postal (público)
                </label>
                <div className="seller-input-wrap">
                  <Icon name="pin" size={18} className="seller-input-icon" />
                  <input
                    id="colonia"
                    value={colonia}
                    onChange={(event) => setColonia(event.target.value)}
                    placeholder="Ej. Narvarte Poniente, 03020"
                    maxLength={100}
                  />
                </div>

                <p className="seller-help">No escribas tu calle, número ni dirección particular.</p>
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
                      accept="image/jpeg,image/png,image/webp"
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
                    <span className="seller-counter">
                      {(product?.description ?? '').length} / {MAX_PRODUCT_DESCRIPTION}
                    </span>
                  </div>
                </div>
                <textarea
                  id="product-description"
                  className="seller-textarea"
                  rows={4}
                  maxLength={MAX_PRODUCT_DESCRIPTION}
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
          <section className="seller-card seller-stack">
            <h1>Revisa antes de publicar</h1>
            <p>{businessName} · {colonia.trim()} · WhatsApp: {whatsapp.trim()}</p>
            {product ? (
              <div className="seller-preview-product">
                <img src={product.photo} alt="" />
                <div><strong>{product.title}</strong><p>{product.description}</p></div>
              </div>
            ) : <p>Publicarás tu perfil sin productos por ahora.</p>}
          </section>
        )}
      </main>

      <footer className="seller-footer">
        <div className="seller-footer-inner">
          <button
            type="button"
            className="seller-btn seller-btn-outline"
            disabled={publishing}
            onClick={() => {
              if (business && step === 3) onCancel?.()
              else if (step === 1) navigate('/')
              else goTo(step - 1)
            }}
          >
            {step === (business ? 3 : 1) ? 'Cancelar' : 'Atrás'}
          </button>

          <div className="seller-footer-actions">
            {step === 3 && !business && (
              <button
                type="button"
                className="seller-btn seller-btn-ghost"
                onClick={() => {
                  setProductFile(null)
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
              disabled={publishing}
              onClick={() => {
                if (step === 1) nextFromBusiness()
                else if (step === 2) nextFromLocation()
                else if (step === 3) nextFromProduct()
                else void confirmPublication()
              }}
            >
              {publishing ? 'Publicando…' : step === TOTAL_STEPS ? 'Publicar' : 'Continuar'}
            </button>
          </div>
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
