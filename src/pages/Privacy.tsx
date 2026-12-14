import { Link } from 'react-router-dom'
import { APP_NAME } from '../config/brand'
import './registration.css'

export function Privacy() {
  return (
    <main className="registration-privacy">
      <Link to="/">Volver a {APP_NAME}</Link>
      <h1>Privacidad de la demo</h1>
      <p>{APP_NAME} es un proyecto de demostración para encontrar negocios cercanos y contactarles por WhatsApp. Usa información y fotos que tengas permiso de compartir.</p>
      <h2>La cuenta</h2>
      <p>El acceso utiliza tu correo y contraseña mediante Amazon Cognito. La aplicación no copia tu contraseña a los registros de negocios.</p>
      <h2>Lo que será público</h2>
      <p>El nombre del negocio, categoría, descripción, contactos que completes, fotos, enlaces, horarios, formas de pago, muestrario, referencias de entrega, código postal y zona aproximada pueden consultarse sin iniciar sesión. Incluye únicamente datos que quieras compartir con tus clientes.</p>
      <h2>La ubicación privada</h2>
      <p>La dirección y las coordenadas utilizadas para ubicar el negocio se guardan en un registro privado asociado a tu cuenta. Los visitantes reciben coordenadas aproximadas para localizar la zona del negocio. Las personas que administran la cuenta de AWS del proyecto pueden gestionar los recursos y sus datos.</p>
      <h2>Para qué se usan los datos</h2>
      <p>Se utilizan para mostrar el negocio en el directorio, encontrar opciones cercanas y permitir el contacto por los medios que publiques. Al buscar una ubicación, el texto que ingreses se envía a Amazon Location Service.</p>
      <h2>Registro de aceptación</h2>
      <p>Guardamos la fecha en que aceptas esta información junto al registro privado. Si quieres solicitar una corrección o la eliminación de tus datos de prueba, contacta al equipo que te compartió esta demo.</p>
    </main>
  )
}
