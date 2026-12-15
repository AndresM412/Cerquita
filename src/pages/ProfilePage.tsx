import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AccountDeleteDialog } from '../components/BusinessDialogs'
import { Icon } from '../components/Icon'
import { ProfileProductDialog, type ProductAction } from '../components/ProfileProductDialog'
import { NavBar } from '../components/layout/NavBar'
import { APP_NAME } from '../config/brand'
import { getProfile } from '../data/demo'
import { usePhotoUrl } from '../hooks/usePhotoUrl'
import { useOwnProfile } from '../hooks/useOwnProfile'
import { getBusinessBySlug, listShowcase, type Business, type Product } from '../lib/amplify-client'
import { formatPhone, instagramLink, normalizePhone, phoneLink, publicMapLink, whatsappLink } from '../lib/contact'
import { getOpenStatus, groupedSchedule, weeklySchedule } from '../lib/hours'
import { deliveryPointSchedule, deliveryText, paymentText } from '../lib/profile-details'
import { formatFromPrice, MAX_SHOWCASE_PRODUCTS } from '../lib/showcase'
import './profile.css'

// MapLibre pesa: el mapa de la zona se descarga solo cuando el perfil lo muestra
const ZonePreviewMap = lazy(() => import('../components/map/ZonePreviewMap').then((m) => ({ default: m.ZonePreviewMap })))
const zonePlaceholder = <div className="profile-zone" aria-hidden="true"><span className="profile-zone-circle"><Icon name="pin" size={28} /></span></div>

export function ProfilePage() {
  const { slug = '' } = useParams()
  return <ProfileLoader key={slug} slug={slug} />
}

type ProfileState = { status: 'loading' | 'missing' | 'error' }
  | { status: 'ready'; business: Business; products: Product[] }

function ProfileLoader({ slug }: { slug: string }) {
  const [state, setState] = useState<ProfileState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const business = await getBusinessBySlug(slug)
        if (!business) { if (active) setState({ status: 'missing' }); return }
        const products = await listShowcase(business.id)
        if (active) setState({ status: 'ready', business, products })
      } catch {
        if (active) setState({ status: 'error' })
      }
    }
    void load()
    return () => { active = false }
  }, [attempt, slug])

  if (state.status === 'ready') return <PublishedProfile business={state.business} products={state.products} onChange={() => setAttempt((current) => current + 1)} />
  if (state.status === 'missing') return <DemoProfile slug={slug} />
  if (state.status === 'loading') return <ProfileSkeleton />
  return <main className="route-notice">
    <p role="alert">No pudimos cargar este negocio.</p>
    <button type="button" onClick={() => {
      setState({ status: 'loading' })
      setAttempt((current) => current + 1)
    }}>Reintentar</button>
    <Link to="/buscar">Volver a la búsqueda</Link>
  </main>
}

/** Mientras carga: la misma silueta del perfil con un brillo, para que el cambio de vista no salte. */
function ProfileSkeleton() {
  return <div className="profile-page profile-skeleton" role="status" aria-label="Cargando negocio…">
    <NavBar />
    <main className="profile-main" aria-hidden="true">
      <div className="profile-mobile-head">
        <div className="sk-stack">
          <span className="sk sk-title" style={{ width: 200 }} />
          <span className="sk sk-line" style={{ width: 120 }} />
        </div>
        <span className="sk sk-pill" />
      </div>
      <div className="profile-grid">
        <div className="profile-column">
          <div className="profile-gallery has-3">
            <span className="sk profile-gallery-main" />
            <span className="sk profile-gallery-side" />
            <span className="sk profile-gallery-side" />
          </div>
          <div className="sk-row">
            <span className="sk sk-tab" /><span className="sk sk-tab" />
          </div>
          <div className="profile-products">
            {[0, 1].map((i) => <div key={i} className="sk-product">
              <span className="sk sk-photo" />
              <span className="sk sk-line" style={{ width: '60%' }} />
              <span className="sk sk-line" style={{ width: '85%' }} />
            </div>)}
          </div>
        </div>
        <aside className="profile-sidebar">
          <section className="profile-card profile-card-identity sk-stack">
            <span className="sk sk-title" style={{ width: '75%' }} />
            <span className="sk sk-line" style={{ width: '40%' }} />
            <div className="sk-row sk-actions">
              {[0, 1, 2, 3].map((i) => <span key={i} className="sk sk-circle" />)}
            </div>
            <span className="sk sk-line" style={{ width: '55%' }} />
          </section>
          <section className="profile-card sk-stack">
            <span className="sk sk-line" style={{ width: '35%' }} />
            <span className="sk sk-map" />
          </section>
        </aside>
      </div>
    </main>
  </div>
}

