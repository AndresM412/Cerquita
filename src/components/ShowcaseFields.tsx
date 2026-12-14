import { useEffect, useRef, useState } from 'react'
import { usePhotoUrl } from '../hooks/usePhotoUrl'
import { validatePhoto } from '../lib/photos'
import type { ProductDraft } from '../lib/registration'
import { Icon } from './Icon'

export function PhotoInput({ id, label, file, existingPath, onChange, featured = false }: {
  id: string; label: string; file?: File; existingPath?: string | null; featured?: boolean; onChange: (file: File | undefined) => void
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
  const fileInput = <input id={id} ref={inputRef} type="file" className={featured ? 'visually-hidden' : undefined}
    accept="image/jpeg,image/png,image/webp" aria-describedby={`${id}-help`} onChange={(event) => {
      const selected = event.currentTarget.files?.[0]
      if (!selected) return
      event.currentTarget.value = ''
      try { validatePhoto(selected); setError(''); onChange(selected) }
      catch (issue) {
        setError(issue instanceof Error ? issue.message : 'No pudimos abrir esa foto.')
      }
    }} />
  const image = file ? <img ref={previewRef} className="registration-photo" alt={`${label}: vista previa`} />
    : existingPhoto && <img className="registration-photo" src={existingPhoto} alt={`${label}: foto actual`} />
  return <div className="registration-photo-field">
    {featured ? <div className="seller-product-photo registration-product-photo">
      {image || <div className="registration-product-photo-placeholder"><Icon name="image" size={32} /><span>Sin foto por ahora</span></div>}
      <label className="seller-photo-button"><Icon name="camera" size={18} /> {file || existingPhoto ? 'Cambiar foto' : 'Elegir foto'}{fileInput}</label>
    </div> : <>
      <label className="seller-field" htmlFor={id}>{label} (opcional)</label>
      {image}
      {fileInput}
    </>}
    <p className="seller-help" id={`${id}-help`}>JPG, PNG o WebP, máximo 5 MB. La foto será pública en tu negocio.</p>
    {file && <button type="button" className="seller-btn seller-btn-outline seller-btn-small" onClick={() => {
      onChange(undefined); setError('')
      if (inputRef.current) { inputRef.current.value = ''; inputRef.current.focus() }
    }}>{existingPath ? 'Conservar foto actual' : 'Quitar foto'}</button>}
    {error && <p className="seller-error" role="alert">{error}</p>}
  </div>
}

type ShowcaseFieldProps = { product: ProductDraft; onChange: (patch: Partial<ProductDraft>) => void }

export function ShowcaseDetails({ product, onChange }: ShowcaseFieldProps) {
  return <>
    <label className="seller-field" htmlFor="product-name">Nombre del producto</label>
    <input className="seller-input" id="product-name" required maxLength={120} value={product.name} onChange={e => onChange({ name: e.target.value })} />
    <div className="seller-label-row">
      <label className="seller-field" htmlFor="product-description">Descripción (opcional)</label>
      <span className="seller-counter" id="product-description-count">{product.description.length} / 240</span>
    </div>
    <textarea className="seller-textarea" id="product-description" aria-describedby="product-description-count" rows={4} maxLength={240} value={product.description} onChange={e => onChange({ description: e.target.value })} />
  </>
}

export function ShowcasePrice({ product, onChange, featured = false }: ShowcaseFieldProps & { featured?: boolean }) {
  const presentations = ['Por pieza', 'Por porción', 'Por caja', 'Por docena', 'Por pedido']
  if (product.presentation && !presentations.includes(product.presentation)) presentations.unshift(product.presentation)
  const mode = product.priceMode ?? 'starting'
  const amount = <input className="seller-input" id="product-price" type="number" min="0.01" step="0.01" value={product.price}
    aria-describedby={featured ? 'product-price-help' : undefined} onChange={e => onChange({ price: e.target.value })} />
  const presentation = <>
    <label className="seller-field" htmlFor="product-presentation">Presentación</label>
    <select className="seller-input seller-select" id="product-presentation" value={product.presentation} onChange={e => onChange({ presentation: e.target.value })}>
      {presentations.map(value => <option key={value}>{value}</option>)}
    </select>
  </>
  if (featured) return <>
    <fieldset className="registration-fields registration-price-options">
      <legend className="visually-hidden">Tipo de precio</legend>
      {([
        ['fixed', 'Precio específico', 'Un solo precio fijo'],
        ['starting', 'Precio variado', 'Desde un monto'],
      ] as const).map(([value, label, hint]) => (
        <label className={`seller-choice registration-price-choice${mode === value ? ' is-selected' : ''}`} key={value}>
          <input type="radio" name="registration-price-mode" checked={mode === value} onChange={() => onChange({ priceMode: value })} />
          <span><strong>{label}</strong><small>{hint}</small></span>
        </label>
      ))}
    </fieldset>
    <div className="registration-price-row">
      <div>
        <label className="seller-field" htmlFor="product-price">{mode === 'fixed' ? 'Monto (MXN)' : 'Monto desde (MXN)'}</label>
        <div className="registration-price-amount"><span aria-hidden="true">$</span>{amount}<span aria-hidden="true">MXN</span></div>
      </div>
      <div>{presentation}</div>
    </div>
    <p className="seller-help" id="product-price-help">El monto es opcional. En el perfil público se muestra como «Desde».</p>
  </>
  return <>
    <label className="seller-field" htmlFor="product-price">Precio desde, en MXN (opcional)</label>
    {amount}
    {presentation}
  </>
}

export function ShowcaseFields(props: ShowcaseFieldProps) {
  return <><ShowcaseDetails {...props} /><ShowcasePrice {...props} /></>
}
