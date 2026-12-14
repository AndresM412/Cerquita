import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { Footer } from '../components/layout/Footer'
import { NavBar } from '../components/layout/NavBar'
import { APP_NAME } from '../config/brand'
import { useAiSearch } from '../hooks/useAiSearch'
import { useGeolocation } from '../hooks/useGeolocation'
import { useNearbyBusinesses } from '../hooks/useNearbyBusinesses'
import { usePhotoUrl } from '../hooks/usePhotoUrl'
import type { NearbyBusiness } from '../lib/amplify-client'
import { AI_MAX_TEXT_LENGTH } from '../lib/search-intent'
import { normalizePhone, whatsappLink } from '../lib/contact'
import { getOpenStatus, parseHours } from '../lib/hours'
import { DEMO_CENTER, formatDistance, resolveOrigin } from '../lib/map-features'
import { filterSearchResults, getSearchCategories } from '../lib/search-results'
import '../components/business-card.css'
import './search.css'
import './search-live.css'
import './search-ai.css'

const SEARCH_RADIUS_KM = 5

export function SearchPage() {
  const [attempt, setAttempt] = useState(0)
  return <SearchResults key={attempt} onRetry={() => setAttempt((value) => value + 1)} />
}

function SearchResults({ onRetry }: { onRetry: () => void }) {
  const [params, setParams] = useSearchParams()
  const text = params.get('q')?.trim() ?? ''
  const [query, setQuery] = useState(text)
  const category = params.get('category')?.trim() ?? ''
  const geo = useGeolocation()
  const [useDemo, setUseDemo] = useState(false)
  const { origin, kind, outsideMexico } = resolveOrigin(useDemo ? DEMO_CENTER : null, geo.position)
  // Las opciones que recibe el modelo vienen de negocios reales de esta zona.
  const nearby = useNearbyBusinesses({ ...origin, radiusKm: SEARCH_RADIUS_KM })
  const categories = getSearchCategories(nearby.businesses, category)
  const aiCategories = getSearchCategories(nearby.businesses)
  const geoPending = !useDemo && geo.status === 'asking'
  const result = useAiSearch(
    { ...origin, text, category, radiusKm: SEARCH_RADIUS_KM },
    aiCategories,
    !nearby.loading && !geoPending,
  )
  const intent = result.intent
  const effectiveCategory = category || intent?.category || undefined
  const filters = {
    openNow: params.has('open') ? params.get('open') === '1' : intent?.openNow ?? false,
    delivery: params.has('delivery') ? params.get('delivery') === '1' : intent?.delivery ?? false,
    verified: params.get('verified') === '1',
  }
  // Los filtros de presentación se aplican DESPUÉS: no disparan invocaciones a Bedrock.
  const visible = filterSearchResults(result.businesses, filters)
  const loading = result.loading || geoPending || nearby.loading
  const hasFilters = !!category || filters.openNow || filters.delivery || filters.verified
  const mapParams = new URLSearchParams()
  const mapText = intent ? effectiveCategory || intent.keywords[0] || text : text
  if (mapText) mapParams.set('q', mapText)
  const mapHref = mapParams.size ? `/mapa?${mapParams.toString()}` : '/mapa'

  function changeParam(name: string, value: string) {
    const next = new URLSearchParams(params)
    next.delete('ai')
    if (value) next.set(name, value)
    else next.delete(name)
    setParams(next)
  }

  function clearFilters() {
    const next = new URLSearchParams(params)
    for (const name of ['category', 'open', 'delivery', 'verified']) next.delete(name)
    next.delete('ai')
    if (intent) { next.set('open', '0'); next.set('delivery', '0') }
    setParams(next)
  }

  let locationMessage = 'Sin acceso a tu ubicación: buscamos en Narvarte, CDMX.'
  if (kind === 'user') locationMessage = 'Buscamos hasta 5 km de tu ubicación.'
  else if (useDemo) locationMessage = 'Buscamos hasta 5 km de Narvarte, CDMX (zona de la demo).'
  else if (outsideMexico) locationMessage = 'Por ahora buscamos en México: te mostramos Narvarte, CDMX.'
  else if (geo.status === 'asking') locationMessage = 'Buscando tu ubicación…'

  return (
    <div className="search-page">
      <NavBar />

      <main className="search-main">
        <form
          className="search-bar"
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            changeParam('q', query.trim())
          }}
        >
          <Icon name="search" size={20} className="search-bar-icon" />
          <input
            type="search"
            maxLength={AI_MAX_TEXT_LENGTH}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Busca un negocio o describe lo que necesitas"
            aria-label="Buscar negocios por nombre, categoría o descripción"
          />
          <button className="search-bar-btn" type="submit" disabled={loading}>
            {loading ? 'Buscando…' : 'Buscar'}
          </button>
        </form>

        {(!!intent || result.aiFailed) && <div aria-live="polite">
          {intent && <p className="search-ai-note">
            Interpretamos tu búsqueda{effectiveCategory ? ` como “${effectiveCategory}”` : ''}.
            {' '}Mostramos negocios registrados en esta zona.
          </p>}
          {result.aiFailed && <p className="search-ai-note">
            No pudimos ampliar la búsqueda en este momento. Prueba con otras palabras.
          </p>}
        </div>}

        <div className="search-subchips" role="group" aria-label="Categorías de negocios en esta zona">
          {['', ...categories].map((item) => (
            <button key={item} type="button"
              className={category === item ? 'search-subchip is-active' : 'search-subchip'}
              aria-pressed={category === item} onClick={() => changeParam('category', item)}>
              {item || 'Todas'}
            </button>
          ))}
        </div>

        <div className="search-live-filters" role="group" aria-label="Filtros de búsqueda">
          <label><input type="checkbox" checked={filters.openNow}
            onChange={(event) => changeParam('open', event.target.checked ? '1' : '0')} />Abierto ahora</label>
          <label><input type="checkbox" checked={filters.delivery}
            onChange={(event) => changeParam('delivery', event.target.checked ? '1' : '0')} />Envío a domicilio</label>
          <label><input type="checkbox" checked={filters.verified}
            onChange={(event) => changeParam('verified', event.target.checked ? '1' : '')} />Verificados</label>
          {hasFilters && <button type="button" className="search-live-action" onClick={clearFilters}>Quitar filtros</button>}
        </div>

        <div className="search-live-notice">
          <span>{locationMessage}</span>
          {geo.status !== 'unavailable' && (
            <button type="button" className="search-live-action" onClick={() => { setUseDemo(false); geo.locate() }}>
              Usar mi ubicación
            </button>
          )}
        </div>

        <div className="search-status">
          <div aria-live="polite">
            <h1>{loading ? 'Buscando negocios…' : result.error ? 'No pudimos completar la búsqueda' :
              `${visible.length} ${visible.length === 1 ? 'resultado' : 'resultados'} ${kind === 'user' ? 'cerca de ti' : 'en esta zona'}`}</h1>
            <p>{text ? `Búsqueda: “${text}”. ` : ''}Por nombre, categoría, descripción y etiquetas del negocio.</p>
          </div>
          <div className="search-controls">
            <span className="search-sort">Más cercanos primero</span>
            <div className="search-view" role="group" aria-label="Vista de resultados">
              <span className="search-view-btn is-active" aria-current="page"><Icon name="list" size={18} />Lista</span>
              <Link className="search-view-btn" to={mapHref}><Icon name="map" size={18} />Mapa</Link>
            </div>
          </div>
        </div>

        <section aria-label="Resultados de búsqueda" aria-busy={loading}>
          {loading ? <p className="search-live-state" role="status">Consultando negocios…</p> : result.error ? (
            <div className="search-live-state search-live-error" role="alert">
              <p>No pudimos cargar los negocios. Revisa tu conexión e inténtalo de nuevo.</p>
              <button type="button" className="search-live-action" onClick={onRetry}>Reintentar</button>
            </div>
          ) : visible.length === 0 ? (
            <div className="search-live-state">
              <p>No encontramos negocios que coincidan en esta zona. Prueba otra palabra o quita los filtros.</p>
              {(text || hasFilters) && <button type="button" className="search-live-action" onClick={() => setParams({})}>Ver todos en esta zona</button>}
              {kind === 'user' && <button type="button" className="search-live-action" onClick={() => setUseDemo(true)}>Ver la zona de la demo (CDMX)</button>}
            </div>
          ) : (
            <div className="search-grid">
              {visible.map((business) => <SearchBusinessCard key={business.id} business={business} />)}
            </div>
          )}
          {!loading && !result.error && result.businesses.length >= 50 && (
            <p className="search-live-notice">Mostramos hasta 50 negocios por búsqueda. Usa una palabra o categoría más específica para acotar los resultados.</p>
          )}
        </section>

        <Link className="search-fab" to={mapHref}><Icon name="map" size={18} />Ver en mapa</Link>
      </main>

      <Footer />
    </div>
  )
}

