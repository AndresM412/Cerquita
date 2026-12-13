import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { TopNav } from '../components/TopNav'
import { asset, mapBusinesses, mapFilters } from '../data/demo'
import './map.css'

export function MapPage() {
  const [query, setQuery] = useState('comida')
  const [activeFilters, setActiveFilters] = useState<string[]>(['Abierto ahora'])
  const [selected, setSelected] = useState('tacos-el-guero')
  const navigate = useNavigate()

  function toggleFilter(filter: string) {
    setActiveFilters((current) =>
      current.includes(filter) ? current.filter((item) => item !== filter) : [...current, filter],
    )
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = query.trim()
    navigate({ pathname: '/buscar', search: term ? `?q=${encodeURIComponent(term)}` : '' })
  }

  return (
    <div className="map-page">
      <TopNav active="mapa" />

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
                placeholder="Buscar comida, postres, uñas..."
              />
            </form>
            <button className="map-filter-btn" type="button" aria-label="Filtros">
              <Icon name="filter" size={20} />
            </button>
          </div>

          <div className="map-chips" role="group" aria-label="Filtros de búsqueda">
            {mapFilters.map((filter) => (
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

          <div className="map-results-bar">
            <p>12 negocios de comida cerca</p>
            <button type="button" className="map-sort">
              Ordenar por distancia
              <Icon name="chevron-down" size={16} />
            </button>
          </div>

          <div className="map-cards">
            {mapBusinesses.map((business) => (
              <article
                key={business.slug}
                className={selected === business.slug ? 'map-card is-selected' : 'map-card'}
                onMouseEnter={() => setSelected(business.slug)}
              >
                <img className="map-card-photo" src={business.image} alt="" />
                <div className="map-card-body">
                  <div className="map-card-title">
                    <h3>
                      {business.name}
                      {business.verified && (
                        <Icon name="check-circle" size={18} className="map-card-verified" />
                      )}
                    </h3>
                    <span className="map-card-rating">
                      <Icon name="star" size={16} />
                      {business.rating}
                    </span>
                  </div>
                  <p className="map-card-meta">
                    {business.distance} <span aria-hidden="true">·</span>{' '}
                    <span className="map-open">Abierto</span> <span aria-hidden="true">·</span> cierra{' '}
                    {business.closes}
                  </p>
                  <Link className="map-card-cta" to={`/negocio/${business.slug}`}>
                    Ver perfil
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </aside>

        <section className="map-canvas" aria-label="Mapa de la colonia">
          <img className="map-bg" src={asset('map-bg-full.png')} alt="" />

          <span className="map-label map-label-insurgentes">Av. Insurgentes Sur</span>
          <span className="map-label map-label-colima">Calle Colima</span>
          <span className="map-label map-label-plaza">Plaza</span>
          <span className="map-park">
            <Icon name="plant" size={14} />
            Parque México
          </span>

          <span className="map-zone map-zone-one" aria-hidden="true" />
          <span className="map-zone map-zone-two" aria-hidden="true" />
          <span className="map-user" aria-label="Tu ubicación" />

          <span className="map-pin map-pin-one" aria-hidden="true">
            <Icon name="utensils" size={18} />
          </span>
          <span className="map-pin map-pin-two" aria-hidden="true">
            <Icon name="storefront" size={18} />
          </span>

          <div className="map-highlight">
            <span className="map-highlight-label">
              <span className="map-highlight-dot" />
              Tacos El Güero
              <Icon name="check-circle" size={16} />
            </span>
            <span className="map-highlight-pin">
              <Icon name="utensils" size={20} />
            </span>
          </div>

          <div className="map-controls">
            <button type="button" aria-label="Acercar">
              <Icon name="plus" size={20} />
            </button>
            <button type="button" aria-label="Alejar">
              <Icon name="minus" size={20} />
            </button>
            <button type="button" aria-label="Mi ubicación">
              <Icon name="locate" size={20} />
            </button>
          </div>

          <div className="map-legend">
            <span className="map-legend-item">
              <span className="map-legend-zone" />
              Zona aproximada
            </span>
            <span className="map-legend-divider" aria-hidden="true" />
            <span className="map-legend-item">
              <Icon name="check-circle" size={16} />
              Ubicación verificada
            </span>
          </div>
        </section>
      </main>
    </div>
  )
}
