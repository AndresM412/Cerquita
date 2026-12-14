import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { APP_NAME } from '../config/brand'
import { Icon } from './Icon'
import { SellerAccessLinks } from './SellerAccessLinks'
import './topnav.css'

export type NavKey = 'inicio' | 'mapa' | 'buscar'

type TopNavProps = {
  active: NavKey
  searchValue?: string
  onSearchChange?: (value: string) => void
  onSearchSubmit?: () => void
  searchPlaceholder?: string
}

export function TopNav({
  active,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  searchPlaceholder = 'Buscar negocios o productos',
}: TopNavProps) {
  const hasSearch = searchValue !== undefined

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSearchSubmit?.()
  }

  return (
    <header className="topnav">
      <div className="topnav-inner">
        <Link className="topnav-brand" to="/" aria-label={`${APP_NAME}, ir al inicio`}>
          <span className="topnav-brand-mark">
            <Icon name="storefront" size={20} />
          </span>
          <span>{APP_NAME}</span>
        </Link>

        {hasSearch && (
          <form className="topnav-search" role="search" onSubmit={handleSubmit}>
            <Icon name="search" size={20} className="topnav-search-icon" />
            <input
              type="search"
              value={searchValue}
              onChange={(event) => onSearchChange?.(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label="Buscar negocios o productos"
            />
            {searchValue && (
              <button
                type="button"
                className="topnav-search-clear"
                onClick={() => onSearchChange?.('')}
                aria-label="Limpiar búsqueda"
              >
                <Icon name="x" size={18} />
              </button>
            )}
          </form>
        )}

        <nav className="topnav-links" aria-label="Navegación principal">
          <Link className={active === 'inicio' ? 'topnav-link is-active' : 'topnav-link'} to="/">
            Inicio
          </Link>
          <Link className={active === 'mapa' ? 'topnav-link is-active' : 'topnav-link'} to="/mapa">
            Mapa
          </Link>
          <Link className={active === 'buscar' ? 'topnav-link is-active' : 'topnav-link'} to="/buscar">
            Buscar
          </Link>
        </nav>

        <SellerAccessLinks className="topnav-account" loginClassName="topnav-link" primaryClassName="topnav-cta" />
      </div>
    </header>
  )
}
