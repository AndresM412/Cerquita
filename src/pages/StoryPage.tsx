import { Footer } from '../components/layout/Footer'
import { NavBar } from '../components/layout/NavBar'
import { BusinessStory } from '../components/BusinessStory'
import './story-page.css'

export function StoryPage() {
  return (
    <>
      <NavBar />
      <main className="story">
        <div className="story-container">
          <BusinessStory standalone />
        </div>
      </main>
      <Footer />
    </>
  )
}
