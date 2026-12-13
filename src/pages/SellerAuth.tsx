import { Authenticator, translations } from '@aws-amplify/ui-react'
import { I18n } from 'aws-amplify/utils'
import '@aws-amplify/ui-react/styles.css'
import './seller-auth.css'

I18n.putVocabularies(translations)
I18n.setLanguage('es')

export function SellerAuth() {
  return (
    <Authenticator>
      {({ signOut }) => (
        <main>
          <h1>Sesión iniciada</h1>
          <p>El registro del negocio todavía está en preparación.</p>
          <button type="button" onClick={signOut}>
            Cerrar sesión
          </button>
        </main>
      )}
    </Authenticator>
  )
}