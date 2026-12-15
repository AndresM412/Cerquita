import { Authenticator, translations, useAuthenticator } from '@aws-amplify/ui-react'
import { confirmResetPassword, type ConfirmResetPasswordInput } from 'aws-amplify/auth'
import { I18n } from 'aws-amplify/utils'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import '@aws-amplify/ui-react/styles.css'

import { BusinessEditPage } from './BusinessEditPage'
import { SellerOnboarding } from './SellerOnboarding'
import { CerquitaLoader } from '../components/CerquitaLoader'
import { Icon, type IconName } from '../components/Icon'
import { NavBar } from '../components/layout/NavBar'
import { SellerAccessLinks } from '../components/SellerAccessLinks'
import { APP_NAME } from '../config/brand'
import { getOwnBusiness } from '../lib/amplify-client'
import { asset } from '../lib/assets'
import './seller-auth.css'

I18n.putVocabularies(translations)
I18n.setLanguage('es')

/** Avisa al formulario de inicio de sesión que la contraseña se acaba de restablecer. */
const PasswordResetContext = createContext<{ done: boolean; setDone: (done: boolean) => void }>({
  done: false,
  setDone: () => {},
})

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
        <img className="auth-brand-logo" src={asset('logo-cerquita.png')} alt="" width={64} height={64} />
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

/** Título de los pasos sin pestañas (olvidé mi contraseña, restablecerla), alineado con el encabezado. */
function StepHeader({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <div className="auth-step-head">
      <span className="auth-step-icon" aria-hidden="true"><Icon name={icon} size={20} /></span>
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  )
}

function ForgotPasswordHeader() {
  // Si vuelve a pedir un código, el aviso anterior ya no aplica
  const { setDone } = useContext(PasswordResetContext)
  useEffect(() => { setDone(false) }, [setDone])
  return <StepHeader icon="mail" title="¿Olvidaste tu contraseña?" text="Escribe tu correo y te enviaremos un código para crear una nueva." />
}

function ConfirmResetPasswordHeader() {
  return <StepHeader icon="lock" title="Crea tu nueva contraseña" text="Escribe el código que llegó a tu correo y elige una contraseña nueva." />
}

/** El paso del código no trae forma de regresar; esta la agrega. */
function ConfirmResetPasswordFooter() {
  const { toSignIn } = useAuthenticator((context) => [context.toSignIn])
  return (
    <button type="button" className="auth-back-link" onClick={toSignIn}>
      <Icon name="arrow-left" size={14} /> Volver a iniciar sesión
    </button>
  )
}

function SignInHeader() {
  const { done } = useContext(PasswordResetContext)
  if (!done) return null
  return (
    <p className="auth-success" role="status">
      <Icon name="check-circle" size={18} />
      <span><strong>Contraseña restablecida.</strong> Inicia sesión con tu nueva contraseña.</span>
    </p>
  )
}

const authComponents = {
  Header: AuthHeader,
  Footer: AuthFooter,
  SignIn: { Header: SignInHeader },
  ForgotPassword: { Header: ForgotPasswordHeader },
  ConfirmResetPassword: { Header: ConfirmResetPasswordHeader, Footer: ConfirmResetPasswordFooter },
}

export function SellerAuth() {
  const [params] = useSearchParams()
  const initialState = params.get('modo') === 'registro' ? 'signUp' : 'signIn'
  const [resetDone, setResetDone] = useState(false)
  const resetContext = useMemo(() => ({ done: resetDone, setDone: setResetDone }), [resetDone])
  // Mismo servicio que usa Amplify; solo marca el aviso cuando el cambio sale bien
  const services = useMemo(() => {
    const handleForgotPasswordSubmit = async (input: ConfirmResetPasswordInput) => {
      await confirmResetPassword(input)
      setResetDone(true)
    }
    // Amplify declara una firma con contexto que no usa: lo llama solo con el input
    return { handleForgotPasswordSubmit: handleForgotPasswordSubmit as typeof confirmResetPassword }
  }, [])
  return (
    <PasswordResetContext.Provider value={resetContext}>
      <Authenticator key={initialState} initialState={initialState} components={authComponents} services={services}>
        {({ user }) => {
          if (!user) return <CerquitaLoader label="Cargando tu sesión…" />
          return <SellerSession key={user.userId} user={user} />
        }}
      </Authenticator>
    </PasswordResetContext.Provider>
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
