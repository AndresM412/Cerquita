import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { Business } from '../lib/amplify-client'
import { deleteAccount } from '../lib/business-edit'
import '../pages/seller.css'
import '../pages/registration.css'

/** Abre el <dialog> nativo como modal; Escape lo cierra solo si no se está guardando. */
function Modal({ labelledBy, busy, onClose, children }: { labelledBy: string; busy: boolean; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return <dialog ref={dialog} className="profile-product-dialog" aria-labelledby={labelledBy}
    onCancel={(event) => { event.preventDefault(); if (!busy) onClose() }}>
    {children}
  </dialog>
}

function useSubmit(action: () => Promise<void>, fallback: string) {
  const pending = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try { await action() }
    catch (issue) { setError(issue instanceof Error ? issue.message : fallback) }
    finally { pending.current = false; setBusy(false) }
  }
  return { busy, error, submit }
}

const DELETE_WORD = 'ELIMINAR'

export function AccountDeleteDialog({ business, onClose, onDeleted }: { business: Business; onClose: () => void; onDeleted: () => void }) {
  const [typed, setTyped] = useState('')
  const matches = typed.trim().toUpperCase() === DELETE_WORD
  const { busy, error, submit } = useSubmit(async () => {
    await deleteAccount(business.slug)
    onDeleted()
  }, 'No pudimos eliminar tu cuenta. Intenta de nuevo.')

  return <Modal labelledBy="account-delete-title" busy={busy} onClose={onClose}>
    <h2 id="account-delete-title">¿Eliminar tu cuenta?</h2>
    <form onSubmit={(event) => { void submit(event) }}>
      <fieldset className="registration-fields" disabled={busy}>
        <p>Se borrarán tu cuenta y tu negocio <strong>{business.name}</strong>, con su muestrario, sus fotos y su ubicación privada. Dejará de aparecer en el mapa y en la búsqueda. <strong>No se puede deshacer.</strong></p>
        <p>Si solo quieres cambiar datos de tu negocio, usa <strong>Editar</strong>.</p>
        <label className="seller-field" htmlFor="delete-confirm">Para confirmar, escribe {DELETE_WORD}</label>
        <input className="seller-input" id="delete-confirm" autoComplete="off" maxLength={20} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={DELETE_WORD} />
        {error && <p role="alert" className="seller-error">{error}</p>}
        <div className="profile-dialog-actions">
          <button type="button" className="seller-btn seller-btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" className="seller-btn profile-delete-confirm" disabled={!matches}>{busy ? 'Eliminando…' : 'Eliminar cuenta'}</button>
        </div>
      </fieldset>
    </form>
  </Modal>
}
