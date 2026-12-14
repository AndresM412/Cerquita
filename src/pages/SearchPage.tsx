import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BusinessCard } from '../components/BusinessCard'
import { Icon } from '../components/Icon'
import { Footer } from '../components/layout/Footer'
import { NavBar } from '../components/layout/NavBar'
import { searchBusinesses, subcategories } from '../data/demo'
import './search.css'

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? 'Postres')
  const [subcategory, setSubcategory] = useState('Pasteles')
  const navigate = useNavigate()

  function submitSearch() {
    setParams(query.trim() ? { q: query.trim() } : {})
  }

  return (
    <div className="search-page">
      <NavBar />

      <main className="search-main">
        <form
          className="search-bar"
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            submitSearch()
          }}
        >
          <Icon name="search" size={20} className="search-bar-icon" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar negocios o productos"
            aria-label="Buscar negocios o productos"
          />
          <button className="search-bar-btn" type="submit">Buscar</button>
        </form>

        <div className="search-subchips" role="group" aria-label="Subcategorías">
          {subcategories.map((item) => (
            <button
              key={item}
              type="button"
              className={subcategory === item ? 'search-subchip is-active' : 'search-subchip'}
              aria-pressed={subcategory === item}
              onClick={() => setSubcategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="search-status">
          <div>
            <h1>28 resultados cerca de Col. Roma</h1>
            <p>Emprendimientos locales de repostería y postres artesanales</p>
          </div>

          <div className="search-controls">
            <button type="button" className="search-sort">
              Ordenar: Más cercanos
              <Icon name="chevron-down" size={18} />
            </button>

            <div className="search-view" role="group" aria-label="Vista de resultados">
              <button type="button" className="search-view-btn is-active">
                <Icon name="list" size={18} />
                Lista
              </button>
              <button
                type="button"
                className="search-view-btn"
                onClick={() => navigate('/mapa')}
              >
                <Icon name="map" size={18} />
                Mapa
              </button>
            </div>
          </div>
        </div>

        <div className="search-grid">
          {searchBusinesses.map((business) => (
            <BusinessCard key={business.slug} business={business} />
          ))}
        </div>

        <Link className="search-fab" to="/mapa">
          <Icon name="map" size={18} />
          Ver en mapa
        </Link>
      </main>

      <Footer />
    </div>
  )
}
