import { useEffect, useState } from 'react'
import { getCurrentUser } from 'aws-amplify/auth'
import { Hub } from 'aws-amplify/utils'
import { getOwnBusiness } from '../lib/amplify-client'

export function useOwnProfile(slug: string) {
  const [ownedSlug, setOwnedSlug] = useState<string | null>(null)

  useEffect(() => {
    let version = 0
    async function check() {
      const current = ++version
      setOwnedSlug(null)
      try {
        const user = await getCurrentUser()
        const business = await getOwnBusiness(user, slug)
        if (current === version) setOwnedSlug(business?.slug ?? null)
      } catch {
        // El perfil público sigue disponible si no hay sesión o falla la consulta.
      }
    }
    const unsubscribe = Hub.listen('auth', ({ payload }) => {
      if (payload.event === 'signedIn') void check()
      if (payload.event === 'signedOut') { version++; setOwnedSlug(null) }
    })
    void check()
    return () => { version++; unsubscribe() }
  }, [slug])

  return ownedSlug === slug
}
