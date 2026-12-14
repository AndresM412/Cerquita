import { describe, expect, it } from 'vitest'
import { mapStyleUrl, parsePlace } from './location'

describe('parsePlace', () => {
  it('toma el punto (lng, lat) y la colonia de District', () => {
    const place = parsePlace({
      Position: [-99.15946, 19.38303],
      Address: { Label: 'Pitágoras 1000, Narvarte Poniente, CDMX', District: 'Narvarte Poniente', Locality: 'Benito Juárez' },
    })
    expect(place).toEqual({
      lat: 19.38303,
      lng: -99.15946,
      zoneLabel: 'Col. Narvarte Poniente',
      label: 'Pitágoras 1000, Narvarte Poniente, CDMX',
    })
  })

  it('usa la alcaldía si no hay colonia y no duplica "Col."', () => {
    expect(parsePlace({ Position: [-99.1, 19.4], Address: { Locality: 'Benito Juárez' } })?.zoneLabel).toBe('Col. Benito Juárez')
    expect(parsePlace({ Position: [-99.1, 19.4], Address: { District: 'Colonia Del Valle' } })?.zoneLabel).toBe('Col. Del Valle')
  })

  it('regresa null si no hay resultado', () => {
    expect(parsePlace(undefined)).toBeNull()
    expect(parsePlace({ Address: { District: 'Narvarte' } })).toBeNull()
  })
})

describe('mapStyleUrl', () => {
  it('arma la URL del estilo con la región y la key', () => {
    expect(mapStyleUrl({ apiKey: 'v1.public.abc', region: 'us-east-2', mapStyle: 'Standard' })).toBe(
      'https://maps.geo.us-east-2.amazonaws.com/v2/styles/Standard/descriptor?key=v1.public.abc',
    )
  })
})
