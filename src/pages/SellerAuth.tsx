import { Authenticator, translations } from '@aws-amplify/ui-react'
import { I18n } from 'aws-amplify/utils'
import '@aws-amplify/ui-react/styles.css'

import { SellerOnboarding } from './SellerOnboarding'
import './seller-auth.css'

I18n.putVocabularies(translations)
I18n.setLanguage('es')

export function SellerAuth() {
  return (
    <Authenticator>
      {({ signOut }) => (
        <>
          <button type="button" onClick={signOut}>
            Cerrar sesión
          </button>
          <SellerOnboarding />
        </>
      )}
    </Authenticator>
  )
}
