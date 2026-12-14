import { useState } from 'react'
import type { FormEvent } from 'react'
import { createSearchParams, Link, useNavigate } from 'react-router-dom'
import { APP_NAME } from '../config/brand'
import { BusinessMorphCard } from '../components/business-morph-card'
import { NavBar } from '../components/layout/NavBar'
import { asset as imageAsset } from '../lib/assets'
import './landing.css'

// Los iconos siguen en public/; las fotos viven en src/assets (ver lib/assets.ts).
const iconAsset = (name: string) => `${import.meta.env.BASE_URL}cerquita-inicio/${name}`

const categories = [
  ['Comida', 'comida'], ['Postres', 'postres'], ['Belleza', 'belleza'],
  ['Ropa', 'ropa'], ['Manualidades', 'manualidades'], ['Servicios', 'servicios'],
]

const steps = [
  ['Busca', 'busca', 'Explora por categoría o escribe lo que necesitas hoy: desde antojitos hasta arreglo de ropa.'],
  ['Encuentra en el mapa', 'mapa', 'Ubica los negocios más cercanos a tu casa o trabajo y revisa sus horarios de atención.'],
  ['Contacta por WhatsApp', 'whatsapp', 'Haz tu pedido o agenda tu cita directamente con el negocio, sin intermediarios.'],
]

const featured = [
  {
    name: 'Antojitos Doña Lupita', slug: 'antojitos-dona-lupita', category: 'Comida',
    photo: 'antojitos', distance: '350 m', schedule: 'Lun - Sáb',
    description: 'Quesadillas, sopes y gorditas hechos al momento con masa azul.',
  },
  {
    name: 'Estudio Bella Nails', slug: 'estudio-bella-nails', category: 'Belleza',
    photo: 'bella-nails', distance: '520 m', schedule: 'Mar - Dom',
    description: 'Uñas acrílicas, gelish y diseño personalizado con cita previa.',
  },
  {
    name: 'Postres La Abejita', slug: 'postres-la-abejita', category: 'Postres',
    photo: 'la-abejita', distance: '780 m', schedule: 'Todos los días',
    description: 'Pasteles de tres leches, flan napolitano y galletas por pedido.',
  },
  {
    name: 'Bazar Colibrí', slug: 'bazar-colibri', category: 'Ropa',
    photo: 'bazar-colibri', distance: '1.1 km', schedule: 'Jue - Dom',
    description: 'Ropa pre-loved en excelente estado, accesorios y bolsas tejidas.',
  },
]

function Icon({ name }: { name: string }) {
  return <img className="landing-icon" src={iconAsset(`${name}.svg`)} alt="" />
}

