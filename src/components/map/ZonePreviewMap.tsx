import { useEffect, useRef } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { asset } from '../../lib/assets'
import { getLocationConfig, mapStyleUrl } from '../../lib/location'
import { MAP_MAX_BOUNDS, selectedZone, showsExactPin, type MapBusiness } from '../../lib/map-features'
import './zone-preview-map.css'

maplibregl.setWorkerUrl(workerUrl)

/**
 * Mapa chico del perfil: el pin del negocio en su punto PÚBLICO (publicLat/publicLng).
 * Zona aproximada: pin de área y su círculo de ~500 m. Pin exacto solo si es VERIFIED + showExactLocation.
 * Es solo una vista previa: no se mueve; para explorar está el link a Google Maps.
 */
export function ZonePreviewMap({ business }: { business: MapBusiness & { publicLat: number; publicLng: number } }) {
  const config = getLocationConfig()
  const containerRef = useRef<HTMLDivElement>(null)
  const { publicLat, publicLng } = business
  const exact = showsExactPin(business)

  useEffect(() => {
    if (!config || !containerRef.current) return
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: mapStyleUrl(config),
      center: [publicLng, publicLat],
      zoom: exact ? 15 : 14,
      maxBounds: MAP_MAX_BOUNDS,
      interactive: false,
      attributionControl: { compact: true },
    })
    map.on('style.load', () => map.setProjection({ type: 'mercator' }))

    if (!exact) {
      map.on('load', () => {
        const primary = getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim()
        // El mismo círculo que el mapa principal dibuja al seleccionar un negocio de área
        map.addSource('zone', { type: 'geojson', data: selectedZone([{ id: 'zona', publicLat, publicLng }], 'zona') })
        map.addLayer({ id: 'zone-fill', type: 'fill', source: 'zone', paint: { 'fill-color': primary, 'fill-opacity': 0.2 } })
        map.addLayer({
          id: 'zone-line', type: 'line', source: 'zone',
          paint: { 'line-color': primary, 'line-width': 2, 'line-dasharray': [2, 2], 'line-opacity': 0.8 },
        })
      })
    }

    const pin = document.createElement('img')
    pin.className = 'zone-preview-pin'
    pin.src = asset(exact ? 'pin-exacto.png' : 'pin-aproximado.png')
    pin.alt = ''
    new maplibregl.Marker({ element: pin, anchor: 'bottom' }).setLngLat([publicLng, publicLat]).addTo(map)

    return () => map.remove()
  },[config, publicLat, publicLng, exact])

  if (!config) return null

  return <div ref={containerRef} className="zone-preview-map" role="img"
    aria-label={exact ? 'Mapa con la ubicación verificada del negocio' : 'Mapa con la zona aproximada del negocio'} />
}
