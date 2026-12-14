import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as maplibregl from 'maplibre-gl'
import type { GeoJSONSource, Map as MapLibreMap, Marker } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// MapLibre dibuja en un "worker" aparte; Vite lo empaqueta y nos da su URL
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { LatLng } from '../../lib/geo'
import { getLocationConfig, mapStyleUrl } from '../../lib/location'
import {
  buildZones,
  businessesInZone,
  hasPosition,
  MAP_MAX_BOUNDS,
  movedEnough,
  showsExactPin,
  type MapBusiness,
  type OriginKind,
} from '../../lib/map-features'
import { Icon } from '../Icon'
import './cerquita-map.css'

type Props = {
  businesses: MapBusiness[]
  /** Punto desde el que se busca: tu ubicación, la zona que exploras o la demo */
  origin: LatLng
  originKind: OriginKind
  selectedId?: string | null
  onSelect?: (id: string) => void
  /** Botón "Mi ubicación" */
  onLocate?: () => void
  /** Botón "Buscar en esta zona" (aparece al arrastrar el mapa): recibe el centro del mapa */
  onSearchArea?: (center: LatLng) => void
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

/**
 * Mapa de Amazon Location con MapLibre.
 * Negocios sin verificar → círculo de ~500 m. Verificados con punto exacto → pin.
 * El punto de origen se marca en el mapa y se puede cambiar arrastrando + "Buscar en esta zona".
 */
export function CerquitaMap({
  businesses,
  origin,
  originKind,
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
  const [pinElements, setPinElements] = useState<Map<string, HTMLElement>>(new Map())
  /** Centro del mapa después de que la persona lo arrastró */
  const [draggedTo, setDraggedTo] = useState<LatLng | null>(null)
  const config = getLocationConfig()

  // Los handlers de MapLibre se registran una sola vez; leemos siempre los datos más recientes
  const latest = useRef({ businesses, onSelect })
  useEffect(() => {
    latest.current = { businesses, onSelect }
  })

  const pins = useMemo(
    () => businesses.filter((b): b is MapBusiness & { id: string } => !!b.id && hasPosition(b) && showsExactPin(b)),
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
        paint: {
          'fill-color': primary,
          'fill-opacity': ['case', ['get', 'selected'], 0.3, 0.14],
        },
      })
      map.addLayer({
        id: 'zones-line',
        type: 'line',
        source: ZONES,
        paint: {
          'line-color': primary,
          'line-width': ['case', ['get', 'selected'], 3, 1.5],
          'line-dasharray': [2, 2],
          'line-opacity': 0.7,
        },
      })
      setLoaded(true)
    })

    map.on('click', 'zones-fill', (event) => {
      const key = event.features?.[0]?.properties?.key
      const first = typeof key === 'string' ? businessesInZone(latest.current.businesses, key)[0] : undefined
      if (first?.id) latest.current.onSelect?.(first.id)
    })
    map.on('mouseenter', 'zones-fill', () => (map.getCanvas().style.cursor = 'pointer'))
    map.on('mouseleave', 'zones-fill', () => (map.getCanvas().style.cursor = ''))

    // Solo cuenta lo que mueve la persona (arrastrar), no lo que movemos nosotros
    let dragging = false
    map.on('dragstart', () => (dragging = true))
    map.on('moveend', () => {
      if (!dragging) return
      dragging = false
      const center = map.getCenter()
      setDraggedTo({ lat: center.lat, lng: center.lng })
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

  // Marca del origen: punto azul si eres tú; pin de "buscando aquí" si exploras o es la demo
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

  // Círculos de zona (y cuál está seleccionado)
  useEffect(() => {
    const source = mapRef.current?.getSource<GeoJSONSource>(ZONES)
    if (loaded && source) void source.setData(buildZones(businesses, selectedId))
  }, [loaded, businesses, selectedId])

  // Pines de negocios verificados: el contenido lo dibuja React con createPortal
  useEffect(() => {
    const map = mapRef.current
    if (!loaded || !map) return
    const elements = new Map<string, HTMLElement>()
    pinMarkers.current = pins.map((business) => {
      const element = document.createElement('div')
      elements.set(business.id, element)
      return new maplibregl.Marker({ element, anchor: 'bottom' })
        .setLngLat([business.publicLng as number, business.publicLat as number])
        .addTo(map)
    })
    setPinElements(elements)
    return () => {
      pinMarkers.current.forEach((marker) => marker.remove())
      pinMarkers.current = []
    }
  }, [loaded, pins])

  const showSearchArea = !!onSearchArea && !!draggedTo && movedEnough(origin, draggedTo)

  function handleLocate() {
    onLocate?.()
    // Si ya estabas buscando desde tu ubicación pero moviste el mapa, regresar a ella
    if (originKind === 'user') mapRef.current?.flyTo({ center: [origin.lng, origin.lat], duration: 800 })
    setDraggedTo(null)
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
        const selected = business.id === selectedId
        const name = business.name ?? 'Negocio'
        return createPortal(
          <button
            type="button"
            className={selected ? 'cerquita-map-pin is-selected' : 'cerquita-map-pin'}
            aria-label={`${name}, ubicación verificada`}
            aria-pressed={selected}
            onClick={() => onSelect?.(business.id)}
          >
            {selected && <span className="cerquita-map-pin-label">{name}</span>}
            <span className="cerquita-map-pin-dot">
              <Icon name="check-circle" size={18} />
            </span>
          </button>,
          element,
          business.id,
        )
      })}

      {showSearchArea && (
        <button
          type="button"
          className="cerquita-map-search-area"
          onClick={() => {
            onSearchArea(draggedTo)
            setDraggedTo(null)
          }}
        >
          <Icon name="search" size={16} />
          Buscar en esta zona
        </button>
      )}

      <div className="cerquita-map-controls">
        <button type="button" aria-label="Acercar" onClick={() => mapRef.current?.zoomIn()}>
          <Icon name="plus" size={20} />
        </button>
        <button type="button" aria-label="Alejar" onClick={() => mapRef.current?.zoomOut()}>
          <Icon name="minus" size={20} />
        </button>
        {onLocate && (
          <button type="button" aria-label="Mi ubicación" onClick={handleLocate}>
            <Icon name="locate" size={20} />
          </button>
        )}
      </div>

      <div className="cerquita-map-legend">
        <span className="cerquita-map-legend-item">
          <span className="cerquita-map-legend-zone" />
          Zona aproximada
        </span>
        <span className="cerquita-map-legend-item">
          <Icon name="check-circle" size={16} />
          Ubicación verificada
        </span>
      </div>
    </div>
  )
}