export function Landing() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = query.trim()
    navigate({ pathname: '/mapa', search: term ? `?${createSearchParams({ q: term })}` : '' })
  }

  return (
    <div className="landing">
      <img className="landing-map" src={imageAsset('map-hero.svg')} alt="" aria-hidden="true" />
      <NavBar />

      <main className="landing-main">
        <div className="landing-container">
          <section className="landing-hero" aria-labelledby="landing-title">
            <div className="landing-hero-copy">
              <p className="landing-kicker"><Icon name="comercio-local" /> Comercio local en tu colonia</p>
              <h1 id="landing-title">
                Lo hecho <span className="landing-title-brand">{APP_NAME}</span> de ti, por gente como tú
                <svg className="landing-title-sparkle" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 0l2.4 9.6L24 12l-9.6 2.4L12 24l-2.4-9.6L0 12l9.6-2.4z" />
                </svg>
              </h1>
              <p className="landing-intro">Descubre comida casera, postres, belleza, ropa y servicios increíbles a unas cuadras de tu casa. Conecta directo por WhatsApp y fortalece tu comunidad.</p>
              <form className="landing-search" role="search" onSubmit={handleSearch}>
                <label className="landing-search-field">
                  <Icon name="busqueda" />
                  <span className="visually-hidden">Buscar negocios locales</span>
                  <input type="search" name="q" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="¿Qué se te antoja hoy? Comida, uñas, ropa..." />
                </label>
                <button className="landing-primary landing-search-button" type="submit">
                  {query.trim() ? 'Ver en el mapa' : 'Buscar cerca de mí'}
                </button>
              </form>
              <ul className="landing-trust">
                <li><Icon name="sin-comisiones" /> Sin comisiones ocultas</li>
                <li><Icon name="trato-directo" /> Trato directo por WhatsApp</li>
              </ul>
            </div>
            <div className="landing-hero-media">
              <div className="landing-hero-map">
                <img className="landing-map-image" src={imageAsset('map-hero.svg')} alt="Mapa de la colonia con la zona aproximada de los negocios" fetchPriority="high" />
                {/* Zona aproximada: anillos concéntricos con el pin al centro. */}
                <span className="landing-map-pin" aria-hidden="true">
                  <span className="landing-pin-ring landing-pin-ring-4" />
                  <span className="landing-pin-ring landing-pin-ring-3" />
                  <span className="landing-pin-ring landing-pin-ring-2" />
                  <span className="landing-pin-ring landing-pin-ring-1" />
                  <img className="landing-pin-logo" src={imageAsset('logo-cerquita.png')} alt="" />
                </span>
              </div>
            </div>
          </section>

          <section className="landing-categories" aria-labelledby="category-title">
            <div className="landing-section-row">
              <h2 id="category-title">Categorías populares</h2>
              <Link className="landing-link" to="/buscar">Explorar todas <Icon name="explorar" /></Link>
            </div>
            <ul className="landing-category-list">
              {categories.map(([label, key]) => (
                <li key={key}>
                  <Link className="landing-category" to={`/buscar?${createSearchParams({ category: label })}`}>
                    <Icon name={key} /> {label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="landing-how" aria-labelledby="how-title">
          <div className="landing-container landing-how-inner">
            <div className="landing-how-heading">
              <h2 id="how-title">Cómo funciona</h2>
              <p>Apoyar a los negocios de tu colonia es tan fácil como mandar un mensaje.</p>
            </div>
            <ol className="landing-steps">
              {steps.map(([title, icon, description], index) => (
                <li className="landing-step" key={icon}>
                  {icon === 'whatsapp' ? (
                    <span className="landing-icon-bubble landing-icon-bubble-whatsapp">
                      <img className="landing-icon" src={imageAsset('paso-whatsapp.svg')} alt="" />
                    </span>
                  ) : (
                    <span className="landing-icon-bubble"><Icon name={`paso-${icon}`} /></span>
                  )}
                  <div>
                    <p className="landing-step-number">PASO {index + 1}</p>
                    <h3>{index + 1}. {title}</h3>
                    <p>{description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div className="landing-container">
          <section className="landing-featured" aria-labelledby="featured-title">
            <div className="landing-section-row">
              <div>
                <h2 id="featured-title">Negocios destacados cerca de ti</h2>
                <p>Recomendados por tus vecinos en tu colonia</p>
              </div>
              <Link className="landing-link" to="/mapa">Ver todos en el mapa <Icon name="todos-en-mapa" /></Link>
            </div>
            <div className="landing-businesses">
              {featured.map((business) => (
                <BusinessMorphCard
                  key={business.slug}
                  name={business.name}
                  category={business.category}
                  description={business.description}
                  image={imageAsset(`${business.photo}-18e626.png`)}
                  href={`/negocio/${business.slug}`}
                />
              ))}
            </div>
          </section>
        </div>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-row">
          <div>
            <p><strong>{APP_NAME}</strong> <span aria-hidden="true">·</span> Hecho con cariño para el comercio local en México.</p>
            <nav className="landing-footer-links" aria-label="Navegación del pie de página">
              <Link to="/">Inicio</Link>
              <Link to="/mapa">Mapa</Link>
              <Link to="/buscar">Buscar</Link>
              <Link to="/nuestra-historia">Nuestra Historia</Link>
              <Link to="/vender">Registrar mi negocio</Link>
            </nav>
          </div>
          <p className="landing-footer-note">Nota de privacidad: Tu ubicación se usa únicamente para mostrarte negocios cercanos. Nunca compartimos tus datos personales con terceros.</p>
        </div>
      </footer>
    </div>
  )
}
