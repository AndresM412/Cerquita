import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCurrentUser, signOut } from 'aws-amplify/auth'
import { Hub } from 'aws-amplify/utils'
import { getOwnBusiness } from '../lib/amplify-client'
import './seller-access-links.css'

type Access = { status: 'loading' | 'guest' | 'new' | 'unavailable' | 'session-error' }
  | { status: 'ready'; name: string; slug: string }

export function SellerAccessLinks({ className, loginClassName = '', primaryClassName = '', profileSlug }: {
  className: string
  loginClassName?: string
  primaryClassName?: string
  profileSlug?: string
}) {
  const [access, setAccess] = useState<Access>({ status: 'loading' })
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    let request = 0

    async function load() {
      const current = ++request
      const update = (next: Access) => {
        if (active && current === request) setAccess(next)
      }
      let user: Awaited<ReturnType<typeof getCurrentUser>>
      try {
        user = await getCurrentUser()
      } catch (error) {
        update({ status: error instanceof Error && error.name === 'UserUnAuthenticatedException' ? 'guest' : 'session-error' })
        return
      }
      if (!active || current !== request) return
      try {
        const business = await getOwnBusiness(user)
        update(business ? { status: 'ready', name: business.name, slug: business.slug } : { status: 'new' })
      } catch {
        update({ status: 'unavailable' })
      }
    }

    const unsubscribe = Hub.listen('auth', ({ payload }) => {
      if (payload.event === 'signedOut') {
        request++
        setAccess({ status: 'guest' })
      } else if (payload.event === 'signedIn') {
        setAccess({ status: 'loading' })
        void load()
      }
    })
    void load()
    return () => { active = false; unsubscribe() }
  }, [])

  async function handleSignOut() {
    setSigningOut(true)
    setSignOutError(false)
    try {
      await signOut()
      navigate('/', { replace: true })
    } catch {
      setSignOutError(true)
    } finally {
      setSigningOut(false)
    }
  }

  const signedIn = access.status === 'ready' || access.status === 'new' || access.status === 'unavailable'
  if (profileSlug !== undefined && !signedIn) return null

  return (
    <div className={className}>
      {profileSlug === undefined && (access.status === 'loading' ? <span role="status" className="seller-access-loading">Cargando…</span>
        : access.status === 'guest' ? <>
          <Link className={loginClassName} to="/vender?modo=entrar">Iniciar sesión</Link>
          <Link className={primaryClassName} to="/vender?modo=registro">Registrarme</Link>
        </> : (
          <Link
            className={`${primaryClassName} seller-access-link`}
            to={access.status === 'ready' ? `/negocio/${encodeURIComponent(access.slug)}` : '/vender/panel'}
            title={access.status === 'ready' ? access.name : undefined}
          >
            <span>{access.status === 'ready' ? access.name : access.status === 'new' ? 'Registrar negocio' : 'Mi negocio'}</span>
          </Link>
        ))}
      {profileSlug !== undefined && access.status === 'ready' && access.slug === profileSlug && (
        <Link className="seller-access-signout" to="/vender/panel?accion=agregar-producto">Agregar producto</Link>
      )}
      {signedIn && (
        <button type="button" className="seller-access-signout" disabled={signingOut} onClick={handleSignOut}>
          {signingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </button>
      )}
      {signOutError && signedIn && <span role="alert">No pudimos cerrar tu sesión. Intenta de nuevo.</span>}
    </div>
  )
}
