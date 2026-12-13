import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { getProfile } from '../data/demo'
import { phoneLink, whatsappLink } from '../lib/contact'
import './profile.css'

export function ProfilePage() {
  const { slug = '' } = useParams()
  const profile = getProfile(slug)
  const navigate = useNavigate()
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
      <header className="profile-topbar">
        <button type="button" className="profile-back" onClick={() => navigate(-1)}>
          <Icon name="arrow-left" size={20} />
          Volver
        </button>
        <nav className="profile-breadcrumb" aria-label="Ruta de navegación">
          <Link to="/" className="profile-breadcrumb-brand">
            Cerquita
          </Link>
          <span aria-hidden="true">/</span>
          <Link to="/buscar">Explorar</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/buscar?q=${encodeURIComponent(business.category)}`}>{business.category}</Link>
          <span aria-hidden="true">/</span>
          <span>{business.zone}</span>
        </nav>
      </header>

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
