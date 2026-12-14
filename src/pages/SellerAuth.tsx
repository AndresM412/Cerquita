import { Authenticator, translations } from '@aws-amplify/ui-react'
import { I18n } from 'aws-amplify/utils'
import { useEffect, useState } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import '@aws-amplify/ui-react/styles.css'

import { BusinessEditPage } from './BusinessEditPage'
import { SellerOnboarding } from './SellerOnboarding'
import { SellerAccessLinks } from '../components/SellerAccessLinks'
import { getOwnBusiness } from '../lib/amplify-client'
import './seller-auth.css'

I18n.putVocabularies(translations)
I18n.setLanguage('es')

export function SellerAuth() {
  const [params] = useSearchParams()
  const initialState = params.get('modo') === 'registro' ? 'signUp' : 'signIn'
  return (
    <Authenticator key={initialState} initialState={initialState}>
      {({ user }) => {
        if (!user) return <p role="status">Cargando tu sesión…</p>
        return <SellerSession key={user.userId} user={user} />
      }}
    </Authenticator>
  )
}

type BusinessCheck = { status: 'loading' | 'error' | 'new' } | { status: 'ready'; slug: string }

function SellerSession({ user: { userId, username } }: { user: { userId: string; username: string } }) {
  const [state, setState] = useState<BusinessCheck>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  // /vender/editar abre la edición; las demás rutas de /vender llevan al perfil si ya hay negocio
  const editing = useLocation().pathname.replace(/\/$/, '') === '/vender/editar'

  useEffect(() => {
    let active = true
    void getOwnBusiness({ userId, username }).then((business) => {
      if (active) setState(business ? { status: 'ready', slug: business.slug } : { status: 'new' })
    }).catch(() => {
      if (active) setState({ status: 'error' })
    })
    return () => { active = false }
  }, [userId, username, attempt])

  if (state.status === 'ready' && !editing) return <Navigate to={`/negocio/${encodeURIComponent(state.slug)}`} replace />

  return (
    <div className="seller-session">
      {/* La vista de edición lleva "Cerrar sesión" en su propia barra */}
      {state.status !== 'ready' && <SellerAccessLinks className="seller-session-actions" signOutOnly />}
      {state.status === 'ready' && <BusinessEditPage slug={state.slug} />}
      {state.status === 'new' && <SellerOnboarding />}
      {state.status === 'loading' && <main className="route-notice"><p role="status">Buscando tu negocio…</p></main>}
      {state.status === 'error' && <main className="route-notice">
        <p role="alert">No pudimos consultar tu negocio.</p>
        <button type="button" onClick={() => {
          setState({ status: 'loading' })
          setAttempt((current) => current + 1)
        }}>Reintentar</button>
      </main>}
    </div>
  )
}
