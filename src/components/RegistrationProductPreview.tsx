import { useEffect, useRef } from 'react'
import type { ProductDraft } from '../lib/registration'
import { formatFromPrice } from '../lib/showcase'
import { Icon } from './Icon'

export function RegistrationProductPreview({ product }: { product: ProductDraft }) {
  const imageRef = useRef<HTMLImageElement>(null)
  const file = product.photo
  useEffect(() => {
    const image = imageRef.current
    if (!image || !file) return
    const url = URL.createObjectURL(file)
    image.src = url
    return () => { image.removeAttribute('src'); URL.revokeObjectURL(url) }
  }, [file])

  const price = formatFromPrice(Number(product.price))
  return <section className="seller-card registration-product-preview" aria-labelledby="registration-product-preview-title">
    <div className="seller-preview-head">
      <span id="registration-product-preview-title">Así se verá en tu perfil</span>
    </div>
    <div className="seller-preview-product">
      {file ? <img ref={imageRef} alt="" /> : <div className="registration-product-preview-placeholder"><Icon name="image" size={22} /></div>}
      <div>
        <strong>{product.name.trim() || 'Nombre del producto'}</strong>
        <p>{product.description.trim() || 'Aquí aparecerá la descripción de tu producto.'}</p>
        {product.presentation && <p>{product.presentation}</p>}
        {price && <span className="seller-preview-price">{price} MXN</span>}
      </div>
    </div>
  </section>
}
