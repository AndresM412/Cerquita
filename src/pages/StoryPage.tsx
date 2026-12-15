import { Footer } from '../components/layout/Footer'
import { NavBar } from '../components/layout/NavBar'
import { APP_NAME } from '../config/brand'
import { asset } from '../lib/assets'
import './story-page.css'

// De dónde viene el equipo; las banderas acompañan el texto de "Quiénes somos".
const teamCountries = [
  { country: 'México', flag: 'flag-mexico.png' },
  { country: 'Colombia', flag: 'flag-colombia.png' },
  { country: 'República Dominicana', flag: 'flag-republica-dominicana.png' },
]

export function StoryPage() {
  return (
    <>
      <NavBar />
      <main className="story">
        <div className="story-container">
          <div className="story-intro">
            <header className="story-heading">
              <p className="story-kicker">Nuestra historia</p>
              <h1>Quiénes somos</h1>
              <p>Somos un equipo de cuatro jóvenes de entre 19 y 26 años unidos por la tecnología y las ganas de generar un cambio real. Nuestros caminos se cruzaron el pasado viernes en el arranque del Hackathon de AWS y Código Facilito, donde decidimos sumar nuestras distintas formaciones en sistemas, hardware y física para competir en la categoría de Impacto Social.</p>
              <p>Aunque venimos de distintos rincones de Latinoamérica, dos de diferentes estados de México, uno de Colombia y uno de República Dominicana, el intercambio cultural entre nosotros nos permitió descubrir que los retos del emprendimiento local no tienen fronteras. Así nació {APP_NAME}, de la unión de cuatro mentes diversas construyendo una solución para nuestras propias comunidades.</p>
            </header>
            <ul className="story-flags">
              {teamCountries.map(({ country, flag }) => (
                <li key={country}>
                  <figure className="story-flag-card">
                    <img className="story-flag-image" src={asset(flag)} alt="" loading="lazy" />
                    <figcaption>{country}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </div>

          <section className="story-section" aria-labelledby="story-inspiration">
            <h2 id="story-inspiration">Nuestra inspiración</h2>
            <h3>¿Quiénes son las “nenis”?</h3>
            <p>En México, el término “nenis” es una expresión coloquial que nació en redes sociales (derivado del cariñoso “nena”) para referirse a las mujeres que emprenden vendiendo productos de forma independiente, coordinando entregas en puntos medios o desde sus hogares. Lo que empezó como un apodo en internet se transformó en un símbolo de orgullo, resiliencia y motor económico para miles de familias.</p>
            <p>En {APP_NAME} tomamos esa misma esencia de esfuerzo y cercanía, abriendo el espacio para todas las personas, sin importar su género, que sacan adelante un negocio local o informal y merecen ser descubiertas.</p>
          </section>

          <section className="story-section" aria-labelledby="story-goal">
            <h2 id="story-goal">Lo que buscamos lograr</h2>
            <p>En cada colonia hay emprendedores llenos de talento que sostienen a sus familias a través del comercio independiente, pero que muchas veces quedan fuera del mapa digital tradicional.</p>
            <p>Creamos {APP_NAME} como una plataforma inclusiva diseñada para darle visibilidad real al comercio de barrio en un solo lugar. Nuestra misión es sencilla: acercar a quienes ofrecen productos y servicios hechos con dedicación con las personas que están a la vuelta de la esquina. Porque apoyar un negocio pequeño no es solo una compra, es fortalecer nuestra propia comunidad.</p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}
