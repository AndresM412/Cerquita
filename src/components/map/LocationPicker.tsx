import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import type { Map as MapLibreMap, Marker } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { LatLng } from '../../lib/geo'
import { getLocationConfig, mapStyleUrl, reverseGeocode, type GeocodedPlace } from '../../lib/location'
import { MAP_MAX_BOUNDS } from '../../lib/map-features'
import { PlaceSearch } from '../search/PlaceSearch'
import './location-picker.css'

maplibregl.setWorkerUrl(workerUrl)

/** Centro de CDMX, mientras la persona no elige su punto */
const DEFAULT_CENTER: LatLng = { lat: 19.4326, lng: -99.1332 }

/**
 * Mapa para que quien vende marque su negocio: busca la dirección o arrastra el pin.
 * El punto es EXACTO y solo lo ve su dueño: quien lo use lo guarda en PrivateLocation
 * y publica solo la zona (toPublicLocation de geo.ts).
 */
export function LocationPicker({
  value, onChange, start,
  searchLabel = 'Buscar la dirección de tu negocio',
  placeholder = 'Escribe tu calle, número y colonia',
  help = 'Arrastra el pin o toca el mapa para marcar el lugar exacto. Solo tu cuenta lo ve.',
}: {
  value: LatLng | null
  /** Dónde empieza el mapa si todavía no hay punto (por ejemplo, la zona del negocio) */
  start?: LatLng | null
  onChange: (place: GeocodedPlace) => void
  searchLabel?: string
  placeholder?: string
  help?: string
}) {
  const config = getLocationConfig()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const markerRef = useRef<Marker | null>(null)
  const [status, setStatus] = useState('')
  const latestOnChange = useRef(onChange)
  useEffect(() => { latestOnChange.current = onChange })
  const initial = useRef(value ?? start ?? null)
  const request = useRef(0)

  // Pin movido a mano: el punto es el del pin; la dirección y la colonia, las más cercanas
  async function pickPoint(point: LatLng) {
    const current = ++request.current
    setStatus('Buscando la dirección…')
    try {
      const place = await reverseGeocode(point)
      if (current !== request.current) return
      latestOnChange.current({ zoneLabel: 'Zona sin nombre', label: '', ...place, ...point })
      setStatus('')
    } catch {
      if (current === request.current) setStatus('No pudimos leer la dirección de ese punto. Intenta moverlo de nuevo.')
    }
  }
  const latestPickPoint = useRef(pickPoint)
  useEffect(() => { latestPickPoint.current = pickPoint })

  useEffect(() => {
    if (!config || !containerRef.current) return
    const start = initial.current ?? DEFAULT_CENTER
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: mapStyleUrl(config),
      center: [start.lng, start.lat],
      zoom: initial.current ? 16 : 11,
      maxBounds: MAP_MAX_BOUNDS,
      attributionControl: { compact: true },
    })
    map.on('style.load', () => map.setProjection({ type: 'mercator' }))
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    const marker = new maplibregl.Marker({ draggable: true, color: getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim() })
      .setLngLat([start.lng, start.lat])
      .addTo(map)
    marker.on('dragend', () => {
      const { lng, lat } = marker.getLngLat()
      void latestPickPoint.current({ lat, lng })
    })
    map.on('click', (event) => {
      marker.setLngLat(event.lngLat)
      void latestPickPoint.current({ lat: event.lngLat.lat, lng: event.lngLat.lng })
    })
    mapRef.current = map
    markerRef.current = marker
    return () => { map.remove(); mapRef.current = null; markerRef.current = null }
  }, [config])

  // El punto también cambia desde fuera (buscador o "Buscar mi zona"): el pin lo sigue
  useEffect(() => {
    const marker = markerRef.current
    if (!value || !marker) return
    const at = marker.getLngLat()
    if (Math.abs(at.lat - value.lat) < 1e-7 && Math.abs(at.lng - value.lng) < 1e-7) return
    marker.setLngLat([value.lng, value.lat])
    mapRef.current?.flyTo({ center: [value.lng, value.lat], zoom: Math.max(mapRef.current.getZoom(), 16) })
  }, [value])

  if (!config) return <p className="seller-help">El mapa no está disponible en este ambiente. Usa el código postal.</p>

  return <div className="location-picker">
    <PlaceSearch label={searchLabel} placeholder={placeholder}
      onPick={(place) => { request.current++; setStatus(''); latestOnChange.current(place) }} />
    <div ref={containerRef} className="location-picker-map" role="application"
      aria-label={'Mapa: ' + help} />
    <p className="seller-help" aria-live="polite">{status || help}</p>
  </div>
}
