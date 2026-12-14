import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as maplibregl from 'maplibre-gl'
import type { GeoJSONSource, Map as MapLibreMap, Marker } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// MapLibre dibuja en un "worker" aparte; Vite lo empaqueta y nos da su URL
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { LatLng } from '../../lib/geo'
import { asset } from '../../lib/assets'
import { getLocationConfig, mapStyleUrl } from '../../lib/location'
import {
  hasPosition,
  MAP_MAX_BOUNDS,
  movedEnough,
  pinOffsets,
  radiusForView,
  selectedZone,
  showsExactPin,
  viewChanged,
  type MapBusiness,
  type OriginKind,
} from '../../lib/map-features'
import { Icon } from '../Icon'
import { PlaceSearch } from '../search/PlaceSearch'
import './cerquita-map.css'

type Props = {
  businesses: MapBusiness[]
  /** Punto desde el que se busca: tu ubicación, la zona que exploras o la demo */
  origin: LatLng
  originKind: OriginKind
  /** Radio de la búsqueda actual, en km */
  radiusKm: number
  selectedId?: string | null
  /** Tocar un pin (id) o el mapa vacío (null) */
  onSelect?: (id: string | null) => void
  /** Botón "Mi ubicación" */
  onLocate?: () => void
  /**
   * Cambiar el punto de búsqueda: "Buscar en esta zona" (al mover o alejar el mapa, con el centro
   * y un radio que cubre lo que se ve) o un lugar elegido en la barra (sin radio: el de siempre)
   */
  onSearchArea?: (center: LatLng, radiusKm?: number) => void
}

maplibregl.setWorkerUrl(workerUrl)

const ZONES = 'zones'
const START_ZOOM = 14
/** Con menos zoom ya se vería más que México */
const MIN_ZOOM = 4

/** Lee un color de tokens.css para usarlo en las capas de MapLibre. */
function cssColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

type PinBusiness = MapBusiness & { id: string; publicLat: number; publicLng: number }

/**
 * Mapa de Amazon Location con MapLibre. Cada negocio es un pin:
 *  - con palomita (relleno): ubicación exacta, solo VERIFIED + showExactLocation;
 *  - de área (contorno): ubicación aproximada; al seleccionarlo aparece su círculo de ~500 m.
 * El punto de origen se marca en el mapa y se puede cambiar arrastrando + "Buscar en esta zona".
 */
