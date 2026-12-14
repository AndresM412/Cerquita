import { Link } from 'react-router-dom'
import { APP_NAME } from '../../config/brand'
import './footer.css'

/** Pie compartido por las páginas públicas: marca, enlaces y nota de privacidad. */
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <p>
            <strong>{APP_NAME}</strong> <span aria-hidden="true">·</span> Hecho con cariño para el
            comercio local en México.
          </p>
          <nav className="site-footer-links" aria-label="Navegación del pie de página">
            <Link to="/">Inicio</Link>
            <Link to="/mapa">Mapa</Link>
            <Link to="/buscar">Buscar</Link>
            <Link to="/nuestra-historia">Nuestra Historia</Link>
            <Link to="/vender">Registrar mi negocio</Link>
          </nav>
        </div>
        <p className="site-footer-note">
          Nota de privacidad: Tu ubicación se usa únicamente para mostrarte negocios cercanos.
          Nunca compartimos tus datos personales con terceros.
        </p>
      </div>
    </footer>
  )
}
