import { Link } from 'react-router-dom'
import { APP_NAME } from '../config/brand'
import { asset } from '../lib/assets'
import { Icon } from './Icon'
import './business-story.css'

export function BusinessStory({ standalone = false }: { standalone?: boolean }) {
  const Heading = standalone ? 'h1' : 'h2'

  return (
    <section className="business-story" aria-labelledby="business-story-title">
      <header className="business-story-heading">
        <p className="business-story-kicker">Nuestra historia</p>
        <Heading id="business-story-title">¿Y si lo que buscas ya lo vende alguien de tu barrio?</Heading>
      </header>

      <figure className="business-story-figure">
        <div className="business-story-map" aria-hidden="true">
          <img className="business-story-map-image" src={asset('map-hero.svg')} alt="" loading="lazy" />
          <div className="business-story-zone"><Icon name="pin" size={28} /></div>
          <div className="business-story-product business-story-product-tamales">
            <img src={asset('map-tamales.png')} alt="" loading="lazy" />
            <span>Tamales caseros</span>
          </div>
          <div className="business-story-product business-story-product-postres">
            <img src={asset('map-postres.png')} alt="" loading="lazy" />
            <span>Pasteles por pedido</span>
          </div>
        </div>
        <figcaption><Icon name="shield" size={18} /> Cerca de ti, sin mostrar una dirección exacta.</figcaption>
      </figure>

      <div className="business-story-copy">
        <p>Con esa pregunta nació {APP_NAME} durante el hackathon <em>AWS desde Cero</em> de Código Facilito.</p>
        <p>Nos inspiraron las <em>nenis</em>: mujeres que en México han hecho de las redes sociales y los mensajes una forma de emprender. Entre publicaciones, pedidos por WhatsApp y entregas en puntos acordados, muchas han construido sus propios negocios. Pero si no sigues su cuenta o no estás en el grupo donde publican, es fácil no enterarte de que están a unas calles de ti.</p>
        <p>Por eso creamos {APP_NAME}: para que cualquier persona que emprenda pueda mostrar lo que vende. Puedes buscar lo que se te antoja, ver en qué zona se ofrece y escribirle al negocio directamente por WhatsApp. Quienes venden desde casa pueden aparecer en el mapa sin publicar su dirección exacta.</p>
        <p>La próxima vez que necesites algo, pregúntate: <strong>¿quién lo vende cerquita?</strong></p>
        <Link className="business-story-cta" to="/mapa">Explorar el mapa <Icon name="arrow-right" size={18} /></Link>
      </div>
    </section>
  )
}
