import { useEffect, useRef, useState } from 'react'
import { APP_NAME } from '../config/brand'
import { validatePhoto } from '../lib/photos'
import { Icon, type IconName } from './Icon'

export function BusinessPhotoPreview({ file, name, description, category, categoryIcon, onChange }: {
  file?: File
  name: string
  description: string
  category: string
  categoryIcon?: IconName
  onChange: (file: File | undefined) => void
}) {
  const thumbnail = useRef<HTMLImageElement>(null)
  const preview = useRef<HTMLImageElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    const images = [thumbnail.current, preview.current]
    images.forEach((image) => { if (image) image.src = url })
    return () => {
      images.forEach((image) => image?.removeAttribute('src'))
      URL.revokeObjectURL(url)
    }
  }, [file])

  return <>
    <section className="seller-card" aria-labelledby="business-photo-title">
      <h2 id="business-photo-title">Foto de perfil del negocio</h2>
      <p className="seller-card-lead">Sube tu logotipo o una foto de tus productos. Así tus clientes podrán reconocer tu negocio.</p>
      <div className="seller-photo-row registration-business-photo">
        {file ? <img ref={thumbnail} className="seller-photo-thumb" alt="Foto seleccionada del negocio" />
          : <div className="seller-photo-thumb registration-photo-placeholder"><Icon name="camera" size={24} /></div>}
        <div className="seller-photo-info">
          <strong>{file ? 'Foto seleccionada' : 'Agrega una foto (opcional)'}</strong>
          <span id="business-photo-help">JPG, PNG o WebP, máximo 5 MB. Recomendamos una imagen cuadrada.</span>
          <div className="registration-photo-actions">
            <label className="seller-btn seller-btn-outline seller-btn-small registration-photo-picker">
              <Icon name="camera" size={16} /> {file ? 'Cambiar foto' : 'Elegir foto'}
              <input ref={input} type="file" className="visually-hidden" accept="image/jpeg,image/png,image/webp"
                aria-describedby="business-photo-help" onChange={(event) => {
                  const selected = event.currentTarget.files?.[0]
                  event.currentTarget.value = ''
                  if (!selected) return
                  try { validatePhoto(selected); setError(''); onChange(selected) }
                  catch (issue) { setError(issue instanceof Error ? issue.message : 'No pudimos abrir esa foto.') }
                }} />
            </label>
            {file && <button type="button" className="seller-btn seller-btn-outline seller-btn-small" onClick={() => {
              onChange(undefined); setError(''); input.current?.focus()
            }}>Quitar foto</button>}
          </div>
        </div>
      </div>
      {error && <p className="seller-error" role="alert">{error}</p>}
    </section>

    <section className="seller-card" aria-labelledby="business-preview-title">
      <div className="seller-preview-head">
        <span id="business-preview-title">Vista previa en {APP_NAME}</span>
        <span className="seller-chip seller-chip-green">Vista previa</span>
      </div>
      <div className="seller-preview-row registration-business-preview">
        {file ? <img ref={preview} alt="" />
          : <div className="registration-photo-placeholder registration-preview-placeholder"><Icon name="storefront" size={22} /></div>}
        <div>
          <strong className="seller-preview-name">{name.trim() || 'Nombre de tu negocio'}</strong>
          {category && <span className="seller-preview-category">{categoryIcon && <Icon name={categoryIcon} size={14} />}{category}</span>}
          <p>{description.trim() || 'Aquí aparecerá la descripción de tu negocio.'}</p>
        </div>
      </div>
    </section>
  </>
}