/** Comparte el perfil (menú nativo del celular) o copia el enlace. */
function useShare(title: string, text?: string | null) {
  const [copied, setCopied] = useState(false)
  async function share() {
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title, text: text ?? undefined, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }
  return { copied, share }
}

function GalleryPhoto({ path, alt, className, children }: { path: string; alt: string; className: string; children?: ReactNode }) {
  const src = usePhotoUrl(path)
  return <figure className={className}>
    {src && <img src={src} alt={alt} />}
    {children}
  </figure>
}

function ShowcaseProduct({ product, orderLink, onAction }: { product: Product; orderLink: string | null; onAction?: (action: ProductAction) => void }) {
  const image = usePhotoUrl(product.photoKey)
  const price = formatFromPrice(product.price)
  const available = product.available !== false
  // Mismo orden en todas las tarjetas: foto fija 4:3, nombre y etiquetas, descripción, precio + pedir, acciones
  return <article className={available ? 'profile-product' : 'profile-product is-unavailable'}>
    <div className="profile-product-photo">
      {image ? <img src={image} alt={`Foto de ${product.name}`} loading="lazy" />
        : <span className="profile-product-photo-empty" aria-hidden="true"><Icon name="image" size={32} /></span>}
    </div>
    <div className="profile-product-body">
      <h3>{product.name}</h3>
      <div className="profile-product-tags">
        {product.presentation && <span className="profile-product-tag">{product.presentation}</span>}
        {!available && <span className="profile-product-tag is-muted">No disponible</span>}
      </div>
      {product.description && <p>{product.description}</p>}
    </div>
    <div className="profile-product-foot">
      {price ? <span className="profile-price">{price}</span> : <span className="profile-price is-empty">Precio a consultar</span>}
      {orderLink && available && <a className="profile-product-order" href={orderLink} target="_blank" rel="noreferrer"
        aria-label={`Pedir ${product.name} por WhatsApp`}>
        <Icon name="whatsapp" size={16} /> Pedir
      </a>}
    </div>
    {onAction && <div className="profile-product-owner">
      <button type="button" className="seller-btn seller-btn-primary seller-btn-small" aria-label={`Editar ${product.name}`} onClick={() => onAction({ kind: 'edit', product })}>
        <Icon name="pencil" size={16} /> Editar
      </button>
      <button type="button" className="seller-btn seller-btn-outline seller-btn-small is-danger" aria-label={`Eliminar ${product.name}`} onClick={() => onAction({ kind: 'delete', product })}>
        <Icon name="trash" size={16} /> Eliminar
      </button>
    </div>}
  </article>
}

