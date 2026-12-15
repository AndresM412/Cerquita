import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { createSearchParams, Link, useNavigate } from 'react-router-dom'
import { APP_NAME } from '../config/brand'
import { BusinessMorphCard } from '../components/business-morph-card'
import { Footer } from '../components/layout/Footer'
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

// Pines decorativos que aparecen sobre el mapa del hero. Las posiciones son
// fijas (se ven bien en el mapa y dejan libre el pin central); lo aleatorio es
// cuál toca y cuándo aparece. Hay más aproximados para reforzar la idea de zona.
const PIN_SPOTS = [
  { left: '12%', top: '16%' },
  { left: '26%', top: '38%' },
  { left: '18%', top: '70%' },
  { left: '34%', top: '84%' },
  { left: '44%', top: '14%' },
  { left: '62%', top: '22%' },
  { left: '72%', top: '52%' },
  { left: '86%', top: '30%' },
  { left: '84%', top: '78%' },
  { left: '56%', top: '80%' },
]
const MAX_LIVE_PINS = 3
const PIN_LIFETIME_MS = 4000
const PIN_SPAWN_MIN_MS = 1500
const PIN_SPAWN_MAX_MS = 2500

type LivePin = { id: number; spot: number; kind: 'exact' | 'approx' }

// Con movimiento reducido se muestran unos pines fijos, sin animación (ver CSS).
const STILL_PINS: LivePin[] = [
  { id: -1, spot: 0, kind: 'approx' },
  { id: -2, spot: 5, kind: 'exact' },
  { id: -3, spot: 8, kind: 'approx' },
]

function LandingMapPins() {
  const hostRef = useRef<HTMLSpanElement>(null)
  const [pins, setPins] = useState<LivePin[]>([])
  const [inView, setInView] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  // Solo anima mientras el mapa del hero está en pantalla.
  useEffect(() => {
    const host = hostRef.current
    if (!host || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const observer = new IntersectionObserver((entries) => setInView(entries[0]?.isIntersecting ?? false))
    observer.observe(host)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (reducedMotion || !inView) return

    const activeSpots = new Set<number>()
    const removeTimers = new Set<number>()
    let nextId = 0
    let spawnCount = 0
    let spawnTimer: number | undefined

    const spawn = () => {
      spawnTimer = window.setTimeout(() => {
        const free = PIN_SPOTS.map((_, index) => index).filter((index) => !activeSpots.has(index))
        if (activeSpots.size < MAX_LIVE_PINS && free.length > 0) {
          const spot = free[Math.floor(Math.random() * free.length)]
          // Más aproximados, pero uno exacto cada tercero para que siempre se vean ambos.
          const kind = spawnCount++ % 3 === 2 ? 'exact' : 'approx'
          const id = nextId++
          activeSpots.add(spot)
          setPins((current) => [...current, { id, spot, kind }])
          const removeTimer = window.setTimeout(() => {
            activeSpots.delete(spot)
            removeTimers.delete(removeTimer)
            setPins((current) => current.filter((pin) => pin.id !== id))
          }, PIN_LIFETIME_MS)
          removeTimers.add(removeTimer)
        }
        spawn()
      }, PIN_SPAWN_MIN_MS + Math.random() * (PIN_SPAWN_MAX_MS - PIN_SPAWN_MIN_MS))
    }

    spawn()
    return () => {
      window.clearTimeout(spawnTimer)
      removeTimers.forEach((timer) => window.clearTimeout(timer))
      setPins([])
    }
  }, [inView, reducedMotion])

  const visiblePins = reducedMotion ? STILL_PINS : pins

  return (
    <span className="landing-map-pins" ref={hostRef} aria-hidden="true">
      {visiblePins.map((pin) => (
        <span className={`landing-live-pin landing-live-pin-${pin.kind}`} key={pin.id} style={PIN_SPOTS[pin.spot]}>
          <span className="landing-live-pin-body">
            {pin.kind === 'approx' && <span className="landing-live-pin-zone" />}
            <img className="landing-live-pin-image" src={imageAsset(pin.kind === 'approx' ? 'pin-aproximado.png' : 'pin-exacto.png')} alt="" />
          </span>
        </span>
      ))}
    </span>
  )
}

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
              <p className="landing-intro">Descubre negocios increíbles a unas cuadras de tu casa.</p>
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
                {/* Pines decorativos que van apareciendo solos sobre el mapa. */}
                <LandingMapPins />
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

      <Footer />
    </div>
  )
}
