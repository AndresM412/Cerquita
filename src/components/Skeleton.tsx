import type { CSSProperties } from 'react'
import './skeleton.css'

/** Un bloque del esqueleto de carga. El ancho va en `width` para que cada renglón se vea distinto. */
export function Sk({ className = 'sk-line', width, style }: { className?: string; width?: number | string; style?: CSSProperties }) {
  return <span className={`sk ${className}`} style={width === undefined ? style : { ...style, width }} />
}

/** Silueta de una tarjeta de negocio de la búsqueda. */
export function BusinessCardSkeleton() {
  return <div className="sk-biz-card" aria-hidden="true">
    <Sk className="" />
    <div className="sk-biz-card-body">
      <Sk className="sk-title" width="70%" />
      <Sk width="40%" />
      <Sk width="55%" />
      <Sk className="sk-line-sm" width="90%" />
      <div className="sk-biz-card-actions"><Sk className="" /><Sk className="" /></div>
    </div>
  </div>
}

/** Silueta de una tarjeta de la lista del mapa. */
export function MapCardSkeleton() {
  return <div className="sk-map-card" aria-hidden="true">
    <Sk className="" />
    <div className="sk-map-card-body">
      <Sk className="sk-title" width="75%" />
      <Sk width="50%" />
      <Sk width="35%" />
    </div>
  </div>
}
