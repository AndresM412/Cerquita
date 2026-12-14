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
      {({ user, signOut }) => (
        <div className="seller-session">
          <div className="seller-session-actions">
            <button type="button" onClick={signOut}>Cerrar sesión</button>
          </div>
          <SellerOnboarding key={user?.userId} />
        </div>
      )}
    </Authenticator>
  )
}
