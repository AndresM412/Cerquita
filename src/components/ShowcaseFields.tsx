import { useEffect, useRef, useState } from 'react'
import { usePhotoUrl } from '../hooks/usePhotoUrl'
import { validatePhoto } from '../lib/photos'
import { priceInput } from '../lib/input-filters'
import { LIMITS, type ProductDraft } from '../lib/registration'

export function PhotoInput({ id, label, file, existingPath, onChange }: {
  id: string; label: string; file?: File; existingPath?: string | null; onChange: (file: File | undefined) => void
}) {
  const previewRef = useRef<HTMLImageElement>(null)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const existingPhoto = usePhotoUrl(existingPath)
  useEffect(() => {
    const image = previewRef.current
    if (!file || !image) return
    const url = URL.createObjectURL(file)
    image.src = url
    return () => { image.removeAttribute('src'); URL.revokeObjectURL(url) }
  }, [file])
  return <div className="registration-photo-field">
    <label className="seller-field" htmlFor={id}>{label} (opcional)</label>
    {file ? <img ref={previewRef} className="registration-photo" alt={`${label}: vista previa`} />
      : existingPhoto && <img className="registration-photo" src={existingPhoto} alt={`${label}: foto actual`} />}
    <input id={id} ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
      const selected = event.target.files?.[0]
      if (!selected) return
      try { validatePhoto(selected); setError(''); onChange(selected) }
      catch (issue) {
        setError(issue instanceof Error ? issue.message : 'No pudimos abrir esa foto.')
        event.target.value = ''
      }
    }} />
    <p className="seller-help">JPG, PNG o WebP, máximo 5 MB. La foto será pública en tu negocio.</p>
    {file && <button type="button" className="seller-btn seller-btn-outline seller-btn-small" onClick={() => {
      onChange(undefined); setError('')
      if (inputRef.current) { inputRef.current.value = ''; inputRef.current.focus() }
    }}>{existingPath ? 'Conservar foto actual' : 'Quitar foto'}</button>}
    {error && <p className="seller-error" role="alert">{error}</p>}
  </div>
}

/** "45 / 160" debajo de un campo de texto largo. */
export function CharCount({ value, max }: { value: string; max: number }) {
  return <p className="seller-help seller-char-count" aria-live="polite">{value.length} / {max} caracteres</p>
}

export function ShowcaseFields({ product, onChange }: { product: ProductDraft; onChange: (patch: Partial<ProductDraft>) => void }) {
  const presentations = ['Por pieza', 'Por porción', 'Por caja', 'Por docena', 'Por pedido']
  if (product.presentation && !presentations.includes(product.presentation)) presentations.unshift(product.presentation)
  return <>
    <label className="seller-field" htmlFor="product-name">Nombre del producto</label>
    <input className="seller-input" id="product-name" required maxLength={LIMITS.productName} value={product.name} onChange={e => onChange({ name: e.target.value })} />
    <CharCount value={product.name} max={LIMITS.productName} />
    <label className="seller-field" htmlFor="product-description">Descripción (opcional)</label>
    <textarea className="seller-textarea" id="product-description" rows={4} maxLength={LIMITS.productDescription} value={product.description} onChange={e => onChange({ description: e.target.value })} />
    <CharCount value={product.description} max={LIMITS.productDescription} />
    <label className="seller-field" htmlFor="product-price">Precio desde, en MXN (opcional)</label>
    <input className="seller-input" id="product-price" type="text" inputMode="decimal" pattern="\d+(\.\d{1,2})?" placeholder="0.00"
      value={product.price} onChange={e => onChange({ price: priceInput(e.target.value) })} />
    <label className="seller-field" htmlFor="product-presentation">Presentación</label>
    <select className="seller-input seller-select" id="product-presentation" value={product.presentation} onChange={e => onChange({ presentation: e.target.value })}>
      {presentations.map(value => <option key={value}>{value}</option>)}
    </select>
  </>
}
