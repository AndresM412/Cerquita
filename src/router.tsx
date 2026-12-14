import { Link, Route, Routes } from 'react-router-dom'

import { Landing } from './pages/Landing'
import { MapPage } from './pages/MapPage'
import { ProfilePage } from './pages/ProfilePage'
import { SearchPage } from './pages/SearchPage'
import { SellerAuth } from './pages/SellerAuth'
import { Privacy } from './pages/Privacy'
import { StoryPage } from './pages/StoryPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route index element={<Landing />} />
      <Route path="mapa" element={<MapPage />} />
      <Route path="buscar" element={<SearchPage />} />
      <Route path="nuestra-historia" element={<StoryPage />} />
      <Route path="negocio/:slug" element={<ProfilePage />} />
      <Route path="vender" element={<SellerAuth />} />
      <Route path="vender/nuevo" element={<SellerAuth />} />
      <Route path="vender/panel" element={<SellerAuth />} />
      <Route path="vender/editar" element={<SellerAuth />} />
      <Route path="privacidad" element={<Privacy />} />
      <Route path="*" element={
        <main className="route-notice">
          <h1>No encontramos esa página</h1>
          <Link to="/">Volver al inicio</Link>
        </main>
      } />
    </Routes>
  )
}
