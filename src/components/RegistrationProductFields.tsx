import { useEffect, useRef, useState } from 'react'
import { priceInput } from '../lib/input-filters'
import { validatePhoto } from '../lib/photos'
import { LIMITS, type ProductDraft } from '../lib/registration'
import { Icon } from './Icon'
import { CharCount } from './ShowcaseFields'

type ProductFieldsProps = {
  product: ProductDraft
  onChange: (patch: Partial<ProductDraft>) => void
}

export function RegistrationProductPhoto({ product, onChange }: ProductFieldsProps) {
  const imageRef = useRef<HTMLImageElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const file = product.photo
  const id = `product-photo-${product.draftId}`

  useEffect(() => {
    const image = imageRef.current
    if (!file || !image) return
    const url = URL.createObjectURL(file)
    image.src = url
    return () => { image.removeAttribute('src'); URL.revokeObjectURL(url) }
  }, [file])

  return <div className="registration-photo-field">
    <div className="seller-product-photo registration-product-photo">
      {file ? <img className="registration-photo" ref={imageRef} alt="Vista previa de la foto del producto" />
        : <div className="registration-product-photo-placeholder"><Icon name="image" size={32} /><span>Sin foto por ahora</span></div>}
      <label className="seller-photo-button">
        <Icon name="camera" size={18} /> {file ? 'Cambiar foto' : 'Elegir foto'}
        <input id={id} ref={inputRef} type="file" className="visually-hidden" accept="image/jpeg,image/png,image/webp"
          aria-describedby={`${id}-help`} onChange={(event) => {
            const selected = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (!selected) return
            try { validatePhoto(selected); setError(''); onChange({ photo: selected }) }
            catch (issue) { setError(issue instanceof Error ? issue.message : 'No pudimos abrir esa foto.') }
          }} />
      </label>
    </div>
    <p className="seller-help" id={`${id}-help`}>JPG, PNG o WebP, máximo 5 MB. La foto será pública en tu negocio.</p>
    {file && <button type="button" className="seller-btn seller-btn-outline seller-btn-small" onClick={() => {
      onChange({ photo: undefined }); setError(''); inputRef.current?.focus()
    }}>Quitar foto</button>}
    {error && <p className="seller-error" role="alert">{error}</p>}
  </div>
}

export function RegistrationProductDetails({ product, onChange }: ProductFieldsProps) {
  return <>
    <label className="seller-field" htmlFor="product-name">Nombre del producto</label>
    <input className="seller-input" id="product-name" required maxLength={LIMITS.productName} value={product.name} onChange={e => onChange({ name: e.target.value })} />
    <CharCount value={product.name} max={LIMITS.productName} />
    <div className="seller-label-row">
      <label className="seller-field" htmlFor="product-description">Descripción (opcional)</label>
      <span className="seller-counter" id="product-description-count">{product.description.length} / {LIMITS.productDescription}</span>
    </div>
    <textarea className="seller-textarea" id="product-description" aria-describedby="product-description-count" rows={4} maxLength={LIMITS.productDescription} value={product.description} onChange={e => onChange({ description: e.target.value })} />
  </>
}

export function RegistrationProductPrice({ product, onChange }: ProductFieldsProps) {
  const presentations = ['Por pieza', 'Por porción', 'Por caja', 'Por docena', 'Por pedido']
  if (product.presentation && !presentations.includes(product.presentation)) presentations.unshift(product.presentation)
  const mode = product.priceMode ?? 'starting'

  return <>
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
        <div className="registration-price-amount">
          <span aria-hidden="true">$</span>
          <input className="seller-input" id="product-price" type="text" inputMode="decimal" pattern="\d+(\.\d{1,2})?" value={product.price}
            placeholder="0.00" aria-describedby="product-price-help" onChange={e => onChange({ price: priceInput(e.target.value) })} />
          <span aria-hidden="true">MXN</span>
        </div>
      </div>
      <div>
        <label className="seller-field" htmlFor="product-presentation">Presentación</label>
        <select className="seller-input seller-select" id="product-presentation" value={product.presentation} onChange={e => onChange({ presentation: e.target.value })}>
          {presentations.map(value => <option key={value}>{value}</option>)}
        </select>
      </div>
    </div>
    <p className="seller-help" id="product-price-help">El monto es opcional. En el perfil público se muestra como «Desde».</p>
  </>
}
