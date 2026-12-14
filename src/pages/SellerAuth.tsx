import { Authenticator, translations } from '@aws-amplify/ui-react'
import { I18n } from 'aws-amplify/utils'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import '@aws-amplify/ui-react/styles.css'

import { getOwnBusiness, type Business } from '../lib/amplify-client'
import { SellerOnboarding } from './SellerOnboarding'
import './seller-auth.css'

I18n.putVocabularies(translations)
I18n.setLanguage('es')

export function SellerAuth() {
  const [params] = useSearchParams()
  const initialState = params.get('modo') === 'registro' ? 'signUp' : 'signIn'
  return (
    <Authenticator key={initialState} initialState={initialState}>
      {({ signOut, user }) => user ? (
        <SellerSession key={user.userId} user={user} addingProduct={params.get('accion') === 'agregar-producto'} onSignOut={() => signOut?.()} />
      ) : <p role="status">Cargando tu sesión…</p>}
    </Authenticator>
  )
}

type SessionState = { status: 'loading' | 'error' | 'new' }
  | { status: 'ready'; business: Business }

function SellerSession({ user, addingProduct, onSignOut }: {
  user: { userId: string; username: string }
  addingProduct: boolean
  onSignOut: () => void
}) {
  const { userId, username } = user
  const [state, setState] = useState<SessionState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const business = await getOwnBusiness({ userId, username })
        if (!business) {
          if (active) setState({ status: 'new' })
          return
        }
        if (active) setState({ status: 'ready', business })
      } catch {
        if (active) setState({ status: 'error' })
      }
    }
    void load()
    return () => { active = false }
  }, [userId, username, attempt])

  function reload() {
    setState({ status: 'loading' })
    setAttempt((current) => current + 1)
  }

  function goToProfile(slug: string) {
    navigate(`/negocio/${encodeURIComponent(slug)}`, { replace: true })
  }

  if (state.status === 'ready' && !addingProduct) {
    return <Navigate to={`/negocio/${encodeURIComponent(state.business.slug)}`} replace />
  }

  return (
    <div>
      <div className="seller-session-bar">
        <Link to="/">Inicio</Link>
        <button type="button" className="seller-btn seller-btn-outline" onClick={onSignOut}>Cerrar sesión</button>
      </div>
      {state.status === 'new' && <SellerOnboarding onPublished={goToProfile} />}
      {state.status === 'loading' && <main className="route-notice"><p role="status">Buscando tu negocio…</p></main>}
      {state.status === 'error' && <main className="route-notice">
        <p role="alert">No pudimos cargar los datos de tu negocio.</p>
        <button type="button" className="seller-btn seller-btn-outline" onClick={reload}>Reintentar</button>
      </main>}
      {state.status === 'ready' && (
        <SellerOnboarding business={state.business} onPublished={goToProfile} onCancel={() => goToProfile(state.business.slug)} />
      )}
    </div>
  )
}
