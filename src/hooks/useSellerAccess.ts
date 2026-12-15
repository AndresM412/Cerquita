import { useEffect, useSyncExternalStore } from 'react'
import { getCurrentUser } from 'aws-amplify/auth'
import { Hub } from 'aws-amplify/utils'
import { getOwnBusiness } from '../lib/amplify-client'

type BusinessLink = NonNullable<Awaited<ReturnType<typeof getOwnBusiness>>>
export type SellerAccess = { status: 'loading' | 'guest' | 'session-error' }
  | { status: 'signed-in'; business?: BusinessLink | null }

// Una sola copia de la sesión para toda la app: al cambiar de vista la barra ya sabe
// quién entró y no vuelve a mostrar "Cargando…" ni parpadea.
let access: SellerAccess = { status: 'loading' }
let version = 0
let listening = false
const listeners = new Set<() => void>()

function setAccess(next: SellerAccess) {
  access = next
  listeners.forEach((listener) => listener())
}

/** Vuelve a consultar la sesión y el negocio sin borrar lo que ya se muestra. */
export async function refreshSellerAccess() {
  const current = ++version
  const update = (next: SellerAccess) => { if (current === version) setAccess(next) }
  try {
    const user = await getCurrentUser()
    try { update({ status: 'signed-in', business: await getOwnBusiness(user) }) }
    catch { update({ status: 'signed-in', business: access.status === 'signed-in' ? access.business : undefined }) }
  } catch (error) {
    update({ status: error instanceof Error && error.name === 'UserUnAuthenticatedException' ? 'guest' : 'session-error' })
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!listening) {
    listening = true
    Hub.listen('auth', ({ payload }) => {
      if (payload.event === 'signedOut') { version++; setAccess({ status: 'guest' }) }
      if (payload.event === 'signedIn') { setAccess({ status: 'loading' }); void refreshSellerAccess() }
    })
  }
  return () => { listeners.delete(listener) }
}

export function useSellerAccess() {
  // Cada vista nueva revisa en silencio por si cambió el negocio (por ejemplo, tras registrarlo)
  useEffect(() => { void refreshSellerAccess() }, [])
  return useSyncExternalStore(subscribe, () => access)
}