function PublishedProfile({ business, products, onChange }: { business: Business; products: Product[]; onChange: () => void }) {
  const canEdit = useOwnProfile(business.slug)
  const navigate = useNavigate()
  const [action, setAction] = useState<ProductAction | null>(null)
  const [businessAction, setBusinessAction] = useState<'delete' | null>(null)
  const visible = canEdit ? products : products.filter(({ available }) => available !== false)
  const [tab, setTab] = useState<'productos' | 'acerca'>('productos')
  const { copied, share } = useShare(business.name, business.description)
  const full = products.length >= MAX_SHOWCASE_PRODUCTS
  const hasWhatsapp = !!normalizePhone(business.whatsapp)
  const orderMessage = (detail: string) => `Hola, vi ${detail} en ${APP_NAME}. ¿Me puedes dar más información?`
  const whatsapp = hasWhatsapp ? whatsappLink(business.whatsapp, orderMessage(business.name)) : null
  const phone = business.phone && normalizePhone(business.phone) ? business.phone : null
  const instagram = business.instagram ? instagramLink(business.instagram) : null
  const website = /^https?:\/\//i.test(business.website ?? '') ? business.website! : null
  const catalog = /^https?:\/\//i.test(business.catalogUrl ?? '') ? business.catalogUrl : null
  const payments = paymentText(business.paymentMethods)
  const delivery = deliveryText(business.delivery)
  const points = (business.deliveryPoints ?? []).filter((point): point is NonNullable<typeof point> => !!point?.name)
  const status = getOpenStatus(business.hours)
  const week = weeklySchedule(business.hours)
  const verified = business.verificationStatus === 'VERIFIED'
  const mapLink = business.publicLat != null && business.publicLng != null
    ? publicMapLink({ publicLat: business.publicLat, publicLng: business.publicLng, zoneLabel: business.zoneLabel, exact: verified && business.showExactLocation === true })
    : null
  // Portada: solo fotos del negocio; las de productos viven en su tarjeta del muestrario
  const photos = (business.photoKeys ?? []).filter((key): key is string => !!key).slice(0, 3)

  const statusLine = week.length ? <p className="profile-hours">
    <span className={status.open ? 'profile-status-dot' : 'profile-status-dot is-closed'} />
    <strong className={status.open ? undefined : 'is-closed'}>{status.open ? 'Abierto' : 'Cerrado'}</strong>
    {(status.closesAt || status.opensAt) && <><span aria-hidden="true">·</span>
      {status.open ? `Cierra a las ${status.closesAt}` : `Abre ${status.opensAt}`}</>}
  </p> : <p className="profile-hours"><Icon name="clock" size={16} /> Horario no publicado</p>

  // Acciones de la persona dueña: al pie de la tarjeta del negocio (en celular, bajo el encabezado)
  const ownerActions = <div className="profile-owner" role="group" aria-label="Administrar tu negocio">
    <span className="profile-owner-label">Tu negocio</span>
    <button type="button" className="seller-btn seller-btn-primary seller-btn-small" onClick={() => navigate('/vender/editar')}><Icon name="pencil" size={14} /> Editar</button>
    <button type="button" className="seller-btn seller-btn-outline seller-btn-small is-danger" onClick={() => setBusinessAction('delete')}><Icon name="trash" size={14} /> Eliminar cuenta</button>
  </div>

  return <div className="profile-page">
    <NavBar />

    <main className="profile-main">
      <div className="profile-mobile-head">
        <div>
          <h1>{business.name}</h1>
          <p>{business.category}{verified && ' · Negocio verificado'}</p>
          {statusLine}
        </div>
        {whatsapp && <a className="profile-mobile-wa" href={whatsapp} target="_blank" rel="noreferrer">
          <Icon name="whatsapp" size={18} /> WhatsApp
        </a>}
      </div>

      {canEdit && <div className="profile-owner-mobile">{ownerActions}</div>}

      <div className="profile-grid">
        <div className="profile-column">
          {photos.length > 0 ? <section className={`profile-gallery has-${photos.length}`} aria-label="Fotos del negocio">
            <GalleryPhoto path={photos[0]} alt={`Foto de ${business.name}`} className="profile-gallery-main">
              <figcaption className="profile-gallery-badge">{business.name}</figcaption>
            </GalleryPhoto>
            {photos.slice(1).map((path, index) => <GalleryPhoto key={path} path={path}
              alt={`Más fotos de ${business.name} (${index + 2})`} className="profile-gallery-side" />)}
          </section> : <section className="profile-cover-empty" aria-label="Portada del negocio">
            <span className="profile-cover-empty-icon" aria-hidden="true"><Icon name="storefront" size={40} /></span>
            <strong>{business.name}</strong>
            <span>{business.category}</span>
            {canEdit && <button type="button" className="seller-btn seller-btn-outline seller-btn-small" onClick={() => navigate('/vender/editar')}>
              <Icon name="camera" size={16} /> Agregar foto del negocio
            </button>}
          </section>}

          {business.description && <section className="profile-about">
            <span className="profile-avatar profile-avatar-icon" aria-hidden="true"><Icon name="storefront" size={28} /></span>
            <div>
              <div className="profile-about-head">
                <h2>Sobre {business.name}</h2>
                <span className="profile-owner-tag">Negocio local</span>
              </div>
              <p>{business.description}</p>
            </div>
          </section>}

          <div className="profile-tabs" role="tablist" aria-label="Secciones del negocio">
            <button type="button" role="tab" id="tab-productos" aria-selected={tab === 'productos'} aria-controls="panel-productos"
              className={tab === 'productos' ? 'profile-tab is-active' : 'profile-tab'} onClick={() => setTab('productos')}>
              Muestrario
            </button>
            <button type="button" role="tab" id="tab-acerca" aria-selected={tab === 'acerca'} aria-controls="panel-acerca"
              className={tab === 'acerca' ? 'profile-tab is-active' : 'profile-tab'} onClick={() => setTab('acerca')}>
              Acerca de
            </button>
          </div>

          {tab === 'productos' ? <section id="panel-productos" role="tabpanel" aria-labelledby="tab-productos" className="profile-showcase">
            {canEdit && <div className="profile-showcase-heading">
              <p className="profile-showcase-note">{products.length} de {MAX_SHOWCASE_PRODUCTS} productos</p>
              <button type="button" className="seller-btn seller-btn-primary seller-btn-small" disabled={full}
                aria-describedby={full ? 'showcase-limit' : undefined} onClick={() => setAction({ kind: 'add' })}>
                <Icon name="plus" size={18} /> Agregar producto
              </button>
            </div>}
            {canEdit && full && <p className="profile-showcase-note" id="showcase-limit">Tu muestrario tiene el máximo de {MAX_SHOWCASE_PRODUCTS} productos.</p>}
            <div className="profile-products">
              {visible.length ? visible.map((product) => <ShowcaseProduct key={product.id} product={product}
                orderLink={hasWhatsapp ? whatsappLink(business.whatsapp, orderMessage(`${product.name} de ${business.name}`)) : null}
                onAction={canEdit ? setAction : undefined} />)
                : <p className="profile-empty">Este negocio todavía no tiene productos disponibles. Escríbele por WhatsApp para preguntar qué tiene.</p>}
            </div>
            {catalog && <a className="profile-catalog-link" href={catalog} target="_blank" rel="noreferrer">
              Ver catálogo completo <Icon name="arrow-right" size={16} />
            </a>}
          </section> : <section id="panel-acerca" role="tabpanel" aria-labelledby="tab-acerca" className="profile-about-panel">
            <h2>Acerca de {business.name}</h2>
            {business.description && <p>{business.description}</p>}
            <dl>
              <div><dt>Horario</dt><dd>{week.length ? <ul className="profile-week">
                {groupedSchedule(business.hours).map(({ days, text }) => <li key={days}><span>{days}</span><span>{text}</span></li>)}
              </ul> : 'Pregunta por WhatsApp su horario.'}</dd></div>
              {business.zoneLabel && <div><dt>Zona aproximada</dt><dd>{business.zoneLabel}</dd></div>}
              {payments && <div><dt>Pagos</dt><dd>{payments}</dd></div>}
              {delivery && <div><dt>Entrega</dt><dd>{delivery}</dd></div>}
            </dl>
          </section>}
        </div>

        <aside className="profile-sidebar" aria-label="Información del negocio">
          <section className="profile-card profile-card-identity">
            {verified && <div className="profile-badges">
              <span className="profile-badge"><Icon name="check-circle" size={14} /> Negocio verificado</span>
            </div>}
            <h1>{business.name}</h1>
            <p className="profile-subtitle">{business.category}</p>
            <div className="profile-actions">
              {whatsapp && <a className="profile-action" href={whatsapp} target="_blank" rel="noreferrer">
                <span className="profile-action-icon is-whatsapp"><Icon name="whatsapp" size={20} /></span>WhatsApp
              </a>}
              {phone && <a className="profile-action" href={phoneLink(phone)}>
                <span className="profile-action-icon"><Icon name="phone" size={20} /></span>Llamar
              </a>}
              <a className="profile-action" href="#ubicacion">
                <span className="profile-action-icon"><Icon name="pin" size={20} /></span>Cómo llegar
              </a>
              <button type="button" className="profile-action" onClick={share}>
                <span className="profile-action-icon"><Icon name="share" size={20} /></span>{copied ? '¡Copiado!' : 'Compartir'}
              </button>
            </div>
            {statusLine}
            {canEdit && ownerActions}
          </section>

          <section className="profile-card" id="ubicacion">
            <div className="profile-card-head">
              <h2>Ubicación</h2>
              <span className="profile-card-note">{verified && business.showExactLocation ? 'Ubicación verificada' : 'Zona aproximada'}</span>
            </div>
            {business.publicLat != null && business.publicLng != null
              ? <Suspense fallback={zonePlaceholder}>
                <ZonePreviewMap business={{ ...business, publicLat: business.publicLat, publicLng: business.publicLng }} />
              </Suspense>
              : zonePlaceholder}
            <p className="profile-address"><Icon name="pin" size={18} />{business.zoneLabel ?? 'Zona no publicada'}</p>
            <p className="profile-zone-note">Por privacidad, mostramos solo la zona. Acuerda el punto exacto por WhatsApp.</p>
            {mapLink && <a className="profile-catalog-link" href={mapLink} target="_blank" rel="noreferrer">
              Ver en Google Maps <Icon name="arrow-right" size={16} />
            </a>}
          </section>

          <section className="profile-card">
            <h2>Contacto y detalles</h2>
            <ul className="profile-details">
              {phone && <li><Icon name="phone" size={18} /><a href={phoneLink(phone)}>{formatPhone(phone)}</a></li>}
              {instagram && <li><Icon name="instagram" size={18} /><a href={instagram} target="_blank" rel="noreferrer">{business.instagram}</a></li>}
              {website && <li><Icon name="globe" size={18} /><a href={website} target="_blank" rel="noreferrer">{website.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')}</a></li>}
              {catalog && <li><Icon name="list" size={18} /><a href={catalog} target="_blank" rel="noreferrer">Ver catálogo completo</a></li>}
              <li><Icon name="card" size={18} /><span>{payments ?? 'Pregunta las formas de pago por WhatsApp'}</span></li>
              <li><Icon name="delivery" size={18} /><span>{delivery ?? 'Pregunta las opciones de entrega por WhatsApp'}</span></li>
            </ul>
          </section>

          {points.length > 0 && <section className="profile-card">
            <h2>Puntos de entrega</h2>
            <ul className="profile-points">
              {points.map((point, index) => <li key={`${point.name}-${index}`}>
                <strong>{point.name}</strong>
                <span className="profile-point-meta">{[point.type, deliveryPointSchedule(point)].filter(Boolean).join(' · ')}</span>
                {point.details && <span className="profile-point-details">{point.details}</span>}
              </li>)}
            </ul>
          </section>}
        </aside>
      </div>
    </main>
    {canEdit && action && <ProfileProductDialog slug={business.slug} action={action} onClose={() => setAction(null)} onSaved={() => {
      setAction(null)
      onChange()
    }} />}
    {canEdit && businessAction === 'delete' && <AccountDeleteDialog business={business} onClose={() => setBusinessAction(null)}
      onDeleted={() => navigate('/', { replace: true })} />}
    {whatsapp && <a className="profile-cta-bar" href={whatsapp} target="_blank" rel="noreferrer">
      <Icon name="whatsapp" size={20} /> Pedir por WhatsApp
    </a>}
  </div>
}

function DemoProfile({ slug }: { slug: string }) {
  const profile = getProfile(slug)
  const [tab, setTab] = useState<'productos' | 'acerca'>('productos')
  const [shared, setShared] = useState(false)

  if (!profile) {
    return (
      <main className="route-notice">
        <h1>No encontramos ese negocio</h1>
        <p>Puede que el enlace esté incompleto o que el negocio ya no esté publicado.</p>
        <Link to="/buscar">Buscar otros negocios</Link>
      </main>
    )
  }

  const { business } = profile
  const message = `Hola, vi ${business.name} en Cerquita. ¿Me puedes dar más información?`
  const instagramHandle = profile.instagram.replace('@', '')
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(profile.address)}`

  async function shareProfile() {
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title: business.name, text: business.description, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setShared(true)
      window.setTimeout(() => setShared(false), 2200)
    } catch {
      setShared(false)
    }
  }

  return (
    <div className="profile-page">
      <NavBar />

      <main className="profile-main">
        <div className="profile-mobile-head">
          <div>
            <h1>{business.name}</h1>
            <p>{business.category}</p>
          </div>
          <a
            className="profile-mobile-wa"
            href={whatsappLink(profile.whatsapp, message)}
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="whatsapp" size={18} />
            WhatsApp
          </a>
        </div>

        <div className="profile-grid">
          <div className="profile-column">
            <section className="profile-gallery" aria-label="Fotos del negocio">
              <figure className="profile-gallery-main">
                <img src={profile.gallery[0]} alt={`Especialidad de ${business.name}`} />
                <figcaption className="profile-gallery-badge">Especialidad de la casa</figcaption>
              </figure>
              <figure className="profile-gallery-side">
                <img src={profile.gallery[1]} alt={`Productos de ${business.name}`} />
              </figure>
              <figure className="profile-gallery-side">
                <img src={profile.gallery[2]} alt={`Más productos de ${business.name}`} />
                <figcaption className="profile-gallery-more">
                  <Icon name="image" size={16} />
                  Ver fotos
                </figcaption>
              </figure>
            </section>

            <section className="profile-about">
              <img className="profile-avatar" src={profile.avatar} alt="" />
              <div>
                <div className="profile-about-head">
                  <h2>Sobre {profile.ownerName}</h2>
                  <span className="profile-owner-tag">{profile.ownerTag}</span>
                </div>
                <p>{profile.about}</p>
              </div>
            </section>

            <div className="profile-tabs" role="tablist" aria-label="Secciones del negocio">
              <button
                type="button"
                role="tab"
                id="tab-productos"
                aria-selected={tab === 'productos'}
                aria-controls="panel-productos"
                className={tab === 'productos' ? 'profile-tab is-active' : 'profile-tab'}
                onClick={() => setTab('productos')}
              >
                Productos
              </button>
              <button
                type="button"
                role="tab"
                id="tab-acerca"
                aria-selected={tab === 'acerca'}
                aria-controls="panel-acerca"
                className={tab === 'acerca' ? 'profile-tab is-active' : 'profile-tab'}
                onClick={() => setTab('acerca')}
              >
                Acerca de
              </button>
            </div>

            {tab === 'productos' ? (
              <section
                id="panel-productos"
                role="tabpanel"
                aria-labelledby="tab-productos"
                className="profile-products"
              >
                {profile.products.length > 0 ? (
                  profile.products.map((product) => (
                    <article key={product.name} className="profile-product">
                      <img src={product.image} alt="" loading="lazy" />
                      <div className="profile-product-body">
                        <h3>{product.name}</h3>
                        <p>{product.description}</p>
                        {product.price && <span className="profile-price">{product.price}</span>}
                      </div>
                    </article>
                  ))
                ) : (
                  <p className="profile-empty">
                    Este negocio todavía no publica productos. Escríbele por WhatsApp para
                    preguntar qué tiene disponible.
                  </p>
                )}
              </section>
            ) : (
              <section
                id="panel-acerca"
                role="tabpanel"
                aria-labelledby="tab-acerca"
                className="profile-about-panel"
              >
                <h2>Acerca de {business.name}</h2>
                <p>{profile.about}</p>
                <dl>
                  <div>
                    <dt>Zona</dt>
                    <dd>{profile.address}</dd>
                  </div>
                  <div>
                    <dt>Pagos</dt>
                    <dd>{profile.paymentMethods}</dd>
                  </div>
                  <div>
                    <dt>Entrega</dt>
                    <dd>{profile.delivery}</dd>
                  </div>
                  <div>
                    <dt>Puntos de entrega</dt>
                    <dd>{profile.deliveryPoints.join(' · ')}</dd>
                  </div>
                </dl>
              </section>
            )}
          </div>

          <aside className="profile-sidebar" aria-label="Información de contacto">
            <section className="profile-card profile-card-identity">
              <h1>{business.name}</h1>
              <p className="profile-subtitle">{business.category}</p>

              <div className="profile-actions">
                <a
                  className="profile-action"
                  href={whatsappLink(profile.whatsapp, message)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span className="profile-action-icon is-whatsapp">
                    <Icon name="whatsapp" size={20} />
                  </span>
                  WhatsApp
                </a>
                <a className="profile-action" href={phoneLink(profile.whatsapp)}>
                  <span className="profile-action-icon">
                    <Icon name="phone" size={20} />
                  </span>
                  Llamar
                </a>
                <a
                  className="profile-action"
                  href={mapsLink}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span className="profile-action-icon">
                    <Icon name="pin" size={20} />
                  </span>
                  Cómo llegar
                </a>
                <button type="button" className="profile-action" onClick={shareProfile}>
                  <span className="profile-action-icon">
                    <Icon name="share" size={20} />
                  </span>
                  {shared ? '¡Copiado!' : 'Compartir'}
                </button>
              </div>

              <p className="profile-hours">
                <span className="profile-status-dot" />
                <strong>Abierto</strong>
                <span aria-hidden="true">·</span>
                Cierra a las {business.closes}
              </p>
            </section>

            <section className="profile-card">
              <div className="profile-card-head">
                <h2>Ubicación</h2>
                <span className="profile-card-note">Zona aproximada</span>
              </div>
              <img className="profile-map" src={profile.mapImage} alt="Mapa de la zona aproximada" />
              <p className="profile-address">
                <Icon name="pin" size={18} />
                {profile.address}
              </p>
            </section>

            <section className="profile-card">
              <h2>Contacto y detalles</h2>
              <ul className="profile-details">
                <li>
                  <Icon name="phone" size={18} />
                  <a href={`tel:${profile.whatsapp.replace(/\s/g, '')}`}>{profile.whatsapp}</a>
                </li>
                <li>
                  <Icon name="instagram" size={18} />
                  <a
                    href={`https://instagram.com/${instagramHandle}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {profile.instagram}
                  </a>
                </li>
                <li>
                  <Icon name="globe" size={18} />
                  <a href={`https://${profile.website}`} target="_blank" rel="noreferrer">
                    {profile.website}
                  </a>
                </li>
                <li>
                  <Icon name="card" size={18} />
                  <span>{profile.paymentMethods}</span>
                </li>
                <li>
                  <Icon name="delivery" size={18} />
                  <span>{profile.delivery}</span>
                </li>
              </ul>
            </section>

            <section className="profile-card">
              <h2>Puntos de Entrega</h2>
              <ul className="profile-points">
                {profile.deliveryPoints.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      </main>

      <a
        className="profile-cta-bar"
        href={whatsappLink(profile.whatsapp, message)}
        target="_blank"
        rel="noreferrer"
      >
        <Icon name="whatsapp" size={20} />
        Pedir por WhatsApp
      </a>
    </div>
  )
}
