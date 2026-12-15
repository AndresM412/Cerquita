import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { signOut } from 'aws-amplify/auth'
import { useSellerAccess } from '../hooks/useSellerAccess'
import { Icon } from './Icon'
import './skeleton.css'
import './seller-access-links.css'

export function SellerAccessLinks({ className = '', loginClassName = '', primaryClassName = '', signOutOnly = false }: {
  className?: string
  loginClassName?: string
  primaryClassName?: string
  signOutOnly?: boolean
}) {
  const access = useSellerAccess()
  const [signingOut, setSigningOut] = useState(false)
  const [signOutFailed, setSignOutFailed] = useState(false)
  const navigate = useNavigate()

  async function handleSignOut() {
    setSigningOut(true)
    setSignOutFailed(false)
    try { await signOut(); navigate('/', { replace: true }) }
    catch { setSignOutFailed(true) }
    finally { setSigningOut(false) }
  }

  if (signOutOnly && access.status !== 'signed-in') return null
  const business = access.status === 'signed-in' ? access.business : undefined
  return (
    <div className={`seller-access ${className}`}>
      {!signOutOnly && (access.status === 'loading' ? <span className="sk seller-access-loading" role="status" aria-label="Cargando tu sesión…" /> : (
        access.status === 'guest' || access.status === 'session-error' ? <>
          <Link className={loginClassName} to="/vender?modo=entrar">Iniciar sesión</Link>
          <Link className={primaryClassName} to="/vender?modo=registro">Registrarme</Link>
        </> : (
          <Link className="seller-access-business" to={business ? `/negocio/${encodeURIComponent(business.slug)}` : '/vender'} title={business?.name}>
            <span className="seller-access-business-icon"><Icon name="storefront" size={16} /></span>
            {business === null ? 'Registrar negocio' : 'Mi Negocio'}
          </Link>
        )
      ))}
      {access.status === 'signed-in' && <button type="button" className="seller-access-signout" disabled={signingOut} onClick={() => { void handleSignOut() }}>
        <Icon name="logout" size={16} />
        {signingOut ? 'Cerrando sesión…' : 'Cerrar Sesión'}
      </button>}
      {signOutFailed && access.status === 'signed-in' && <span role="alert">No pudimos cerrar tu sesión. Intenta de nuevo.</span>}
    </div>
  )
}
