import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { CharCount, PhotoInput } from './ShowcaseFields'
import { categoryOptions } from '../data/demo'
import type { Business } from '../lib/amplify-client'
import { deleteAccount, draftFromBusiness, saveBusinessEdit, type BusinessEditDraft } from '../lib/business-edit'
import { DELIVERY_DAYS, LIMITS } from '../lib/registration'
import '../pages/seller.css'
import '../pages/registration.css'

const PAYMENT_OPTIONS = [['efectivo', 'Efectivo'], ['transferencia', 'Transferencia'], ['tarjeta', 'Tarjeta']] as const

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

export function BusinessEditDialog({ business, onClose, onSaved }: { business: Business; onClose: () => void; onSaved: () => void }) {
  const [draft, setDraft] = useState<BusinessEditDraft>(() => draftFromBusiness(business))
  const set = (patch: Partial<BusinessEditDraft>) => setDraft((current) => ({ ...current, ...patch }))
  const { busy, error, submit } = useSubmit(async () => {
    await saveBusinessEdit(business.slug, draft)
    onSaved()
  }, 'No pudimos guardar los cambios. Intenta de nuevo.')
  const categories: string[] = categoryOptions.map(([label]) => label)
  if (draft.category && !categories.includes(draft.category)) categories.unshift(draft.category)

  return <Modal labelledBy="business-edit-title" busy={busy} onClose={onClose}>
    <h2 id="business-edit-title">Editar negocio</h2>
    <form onSubmit={(event) => { void submit(event) }}>
      <fieldset className="registration-fields" disabled={busy}>
        <label className="seller-field" htmlFor="edit-name">Nombre del negocio</label>
        <input className="seller-input" id="edit-name" required maxLength={LIMITS.businessName} value={draft.name} onChange={(e) => set({ name: e.target.value })} />
        <CharCount value={draft.name} max={LIMITS.businessName} />
        <label className="seller-field" htmlFor="edit-category">Categoría</label>
        <select className="seller-input seller-select" id="edit-category" required value={draft.category} onChange={(e) => set({ category: e.target.value })}>
          {categories.map((label) => <option key={label}>{label}</option>)}
        </select>
        <label className="seller-field" htmlFor="edit-description">Descripción corta (opcional)</label>
        <textarea className="seller-textarea" id="edit-description" rows={3} maxLength={LIMITS.description} value={draft.description} onChange={(e) => set({ description: e.target.value })} />
        <CharCount value={draft.description} max={LIMITS.description} />
        <label className="seller-field" htmlFor="edit-tags">Palabras para encontrarte (opcional)</label>
        <input className="seller-input" id="edit-tags" maxLength={LIMITS.tags} value={draft.tags} onChange={(e) => set({ tags: e.target.value })} placeholder="Tamales, desayunos, pedidos" />
        <PhotoInput id="edit-photo" label="Foto del negocio" file={draft.photo} existingPath={business.photoKeys?.[0]} onChange={(photo) => set({ photo })} />

        <label className="seller-field" htmlFor="edit-whatsapp">WhatsApp</label>
        <input className="seller-input" id="edit-whatsapp" type="tel" required maxLength={LIMITS.phone} value={draft.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} />
        <label className="seller-field" htmlFor="edit-phone">Teléfono adicional (opcional)</label>
        <input className="seller-input" id="edit-phone" type="tel" maxLength={LIMITS.phone} value={draft.phone} onChange={(e) => set({ phone: e.target.value })} />
        <label className="seller-field" htmlFor="edit-instagram">Instagram (opcional)</label>
        <input className="seller-input" id="edit-instagram" maxLength={LIMITS.instagram} value={draft.instagram} onChange={(e) => set({ instagram: e.target.value })} placeholder="@tu.negocio" />
        <label className="seller-field" htmlFor="edit-website">Página web (opcional)</label>
        <input className="seller-input" id="edit-website" type="url" maxLength={LIMITS.url} value={draft.website} onChange={(e) => set({ website: e.target.value })} placeholder="https://" />
        <label className="seller-field" htmlFor="edit-catalog">Enlace al catálogo completo (opcional)</label>
        <input className="seller-input" id="edit-catalog" type="url" maxLength={LIMITS.url} value={draft.catalogUrl} onChange={(e) => set({ catalogUrl: e.target.value })} placeholder="https://" />

        <span className="seller-field">Formas de pago (opcional)</span>
        <div className="registration-checkboxes">
          {PAYMENT_OPTIONS.map(([value, label]) => <label key={value}>
            <input type="checkbox" checked={draft.paymentMethods.includes(value)} onChange={() => set({
              paymentMethods: draft.paymentMethods.includes(value) ? draft.paymentMethods.filter((item) => item !== value) : [...draft.paymentMethods, value],
            })} />{label}
          </label>)}
        </div>
        <label className="registration-check"><input type="checkbox" checked={draft.homeDelivery} onChange={(e) => set({ homeDelivery: e.target.checked })} />Ofrezco envío a domicilio</label>

        <span className="seller-field">Días de atención (opcional)</span>
        <div className="seller-days" role="group" aria-label="Días de atención">
          {DELIVERY_DAYS.map((day) => <button key={day} type="button" aria-pressed={draft.days.includes(day)}
            className={draft.days.includes(day) ? 'seller-day is-selected' : 'seller-day'}
            onClick={() => set({ days: draft.days.includes(day) ? draft.days.filter((value) => value !== day) : [...draft.days, day] })}>{day}</button>)}
        </div>
        {draft.days.length > 0 && <div className="seller-time-row">
          <div><label className="seller-field" htmlFor="edit-opens">Abres a las</label><input className="seller-input" id="edit-opens" type="time" required value={draft.opens} onChange={(e) => set({ opens: e.target.value })} /></div>
          <div><label className="seller-field" htmlFor="edit-closes">Cierras a las</label><input className="seller-input" id="edit-closes" type="time" required value={draft.closes} onChange={(e) => set({ closes: e.target.value })} /></div>
        </div>}
        <p className="seller-help">La dirección de tu perfil y tu zona no cambian aquí.</p>

        {error && <p role="alert" className="seller-error">{error}</p>}
        <div className="profile-dialog-actions">
          <button type="button" className="seller-btn seller-btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" className="seller-btn seller-btn-primary">{busy ? 'Guardando…' : 'Guardar cambios'}</button>
        </div>
      </fieldset>
    </form>
  </Modal>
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
