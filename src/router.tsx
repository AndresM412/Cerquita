import { Link, Route, Routes, useSearchParams } from 'react-router-dom'
import { Landing } from './pages/Landing'

function PendingPage({ title }: { title: string }) {
  const [params] = useSearchParams()
  const query = params.get('q') || params.get('category')

  return (
    <main className="route-notice">
      <h1>{title}</h1>
      {query && <p>Búsqueda: {query}</p>}
      <p>Esta sección aún no está disponible.</p>
      <Link to="/">Volver al inicio</Link>
    </main>
  )
}

export function AppRoutes() {
  return (
    <Routes>
      <Route index element={<Landing />} />
      <Route path="mapa" element={<PendingPage title="Mapa de negocios" />} />
      <Route path="buscar" element={<PendingPage title="Buscar negocios" />} />
      <Route path="negocio/:slug" element={<PendingPage title="Perfil del negocio" />} />
      <Route path="vender" element={<PendingPage title="Registrar mi negocio" />} />
      <Route path="*" element={
        <main className="route-notice">
          <h1>No encontramos esa página</h1>
          <Link to="/">Volver al inicio</Link>
        </main>
      } />
    </Routes>
  )
}
