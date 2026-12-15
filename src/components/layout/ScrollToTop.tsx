import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Al cambiar de vista empieza arriba, para que la animación de entrada se vea completa. */
export function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}
