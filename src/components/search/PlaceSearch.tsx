import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { LatLng } from '../../lib/geo'
import { autocompleteAddress, geocodeAddress, type GeocodedPlace, type PlaceSuggestion } from '../../lib/location'
import { Icon } from '../Icon'
import './place-search.css'

/** Letras mínimas antes de pedir sugerencias, y espera después de la última tecla */
const MIN_CHARS = 3
const DEBOUNCE_MS = 300

type Props = {
  /** Se llama con el punto del lugar elegido (exacto: quien lo use decide qué hace con él) */
  onPick: (place: GeocodedPlace) => void
  placeholder: string
  label: string
  /** Para dar prioridad a los resultados cercanos */
  near?: LatLng
  className?: string
}

/**
 * Buscador de direcciones y lugares de México con autocompletado (Amazon Location).
 * Escribe → lista de sugerencias → al elegir una, pide su punto y llama a onPick.
 */
export function PlaceSearch({ onPick, placeholder, label, near, className }: Props) {
  const listId = useId()
  const [text, setText] = useState('')
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  /** Texto que ya se eligió: no vuelve a pedir sugerencias para él */
  const picked = useRef('')

  // El punto cercano cambia seguido; las sugerencias no se vuelven a pedir por eso
  const nearRef = useRef(near)
  useEffect(() => {
    nearRef.current = near
  })

  const term = text.trim()

  useEffect(() => {
    if (term.length < MIN_CHARS || term === picked.current) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      autocompleteAddress(term, nearRef.current, controller.signal)
        .then((items) => {
          setSuggestions(items)
          setActive(-1)
          setOpen(true)
          setMessage(items.length ? '' : 'No encontramos ese lugar. Prueba con otra dirección o colonia.')
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return
          console.warn('Autocompletado no disponible', error)
          setSuggestions([])
          setMessage('No pudimos buscar sugerencias. Escribe la dirección y presiona Enter.')
        })
    }, DEBOUNCE_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [term])

  async function choose(query: string) {
    const clean = query.trim()
    if (!clean) return
    picked.current = clean
    setText(clean)
    setOpen(false)
    setSuggestions([])
    setBusy(true)
    setMessage('')
    try {
      const place = await geocodeAddress(clean, nearRef.current)
      if (place) onPick(place)
      else setMessage('No encontramos ese lugar. Prueba con otra dirección o colonia.')
    } catch (error) {
      console.warn('No se pudo ubicar el lugar', error)
      setMessage('No pudimos buscar ese lugar. Revisa tu conexión e inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Enter busca aquí mismo: el buscador puede estar dentro de otro formulario (registro, edición)
    if (event.key === 'Enter') {
      event.preventDefault()
      void choose(suggestions[active]?.label ?? suggestions[0]?.label ?? text)
      return
    }
    if (!open || suggestions.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => (index + 1) % suggestions.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => (index <= 0 ? suggestions.length - 1 : index - 1))
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  function clear() {
    picked.current = ''
    setText('')
    setSuggestions([])
    setOpen(false)
    setMessage('')
  }

  const showList = open && suggestions.length > 0

  return (
    <div className={['place-search', className].filter(Boolean).join(' ')} role="search">
      <div className="place-search-box">
        <Icon name={busy ? 'locate' : 'pin'} size={18} className="place-search-icon" />
        <input
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          value={text}
          placeholder={placeholder}
          onChange={(event) => {
            setText(event.target.value)
            setMessage('')
            if (event.target.value.trim().length < MIN_CHARS) {
              setSuggestions([])
              setOpen(false)
            }
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          onBlur={() => setOpen(false)}
        />
        {text && (
          <button type="button" className="place-search-clear" aria-label="Borrar búsqueda" onClick={clear}>
            <Icon name="x" size={16} />
          </button>
        )}
      </div>

      <ul id={listId} role="listbox" className="place-search-list" hidden={!showList}>
        {suggestions.map((suggestion, index) => (
          <li
            key={suggestion.id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === active}
            className={index === active ? 'is-active' : undefined}
            // mousedown en vez de click: el input pierde el foco (y cierra la lista) antes del click
            onMouseDown={(event) => {
              event.preventDefault()
              void choose(suggestion.label)
            }}
          >
            <Icon name="pin" size={14} />
            <span>{suggestion.label}</span>
          </li>
        ))}
      </ul>

      {message && (
        <p className="place-search-message" role="status">
          {message}
        </p>
      )}
    </div>
  )
}
