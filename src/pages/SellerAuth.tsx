import { Authenticator, translations } from '@aws-amplify/ui-react'
import { I18n } from 'aws-amplify/utils'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import '@aws-amplify/ui-react/styles.css'

import { BusinessEditPage } from './BusinessEditPage'
import { SellerOnboarding } from './SellerOnboarding'
import { CerquitaLoader } from '../components/CerquitaLoader'
import { Icon } from '../components/Icon'
import { NavBar } from '../components/layout/NavBar'
import { SellerAccessLinks } from '../components/SellerAccessLinks'
import { APP_NAME } from '../config/brand'
import { getOwnBusiness } from '../lib/amplify-client'
import './seller-auth.css'

I18n.putVocabularies(translations)
I18n.setLanguage('es')

/**
 * Encabezado de la tarjeta de acceso (Figma "Iniciar sesión").
 * La nav compartida se monta en el body para que ocupe todo el ancho; las
 * pestañas Iniciar sesión / Crear cuenta las pone Amplify.
 */
function AuthHeader() {
  return (
    <>
      {createPortal(
        <div className="auth-nav">
          <NavBar />
        </div>,
        document.body,
      )}
      <header className="auth-card-head">
        <span className="auth-brand-mark">
          <Icon name="pin" size={26} />
        </span>
        <div className="auth-card-titles">
          <h1>Bienvenido a {APP_NAME}</h1>
          <p>Conecta con los negocios y sabores de tu colonia.</p>
        </div>
      </header>
    </>
  )
}

/** Indicadores de confianza que acompañan a la tarjeta. */
function AuthFooter() {
  return (
    <div className="auth-trust">
      <span><Icon name="check-circle" size={16} /> Sin comisiones ocultas</span>
      <span><Icon name="message" size={16} /> Trato directo por WhatsApp</span>
    </div>
  )
}

const authComponents = { Header: AuthHeader, Footer: AuthFooter }


export function SellerAuth() {
  const [params] = useSearchParams()
  const initialState = params.get('modo') === 'registro' ? 'signUp' : 'signIn'
  return (
    <Authenticator key={initialState} initialState={initialState} components={authComponents}>
      {({ user }) => {
        if (!user) return <CerquitaLoader label="Cargando tu sesión…" />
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
      {/* La edición lleva "Cerrar sesión" en su propia barra; el registro no lo ofrece: se sale con "Cancelar" */}
      {(state.status === 'loading' || state.status === 'error') && <SellerAccessLinks className="seller-session-actions" signOutOnly />}
      {state.status === 'ready' && <BusinessEditPage slug={state.slug} />}
      {state.status === 'new' && <SellerOnboarding />}
      {state.status === 'loading' && <main className="route-notice"><CerquitaLoader label="Buscando tu negocio…" /></main>}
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