export function CerquitaMap({
  businesses,
  origin,
  originKind,
  radiusKm,
  selectedId,
  onSelect,
  onLocate,
  onSearchArea,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const pinMarkers = useRef<Marker[]>([])
  const originMarker = useRef<Marker | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [legendOpen, setLegendOpen] = useState(false)
  const [pinElements, setPinElements] = useState<Map<string, HTMLElement>>(new Map())
  /** Lo que se ve después de que la persona movió, acercó o alejó el mapa */
  const [view, setView] = useState<{ center: LatLng; radiusKm: number } | null>(null)
  /** true mientras el movimiento lo hizo la persona (no un flyTo nuestro) */
  const userMoving = useRef(false)
  const config = getLocationConfig()

  // Los handlers de MapLibre se registran una sola vez; leemos siempre el más reciente
  const latestOnSelect = useRef(onSelect)
  useEffect(() => {
    latestOnSelect.current = onSelect
  })

  const pins = useMemo(
    () => businesses.filter((b): b is PinBusiness => !!b.id && hasPosition(b)),
    [businesses],
  )

  // El origen al abrir solo sirve para crear el mapa; después lo mueve el efecto de abajo
  const initialOrigin = useRef(origin)

  // Crear el mapa una vez
  useEffect(() => {
    if (!config || !containerRef.current) return
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: mapStyleUrl(config),
      center: [initialOrigin.current.lng, initialOrigin.current.lat],
      zoom: START_ZOOM,
      // Cerquita es solo para México: el mapa no se sale del país ni se aleja más que el país completo
      maxBounds: MAP_MAX_BOUNDS,
      minZoom: MIN_ZOOM,
      attributionControl: { compact: true },
    })
    mapRef.current = map

    // El estilo de Amazon trae vista de globo, y con globo MapLibre no respeta maxBounds: mapa plano
    map.on('style.load', () => map.setProjection({ type: 'mercator' }))

    map.on('load', () => {
      const primary = cssColor('--color-primary')
      map.addSource(ZONES, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      map.addLayer({
        id: 'zones-fill',
        type: 'fill',
        source: ZONES,
        paint: { 'fill-color': primary, 'fill-opacity': 0.2 },
      })
      map.addLayer({
        id: 'zones-line',
        type: 'line',
        source: ZONES,
        paint: { 'line-color': primary, 'line-width': 2, 'line-dasharray': [2, 2], 'line-opacity': 0.8 },
      })
      setLoaded(true)
    })

    // Tocar el mapa vacío quita la selección (los toques en un pin los maneja el pin)
    map.on('click', (event) => {
      const target = event.originalEvent.target
      if (target instanceof Element && target.closest('.maplibregl-marker')) return
      latestOnSelect.current?.(null)
    })

    // Solo cuenta lo que hace la persona (arrastrar, rueda, pellizcar, botones +/-), no nuestros flyTo
    map.on('dragstart', () => (userMoving.current = true))
    map.on('zoomstart', (event) => {
      if (event.originalEvent) userMoving.current = true
    })
    map.on('moveend', () => {
      if (!userMoving.current) return
      userMoving.current = false
      const center = map.getCenter()
      const corner = map.getBounds().getNorthEast()
      const point = { lat: center.lat, lng: center.lng }
      setView({ center: point, radiusKm: radiusForView(point, { lat: corner.lat, lng: corner.lng }) })
    })

    return () => {
      map.remove()
      mapRef.current = null
      setLoaded(false)
    }
  }, [config])

  // Cuando cambia el origen (llegó tu ubicación, "Mi ubicación", "Ver la zona de la demo"), centrar ahí.
  // Con "Buscar en esta zona" el origen ya es el centro del mapa, así que no se mueve.
  useEffect(() => {
    const map = mapRef.current
    if (!loaded || !map) return
    const center = map.getCenter()
    if (!movedEnough({ lat: center.lat, lng: center.lng }, origin)) return
    map.flyTo({ center: [origin.lng, origin.lat], zoom: Math.max(map.getZoom(), START_ZOOM - 1), duration: 800 })
  }, [loaded, origin])

  // Marca del origen: punto azul si eres tú; etiqueta "Buscando aquí" si exploras o es la demo
  useEffect(() => {
    const map = mapRef.current
    originMarker.current?.remove()
    originMarker.current = null
    if (!loaded || !map) return
    const element = document.createElement('div')
    if (originKind === 'user') {
      element.className = 'cerquita-map-user'
      element.setAttribute('aria-label', 'Tu ubicación')
    } else {
      element.className = 'cerquita-map-origin'
      element.setAttribute('aria-label', 'Punto desde el que se busca')
      element.textContent = originKind === 'demo' ? 'Zona demo' : 'Buscando aquí'
    }
    originMarker.current = new maplibregl.Marker({ element, anchor: originKind === 'user' ? 'center' : 'bottom' })
      .setLngLat([origin.lng, origin.lat])
      .addTo(map)
  }, [loaded, origin, originKind])

  // Círculo de ~500 m solo del negocio de área seleccionado
  useEffect(() => {
    const source = mapRef.current?.getSource<GeoJSONSource>(ZONES)
    if (loaded && source) void source.setData(selectedZone(businesses, selectedId))
  }, [loaded, businesses, selectedId])

  // Un pin por negocio; el contenido lo dibuja React con createPortal
  useEffect(() => {
    const map = mapRef.current
    if (!loaded || !map) return
    const offsets = pinOffsets(pins)
    const elements = new Map<string, HTMLElement>()
    pinMarkers.current = pins.map((business) => {
      const element = document.createElement('div')
      elements.set(business.id, element)
      return new maplibregl.Marker({ element, anchor: 'bottom', offset: offsets.get(business.id) ?? [0, 0] })
        .setLngLat([business.publicLng, business.publicLat])
        .addTo(map)
    })
    setPinElements(elements)
    return () => {
      pinMarkers.current.forEach((marker) => marker.remove())
      pinMarkers.current = []
    }
  }, [loaded, pins])

  // El pin seleccionado queda encima de los demás
  useEffect(() => {
    pinElements.forEach((element, id) => {
      const marker = element.closest('.maplibregl-marker')
      if (marker instanceof HTMLElement) marker.style.zIndex = id === selectedId ? '2' : ''
    })
  }, [pinElements, selectedId])

  const showSearchArea = !!onSearchArea && !!view && viewChanged(origin, radiusKm, view)

  function handleLocate() {
    onLocate?.()
    // Si ya estabas buscando desde tu ubicación pero moviste el mapa, regresar a ella
    if (originKind === 'user') mapRef.current?.flyTo({ center: [origin.lng, origin.lat], duration: 800 })
    setView(null)
  }

  function zoomBy(direction: 1 | -1) {
    userMoving.current = true
    if (direction > 0) mapRef.current?.zoomIn()
    else mapRef.current?.zoomOut()
  }

  if (!config) {
    return (
      <div className="cerquita-map cerquita-map-empty" role="status">
        El mapa no está disponible en este ambiente. La lista sigue funcionando.
      </div>
    )
  }

  return (
    <div className="cerquita-map">
      <div ref={containerRef} className="cerquita-map-canvas" />

      {pins.map((business) => {
        const element = pinElements.get(business.id)
        if (!element) return null
        const exact = showsExactPin(business)
        const selected = business.id === selectedId
        const name = business.name ?? 'Negocio'
        const classes = ['cerquita-map-pin', exact ? 'is-exact' : 'is-area', selected ? 'is-selected' : '']
        return createPortal(
          <button
            type="button"
            className={classes.join(' ').trim()}
            aria-label={`${name}, ${exact ? 'ubicación verificada' : 'zona aproximada'}`}
            aria-pressed={selected}
            onClick={() => onSelect?.(business.id)}
          >
            {selected && <span className="cerquita-map-pin-label">{name}</span>}
            <span className="cerquita-map-pin-dot">
              <img
                className="cerquita-map-pin-img"
                src={asset(exact ? 'pin-exacto.png' : 'pin-aproximado.png')}
                alt=""
              />
            </span>
          </button>,
          element,
          business.id,
        )
      })}

      {onSearchArea && (
        <PlaceSearch
          className="cerquita-map-place-search"
          label="Buscar un lugar en el mapa"
          placeholder="Busca una colonia, calle o ciudad"
          near={origin}
          onPick={(place) => {
            // Solo movemos el punto de búsqueda; el lugar no se guarda en ningún lado
            onSearchArea({ lat: place.lat, lng: place.lng })
            setView(null)
          }}
        />
      )}

      {showSearchArea && (
        <button
          type="button"
          className="cerquita-map-search-area"
          onClick={() => {
            onSearchArea(view.center, view.radiusKm)
            setView(null)
          }}
        >
          <Icon name="search" size={16} />
          Buscar en esta zona
        </button>
      )}

      <div className="cerquita-map-controls">
        <button type="button" className="cerquita-map-zoom" aria-label="Acercar" onClick={() => zoomBy(1)}>
          <Icon name="plus" size={20} />
        </button>
        <button type="button" className="cerquita-map-zoom" aria-label="Alejar" onClick={() => zoomBy(-1)}>
          <Icon name="minus" size={20} />
        </button>
        {onLocate && (
          <button type="button" aria-label="Mi ubicación" onClick={handleLocate}>
            <Icon name="locate" size={20} />
          </button>
        )}
      </div>

      <button
        type="button"
        className="cerquita-map-legend-toggle"
        aria-expanded={legendOpen}
        aria-label={legendOpen ? 'Ocultar leyenda del mapa' : 'Ver leyenda del mapa'}
        onClick={() => setLegendOpen((open) => !open)}
      >
        <Icon name="info" size={18} />
      </button>

      <div className={legendOpen ? 'cerquita-map-legend is-open' : 'cerquita-map-legend'}>
        <span className="cerquita-map-legend-item">
          <span className="cerquita-map-legend-pin is-area">
            <img className="cerquita-map-legend-img" src={asset('pin-aproximado.png')} alt="" />
          </span>
          Zona aproximada
        </span>
        <span className="cerquita-map-legend-item">
          <span className="cerquita-map-legend-pin is-exact">
            <img className="cerquita-map-legend-img" src={asset('pin-exacto.png')} alt="" />
          </span>
          Ubicación verificada
        </span>
      </div>
    </div>
  )
}
