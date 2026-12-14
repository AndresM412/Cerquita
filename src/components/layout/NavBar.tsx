import { Link, NavLink } from 'react-router-dom'
import { APP_NAME } from '../../config/brand'
import { asset } from '../../lib/assets'
import { SellerAccessLinks } from '../SellerAccessLinks'
import './nav-bar.css'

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
          {/* Sin sesión: "Iniciar sesión" y "Registrarme"; con sesión: su negocio y "Cerrar sesión" */}
          <SellerAccessLinks className="nav-bar-access" loginClassName="nav-bar-login" primaryClassName="nav-bar-cta" />

        </div>
      </div>
    </header>
  )
}
