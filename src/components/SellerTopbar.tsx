import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { APP_NAME } from '../config/brand'
import { asset } from '../lib/assets'

/**
 * Encabezado de las vistas de quien vende (registro y edición): logo de Cerquita a la izquierda,
 * en qué paso vas al centro y, a la derecha, lo que la vista necesite (cerrar sesión, etc.).
 */
export function SellerTopbar({ eyebrow, title, end, live = false }: {
  eyebrow: string
  title: string
  end?: ReactNode
  /** Anuncia el título al cambiar (los pasos del registro) */
  live?: boolean
}) {
  return <header className="seller-topbar">
    <Link className="seller-brand" to="/" aria-label={`${APP_NAME}, ir al inicio`}>
      <img className="seller-brand-logo" src={asset('logo-cerquita.png')} alt="" width={40} height={40} />
      <span className="seller-brand-name">{APP_NAME}</span>
    </Link>
    <div className="seller-heading" aria-live={live ? 'polite' : undefined}>
      <span>{eyebrow}</span>
      <strong>{title}</strong>
    </div>
    <div className="seller-topbar-end">{end}</div>
  </header>
}
