import { useEffect, useRef, useState, type FormEvent } from 'react'
import { PhotoInput, ShowcaseFields } from './ShowcaseFields'
import type { Product } from '../lib/amplify-client'
import { newProduct } from '../lib/registration'
import { saveShowcase } from '../lib/showcase-save'
import '../pages/seller.css'
import '../pages/registration.css'

export type ProductAction = { kind: 'add' } | { kind: 'edit' | 'delete'; product: Product }

export function ProfileProductDialog({ slug, action, onClose, onSaved }: {
  slug: string; action: ProductAction; onClose: () => void; onSaved: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const pending = useRef(false)
  const attemptedAdds = useRef(new Set<string>())
  const product = action.kind === 'add' ? undefined : action.product
  const [draft, setDraft] = useState(() => product ? {
    ...newProduct(), draftId: product.id, name: product.name, description: product.description ?? '',
    presentation: product.presentation || 'Por pieza', price: product.price == null ? '' : String(product.price),
  } : newProduct())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const deleting = action.kind === 'delete'
  const title = deleting ? '¿Eliminar producto?' : product ? 'Editar producto' : 'Agregar producto'

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    pending.current = true
    setSaving(true)
    setError('')
    try {
      await saveShowcase(slug, deleting ? [] : [draft], product ? [product.id] : [], attemptedAdds.current)
      onSaved()
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'No pudimos guardar los cambios. Intenta de nuevo.')
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  return <dialog ref={dialog} className="profile-product-dialog" aria-labelledby="product-dialog-title"
    onCancel={(event) => { event.preventDefault(); if (!pending.current) onClose() }}>
    <h2 id="product-dialog-title">{title}</h2>
    <form onSubmit={(event) => { void submit(event) }}>
      <fieldset className="registration-fields" disabled={saving}>
        {deleting ? <p>Se quitará <strong>{product?.name}</strong> de tu muestrario.</p> : <>
          <ShowcaseFields product={draft} onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))} />
          <PhotoInput id="showcase-dialog-photo" label="Foto del producto" file={draft.photo} existingPath={product?.photoKey}
            onChange={(photo) => setDraft((current) => ({ ...current, photo }))} />
        </>}
        {error && <p role="alert" className="seller-error">{error}</p>}
        <div className="profile-dialog-actions">
          <button type="button" className="seller-btn seller-btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" className={`seller-btn ${deleting ? 'profile-delete-confirm' : 'seller-btn-primary'}`}>
            {saving ? (deleting ? 'Eliminando…' : 'Guardando…') : deleting ? 'Eliminar producto' : 'Guardar producto'}
          </button>
        </div>
      </fieldset>
    </form>
  </dialog>
}
