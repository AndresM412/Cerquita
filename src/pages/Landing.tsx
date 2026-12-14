import { useState } from 'react'
import type { FormEvent } from 'react'
import { createSearchParams, Link, useNavigate } from 'react-router-dom'
import { APP_NAME } from '../config/brand'
import { SellerAccessLinks } from '../components/SellerAccessLinks'
import './landing.css'

const asset = (name: string) => `${import.meta.env.BASE_URL}cerquita-inicio/${name}`

const categories = [
  ['Comida', 'comida'], ['Postres', 'postres'], ['Belleza', 'belleza'],
  ['Ropa', 'ropa'], ['Manualidades', 'manualidades'], ['Servicios', 'servicios'],
]

const steps = [
  ['Busca', 'busca', 'Explora por categoría o escribe lo que necesitas hoy: desde antojitos hasta arreglo de ropa.'],
  ['Encuentra en el mapa', 'mapa', 'Ubica los negocios más cercanos a tu casa o trabajo y revisa sus horarios de atención.'],
  ['Contacta por WhatsApp', 'contacta', 'Haz tu pedido o agenda tu cita directamente con el negocio, sin intermediarios.'],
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
  return <img className="landing-icon" src={asset(`${name}.svg`)} alt="" />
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
      <header className="landing-header">
        <div className="landing-header-row landing-container">
          <Link className="landing-brand" to="/">
            <span className="landing-brand-icon"><Icon name="marca" /></span>
            {APP_NAME}
          </Link>
          <nav className="landing-nav" aria-label="Navegación principal">
            <Link to="/" aria-current="page">Inicio</Link>
            <Link to="/mapa">Mapa</Link>
            <Link to="/buscar">Buscar</Link>
          </nav>
          <SellerAccessLinks
            className="landing-account"
            loginClassName="landing-login"
            primaryClassName="landing-primary landing-register"
          />
        </div>
      </header>

      <main className="landing-main landing-container">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-hero-copy">
            <p className="landing-kicker"><Icon name="comercio-local" /> Comercio local en tu colonia</p>
            <h1 id="landing-title">Lo hecho cerca de ti, por <span>gente como tú</span></h1>
            <p className="landing-intro">Descubre comida casera, postres, belleza, ropa y servicios increíbles a unas cuadras de tu casa. Conecta directo por WhatsApp y fortalece tu comunidad.</p>
            <form className="landing-search" role="search" onSubmit={handleSearch}>
              <label className="landing-search-field">
                <Icon name="busqueda" />
                <span className="visually-hidden">Buscar negocios locales</span>
                <input type="search" name="q" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="¿Qué se te antoja hoy? Comida, uñas, ropa..." />
              </label>
              <button className="landing-primary" type="submit">
                <Icon name="ver-mapa" /> {query.trim() ? 'Ver en el mapa' : 'Buscar cerca de mí'}
              </button>
            </form>
            <ul className="landing-trust">
              <li><Icon name="sin-comisiones" /> Sin comisiones ocultas</li>
              <li><Icon name="trato-directo" /> Trato directo por WhatsApp</li>
            </ul>
          </div>
          <div className="landing-hero-media">
            <img className="landing-hero-photo" src={asset('hero-74749f.png')} alt="Una emprendedora en su negocio local" fetchPriority="high" />
            <div className="landing-community">
              <span className="landing-icon-bubble"><Icon name="comunidad" /></span>
              <div><strong>Negocios verificados</strong><p>Apoya el talento de tu colonia</p></div>
            </div>
          </div>
        </section>

        <section className="landing-categories" aria-labelledby="category-title">
          <div className="landing-section-row">
            <h2 id="category-title">Categorías populares</h2>
            <Link className="landing-link" to="/buscar">Explorar todas <Icon name="explorar" /></Link>
          </div>
          <ul className="landing-category-list">
            {categories.map(([label, key], index) => (
              <li key={key}>
                <Link className={index === 0 ? 'landing-category landing-category-highlight' : 'landing-category'} to={`/buscar?${createSearchParams({ category: label })}`}>
                  <Icon name={key} /> {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="landing-how" aria-labelledby="how-title">
          <div className="landing-how-heading">
            <h2 id="how-title">Cómo funciona</h2>
            <p>Apoyar a los negocios de tu colonia es tan fácil como mandar un mensaje.</p>
          </div>
          <ol className="landing-steps">
            {steps.map(([title, icon, description], index) => (
              <li className="landing-step" key={icon}>
                <span className="landing-icon-bubble"><Icon name={`paso-${icon}`} /></span>
                <div>
                  <p className="landing-step-number">PASO {index + 1}</p>
                  <h3>{index + 1}. {title}</h3>
                  <p>{description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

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
              <article className="landing-business" key={business.slug}>
                <div className="landing-business-media">
                  <img className="landing-business-photo" src={asset(`${business.photo}-18e626.png`)} alt="" loading="lazy" />
                  <span className="landing-verified"><Icon name="verificado" /> Verificado</span>
                </div>
                <div className="landing-business-body">
                  <div className="landing-business-meta">
                    <span>{business.category}</span>
                    <span><Icon name="distancia" /> {business.distance}</span>
                  </div>
                  <h3>{business.name}</h3>
                  <p>{business.description}</p>
                  <div className="landing-business-footer">
                    <span>{business.schedule}</span>
                    <Link className="landing-link" to={`/negocio/${business.slug}`} aria-label={`Ver perfil de ${business.name}`}>
                      Ver perfil <Icon name="ver-perfil" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-row">
          <p><strong>{APP_NAME}</strong> <span aria-hidden="true">·</span> Hecho con cariño para el comercio local en México.</p>
          <p>Nota de privacidad: Tu ubicación se usa únicamente para mostrarte negocios cercanos. Nunca compartimos tus datos personales con terceros.</p>
        </div>
      </footer>
    </div>
  )
}