function SearchBusinessCard({ business }: { business: NearbyBusiness }) {
  const photo = usePhotoUrl(business.photoKeys?.[0])
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null)
  const distance = typeof business.distanceKm === 'number' && Number.isFinite(business.distanceKm)
    ? `${formatDistance(business.distanceKm)} aprox.` : 'Distancia no disponible'
  const status = getOpenStatus(business.hours)
  const schedule = parseHours(business.hours)
  const hasHours = schedule !== null && Object.keys(schedule).length > 0
  const tags = [...new Set((business.tags ?? []).filter((tag): tag is string => !!tag?.trim()))]
  const whatsapp = business.whatsapp && normalizePhone(business.whatsapp) ?
    whatsappLink(business.whatsapp, `Hola, vi ${business.name} en ${APP_NAME}. ¿Me puedes dar más información?`) : null

  return (
    <article className="biz-card">
      <div className="biz-card-media search-live-photo">
        {photo && failedPhoto !== photo ? (
          <img src={photo} alt={`Foto de ${business.name}`} loading="lazy" onError={() => setFailedPhoto(photo)} />
        ) : <span className="search-live-photo-fallback"><Icon name="storefront" size={36} />Sin foto</span>}
        {business.verificationStatus === 'VERIFIED' && <span className="biz-card-badge">Verificado</span>}
      </div>
      <div className="biz-card-body">
        <div className="biz-card-title"><h3>{business.name}</h3></div>
        {business.category && <p className="biz-card-meta">{business.category}</p>}
        <p className="biz-card-meta"><Icon name="pin" size={16} />{distance}
          {business.zoneLabel && <> · {business.zoneLabel}</>}</p>
        <span className={status.open ? 'biz-status is-open' : 'biz-status'}>
          <span className="biz-status-dot" />
          {!hasHours ? 'Horario no indicado' : status.open ? `Abierto ahora${status.closesAt ? ` · cierra ${status.closesAt}` : ''}` :
            `Cerrado${status.opensAt ? ` · abre ${status.opensAt}` : ''}`}
        </span>
        {business.description && <p className="search-live-description">{business.description}</p>}
        {tags.length > 0 && <div className="biz-tags">{tags.map((tag) => <span className="biz-tag" key={tag}>{tag}</span>)}</div>}
        <div className="biz-card-actions">
          {whatsapp && <a className="biz-action biz-action-outline" href={whatsapp} target="_blank" rel="noreferrer">
            <Icon name="whatsapp" size={18} />WhatsApp</a>}
          {business.slug && <Link className="biz-action biz-action-solid" to={`/negocio/${encodeURIComponent(business.slug)}`}>Ver perfil</Link>}
        </div>
      </div>
    </article>
  )
}
