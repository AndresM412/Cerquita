import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MapCardSkeleton } from '../components/Skeleton'
import { Icon } from '../components/Icon'
import { NavBar } from '../components/layout/NavBar'
import { useGeolocation, type GeolocationState } from '../hooks/useGeolocation'
import { useNearbyBusinesses } from '../hooks/useNearbyBusinesses'
import { usePhotoUrl } from '../hooks/usePhotoUrl'
import type { NearbyBusiness } from '../lib/amplify-client'
import type { LatLng } from '../lib/geo'
import { getOpenStatus } from '../lib/hours'
import {
  DEFAULT_SEARCH_RADIUS_KM,
  DEMO_CENTER,
  MAX_SEARCH_RADIUS_KM,
  formatDistance,
  isFarFromDemo,
  resolveOrigin,
  showsExactPin,
  type OriginKind,
} from '../lib/map-features'
import './map.css'

// MapLibre pesa: se descarga solo al abrir el mapa, no en la landing
const CerquitaMap = lazy(() => import('../components/map/CerquitaMap').then((m) => ({ default: m.CerquitaMap })))

const FILTERS = {
  'Abierto ahora': (b: NearbyBusiness) => getOpenStatus(b.hours).open,
  '< 1 km': (b: NearbyBusiness) => b.distanceKm < 1,
} satisfies Record<string, (b: NearbyBusiness) => boolean>

type FilterName = keyof typeof FILTERS
const FILTER_NAMES = Object.keys(FILTERS) as FilterName[]

