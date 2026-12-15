import { Link } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { APP_NAME } from '../config/brand'
import './registration.css'

/** Lo más importante, en una línea cada uno */
const HIGHLIGHTS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'pin', title: 'Solo tu zona', text: 'En el mapa se ve una zona aproximada, nunca tu dirección.' },
  { icon: 'shield', title: 'Sin documentos', text: 'No pedimos INE, CURP ni fecha de nacimiento.' },
  { icon: 'whatsapp', title: 'Tú decides el contacto', text: 'Solo se muestra lo que tú publicas.' },
]

const SECTIONS: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'storefront',
    title: 'Lo que será público',
    body: 'El nombre del negocio, categoría, descripción, contactos que completes, fotos, enlaces, horarios, formas de pago, muestrario, puntos de entrega, código postal y zona aproximada pueden consultarse sin iniciar sesión. Incluye únicamente datos que quieras compartir con tus clientes.',
  },
  {
    icon: 'map',
    title: 'Tu ubicación privada',
    body: 'La dirección y las coordenadas exactas del negocio se guardan en un registro privado que solo tu cuenta puede leer. Quienes visitan la app reciben coordenadas aproximadas, para ubicar la zona sin llegar a tu puerta. Las personas que administran la cuenta de AWS del proyecto pueden gestionar los recursos y sus datos.',
  },
  {
    icon: 'info',
    title: 'Tu cuenta',
    body: 'Entras con tu correo y una contraseña mediante Amazon Cognito. La aplicación nunca copia tu contraseña a los datos de tu negocio.',
  },
  {
    icon: 'search',
    title: 'Para qué usamos los datos',
    body: `Para mostrar tu negocio en ${APP_NAME}, encontrar opciones cercanas y que tus clientes te contacten por los medios que publiques. Cuando buscas una dirección, el texto que escribes se envía a Amazon Location Service para ubicarla en el mapa.`,
  },
  {
    icon: 'calendar',
    title: 'Registro de aceptación',
    body: 'Guardamos la fecha en que aceptas este aviso junto a tu registro privado. Puedes borrar tu cuenta y tu negocio desde tu perfil, o pedir una corrección al equipo que te compartió esta demo.',
  },
]

export function Privacy() {
  return (
    <main className="privacy-page">
      <header className="privacy-hero">
        <Link className="privacy-back" to="/"><Icon name="arrow-left" size={18} /> Volver a {APP_NAME}</Link>
        <span className="privacy-hero-icon" aria-hidden="true"><Icon name="shield" size={32} /></span>
        <h1>Aviso de privacidad</h1>
        <p>{APP_NAME} es un proyecto de demostración para encontrar negocios de tu barrio y escribirles por WhatsApp. Aquí te contamos, sin letra chiquita, qué datos se ven y cuáles se quedan contigo.</p>
      </header>

      <ul className="privacy-highlights" aria-label="Lo más importante">
        {HIGHLIGHTS.map(({ icon, title, text }) => <li key={title}>
          <span className="privacy-icon" aria-hidden="true"><Icon name={icon} size={22} /></span>
          <strong>{title}</strong>
          <span>{text}</span>
        </li>)}
      </ul>

      <div className="privacy-sections">
        {SECTIONS.map(({ icon, title, body }) => <section key={title} className="privacy-section">
          <span className="privacy-icon" aria-hidden="true"><Icon name={icon} size={20} /></span>
          <div>
            <h2>{title}</h2>
            <p>{body}</p>
          </div>
        </section>)}
      </div>

      <p className="privacy-note">Usa solo información y fotos que tengas permiso de compartir.</p>
    </main>
  )
}
