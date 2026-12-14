import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCurrentUser, signOut } from 'aws-amplify/auth'
import { Hub } from 'aws-amplify/utils'
import { getOwnBusiness } from '../lib/amplify-client'
import './seller-access-links.css'

type BusinessLink = NonNullable<Awaited<ReturnType<typeof getOwnBusiness>>>
type Access = { status: 'loading' | 'guest' | 'session-error' } | { status: 'signed-in'; business?: BusinessLink | null }

export function SellerAccessLinks({ className = '', loginClassName = '', primaryClassName = '', signOutOnly = false }: {
  className?: string
  loginClassName?: string
  primaryClassName?: string
  signOutOnly?: boolean
}) {
  const [access, setAccess] = useState<Access>({ status: 'loading' })
  const [signingOut, setSigningOut] = useState(false)
  const [signOutFailed, setSignOutFailed] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    let version = 0
    async function load() {
      const current = ++version
      const update = (next: Access) => { if (current === version) setAccess(next) }
      try {
        const user = await getCurrentUser()
        if (signOutOnly) { update({ status: 'signed-in' }); return }
        try { update({ status: 'signed-in', business: await getOwnBusiness(user) }) }
        catch { update({ status: 'signed-in' }) }
      } catch (error) {
        update({ status: error instanceof Error && error.name === 'UserUnAuthenticatedException' ? 'guest' : 'session-error' })
      }
    }
    const unsubscribe = Hub.listen('auth', ({ payload }) => {
      if (payload.event === 'signedOut') { version++; setAccess({ status: 'guest' }) }
      if (payload.event === 'signedIn') { setAccess({ status: 'loading' }); void load() }
    })
    void load()
    return () => { version++; unsubscribe() }
  }, [signOutOnly])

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
      {!signOutOnly && (access.status === 'loading' ? <span role="status">Cargando…</span> : (
        access.status === 'guest' || access.status === 'session-error' ? <>
          <Link className={loginClassName} to="/vender?modo=entrar">Iniciar sesión</Link>
          <Link className={primaryClassName} to="/vender?modo=registro">Registrarme</Link>
        </> : (
          <Link className={`${primaryClassName} seller-access-business`} to={business ? `/negocio/${encodeURIComponent(business.slug)}` : '/vender'} title={business?.name}>
            <span>{business?.name ?? (business === null ? 'Registrar negocio' : 'Mi negocio')}</span>
          </Link>
        )
      ))}
      {access.status === 'signed-in' && <button type="button" className="seller-access-signout" disabled={signingOut} onClick={() => { void handleSignOut() }}>
        {signingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
      </button>}
      {signOutFailed && access.status === 'signed-in' && <span role="alert">No pudimos cerrar tu sesión. Intenta de nuevo.</span>}
    </div>
  )
}