export function MapPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const text = searchParams.get('q') ?? ''
  const [query, setQuery] = useState(text)
  const [activeFilters, setActiveFilters] = useState<FilterName[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const cardRefs = useRef(new Map<string, HTMLElement>())

  const geo = useGeolocation()
  /** Punto elegido con "Buscar en esta zona" (o "Ver la zona de la demo"); null = tu ubicación */
  const [explore, setExplore] = useState<LatLng | null>(null)
  /** Con "Buscar en esta zona" el radio cubre lo que se ve; si no, el de siempre */
  const [exploreRadius, setExploreRadius] = useState(DEFAULT_SEARCH_RADIUS_KM)
  const { origin, kind, outsideMexico } = resolveOrigin(explore, geo.position)
  const radiusKm = kind === 'explore' ? exploreRadius : DEFAULT_SEARCH_RADIUS_KM
  const { businesses, loading, error } = useNearbyBusinesses({ ...origin, text, radiusKm })

  const visible = useMemo(
    () =>
      businesses.filter(
        (b): b is NearbyBusiness & { id: string } => !!b.id && activeFilters.every((name) => FILTERS[name](b)),
      ),
    [businesses, activeFilters],
  )

  // Al tocar un círculo o pin, la tarjeta se asoma en la lista (con el mouse en la lista, no se mueve)
  function selectFromMap(id: string | null) {
    setSelectedId(id)
    if (id) cardRefs.current.get(id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  function searchFrom(point: LatLng | null, radius = DEFAULT_SEARCH_RADIUS_KM) {
    setExplore(point)
    setExploreRadius(radius)
    setSelectedId(null)
  }

  function goToMyLocation() {
    searchFrom(null)
    geo.locate()
  }

  function toggleFilter(filter: FilterName) {
    setActiveFilters((current) =>
      current.includes(filter) ? current.filter((item) => item !== filter) : [...current, filter],
    )
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = query.trim()
    setSearchParams(term ? { q: term } : {})
    setSelectedId(null)
  }

  const where = kind === 'user' ? 'cerca de ti' : 'en esta zona'
  const summary = text
    ? `${visible.length} ${visible.length === 1 ? 'resultado' : 'resultados'} para “${text}” ${where}`
    : `${visible.length} ${visible.length === 1 ? 'negocio' : 'negocios'} ${where}`
  const farFromBusinesses = businesses.length === 0 && !text && isFarFromDemo(origin)

  return (
    <div className="map-page">
      <NavBar />

      <main className="map-layout">
        <aside className="map-panel" aria-label="Resultados de negocios">
          <div className="map-panel-head">
            <form className="map-search" role="search" onSubmit={handleSearch}>
              <Icon name="search" size={20} className="map-search-icon" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Buscar negocios por producto o categoría"
                placeholder="Buscar tamales, pasteles, uñas..."
              />
            </form>
          </div>

          <div className="map-chips" role="group" aria-label="Filtros de búsqueda">
            {FILTER_NAMES.map((filter) => (
              <button
                key={filter}
                type="button"
                className={activeFilters.includes(filter) ? 'map-chip is-active' : 'map-chip'}
                aria-pressed={activeFilters.includes(filter)}
                onClick={() => toggleFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>

          {!loading && !error && (
            <div className="map-results-bar">
              <p>{summary}</p>
              <span className="map-sort">Más cercanos primero</span>
            </div>
          )}

          <OriginNotice
            kind={kind}
            geoStatus={geo.status}
            outsideMexico={outsideMexico}
            radiusKm={radiusKm}
            canGoBack={!!geo.position && !outsideMexico}
            onGoBack={goToMyLocation}
          />

          <div className="map-cards" aria-live="polite" aria-busy={loading}>
            {loading && <div className="map-skeleton" role="status" aria-label="Buscando negocios cerca…">
              {[0, 1, 2, 3].map((i) => <MapCardSkeleton key={i} />)}
            </div>}

            {error && (
              <p className="map-state map-state-error" role="alert">
                No pudimos cargar los negocios. Revisa tu conexión e inténtalo de nuevo.
              </p>
            )}

            {!loading && !error && visible.length === 0 && (
              <div className="map-state">
                {businesses.length > 0 ? (
                  <p>Ningún negocio cumple esos filtros. Prueba quitando alguno.</p>
                ) : farFromBusinesses ? (
                  <>
                    <p>Todavía no hay negocios registrados cerca de aquí.</p>
                    <button type="button" className="map-state-action" onClick={() => searchFrom(DEMO_CENTER)}>
                      Ver la zona de la demo (CDMX)
                    </button>
                  </>
                ) : (
                  <p>No encontramos negocios por aquí. Prueba con otra palabra o mueve el mapa.</p>
                )}
              </div>
            )}

            {!loading &&
              visible.map((business) => (
                <MapCard
                  key={business.id}
                  business={business}
                  selected={business.id === selectedId}
                  onSelect={() => setSelectedId(business.id)}
                  cardRef={(element) => {
                    if (element) cardRefs.current.set(business.id, element)
                    else cardRefs.current.delete(business.id)
                  }}
                />
              ))}
          </div>
        </aside>

        <section className="map-canvas" aria-label="Mapa de negocios cercanos">
          <Suspense fallback={<div className="map-state">Cargando mapa…</div>}>
            <CerquitaMap
              businesses={visible}
              origin={origin}
              originKind={kind}
              radiusKm={radiusKm}
              selectedId={selectedId}
              onSelect={selectFromMap}
              onLocate={goToMyLocation}
              onSearchArea={searchFrom}
            />
          </Suspense>
        </section>
      </main>
    </div>
  )
}

type OriginNoticeProps = {
  kind: OriginKind
  geoStatus: GeolocationState['status']
  outsideMexico: boolean
  radiusKm: number
  canGoBack: boolean
  onGoBack: () => void
}

/** Explica desde dónde (y qué tan lejos) se están buscando los negocios. */
function OriginNotice({ kind, geoStatus, outsideMexico, radiusKm, canGoBack, onGoBack }: OriginNoticeProps) {
  let message: string
  if (kind === 'user') message = `Negocios a ${radiusKm} km de tu ubicación.`
  else if (kind === 'explore')
    message =
      radiusKm >= MAX_SEARCH_RADIUS_KM
        ? `Buscando a ${radiusKm} km del centro del mapa (lo más lejos posible). Acerca el mapa para ver una zona con más detalle.`
        : `Buscando a ${radiusKm} km del centro del mapa.`
  else if (outsideMexico)
    message = 'Cerquita por ahora funciona solo en México: te mostramos la Ciudad de México. Busca otro lugar arriba del mapa.'
  else if (geoStatus === 'asking') message = 'Buscando tu ubicación…'
  else message = 'No pudimos ver tu ubicación: te mostramos Narvarte, CDMX. Busca tu zona arriba del mapa.'

  return (
    <p className="map-notice">
      <Icon name={kind === 'user' ? 'locate' : 'info'} size={16} />
      <span>
        {message}
        {kind === 'explore' && canGoBack && (
          <>
            {' '}
            <button type="button" className="map-notice-action" onClick={onGoBack}>
              Volver a mi ubicación
            </button>
          </>
        )}
      </span>
    </p>
  )
}

type MapCardProps = {
  business: NearbyBusiness
  selected: boolean
  onSelect: () => void
  cardRef: (element: HTMLElement | null) => void
}

function MapCard({ business, selected, onSelect, cardRef }: MapCardProps) {
  const photo = usePhotoUrl(business.photoKeys?.[0])
  const status = getOpenStatus(business.hours)

  return (
    <article
      ref={cardRef}
      className={selected ? 'map-card is-selected' : 'map-card'}
      onMouseEnter={onSelect}
      onFocus={onSelect}
    >
      {photo ? (
        <img className="map-card-photo" src={photo} alt={`Foto de ${business.name}`} />
      ) : (
        <span className="map-card-photo" aria-hidden="true" />
      )}
      <div className="map-card-body">
        <div className="map-card-title">
          <h3>
            {business.name}
            {business.verificationStatus === 'VERIFIED' && (
              <Icon
                name="check-circle"
                size={18}
                className="map-card-verified"
                role="img"
                aria-hidden={false}
                aria-label="Verificado"
              />
            )}
          </h3>
        </div>
        <p className="map-card-meta">
          {formatDistance(business.distanceKm)}
          {showsExactPin(business) ? '' : ' aprox.'} <span aria-hidden="true">·</span>{' '}
          {status.open ? (
            <>
              <span className="map-open">Abierto</span> <span aria-hidden="true">·</span> cierra {status.closesAt}
            </>
          ) : (
            <>
              <span className="map-closed">Cerrado</span>
              {status.opensAt && (
                <>
                  {' '}
                  <span aria-hidden="true">·</span> abre {status.opensAt}
                </>
              )}
            </>
          )}
        </p>
        {business.zoneLabel && <p className="map-card-zone">{business.zoneLabel}</p>}
        <Link className="map-card-cta" to={`/negocio/${business.slug}`}>
          Ver perfil
        </Link>
      </div>
    </article>
  )
}
