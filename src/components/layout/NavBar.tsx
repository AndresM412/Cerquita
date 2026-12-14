import { Link, NavLink } from 'react-router-dom'
import { APP_NAME } from '../../config/brand'
import { asset } from '../../lib/assets'
import './nav-bar.css'

// Los iconos siguen en public/; el logo vive en src/assets (ver lib/assets.ts).
const iconAsset = (name: string) => `${import.meta.env.BASE_URL}cerquita-inicio/${name}`

/** Barra de navegación pública: landing y páginas informativas. */
export function NavBar() {
  return (
    <header className="nav-bar">
      <div className="nav-bar-container">
        <div className="nav-bar-card">
          <Link className="nav-bar-brand" to="/">
            <img className="nav-bar-logo" src={asset('logo-cerquita.png')} alt="" width={32} height={32} />
            {APP_NAME}
          </Link>
          <nav className="nav-bar-links" aria-label="Navegación principal">
            <NavLink to="/" end>Inicio</NavLink>
            <NavLink to="/mapa">Mapa</NavLink>
            <NavLink to="/buscar">Buscar</NavLink>
            <NavLink to="/nuestra-historia">Nuestra Historia</NavLink>
          </nav>
          <Link className="nav-bar-cta" to="/vender">
            <img className="nav-bar-cta-icon" src={iconAsset('registro.svg')} alt="" />
            Registrar mi negocio
          </Link>
        </div>
      </div>
    </header>
  )
}
