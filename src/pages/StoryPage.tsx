import { Footer } from '../components/layout/Footer'
import { NavBar } from '../components/layout/NavBar'
import './story-page.css'

/**
 * Nuestra Historia (/nuestra-historia).
 * Decisión de equipo del 13 dic: por ahora la vista solo existe y se enlaza
 * desde la barra de navegación; el contenido se escribe más adelante.
 */
export function StoryPage() {
  return (
    <>
      <NavBar />
      <main className="story">
        <div className="story-container">
          <h1>Nuestra Historia</h1>
        </div>
      </main>
      <Footer />
    </>
  )
}
