import { describe, expect, it } from 'vitest'
import { mapStyleUrl, parsePlace, parseSuggestions, shortPlaceName } from './location'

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

describe('parsePlace: código postal', () => {
  it('lo toma si trae 5 dígitos y lo omite si no viene', () => {
    expect(parsePlace({ Position: [-89.66, 20.96], Address: { PostalCode: '97000' } })?.postalCode).toBe('97000')
    expect(parsePlace({ Position: [-89.66, 20.96], Address: {} })).not.toHaveProperty('postalCode')
  })
})

describe('parseSuggestions', () => {
  it('usa la dirección completa, cae al título y quita repetidos y vacíos', () => {
    expect(
      parseSuggestions([
        { PlaceId: 'a', Address: { Label: 'Pitágoras 10, Narvarte Oriente, CDMX' } },
        { PlaceId: 'b', Title: 'Mérida, Yucatán' },
        { PlaceId: 'c', Address: { Label: 'Pitágoras 10, Narvarte Oriente, CDMX' } },
        { PlaceId: 'd' },
      ]),
    ).toEqual([
      { id: 'a', label: 'Pitágoras 10, Narvarte Oriente, CDMX' },
      { id: 'b', label: 'Mérida, Yucatán' },
    ])
  })

  it('regresa una lista vacía si no hay resultados', () => {
    expect(parseSuggestions(undefined)).toEqual([])
  })
})

describe('mapStyleUrl', () => {
  it('arma la URL del estilo con la región y la key', () => {
    expect(mapStyleUrl({ apiKey: 'v1.public.abc', region: 'us-east-2', mapStyle: 'Standard' })).toBe(
      'https://maps.geo.us-east-2.amazonaws.com/v2/styles/Standard/descriptor?key=v1.public.abc',
    )
  })
})

describe('shortPlaceName', () => {
  it('deja las dos primeras partes de la dirección y respeta el límite', () => {
    expect(shortPlaceName('Metro Etiopía, Av. Cuauhtémoc 1000, Narvarte, Benito Juárez, CDMX', 80)).toBe('Metro Etiopía, Av. Cuauhtémoc 1000')
    expect(shortPlaceName('Parque Delta', 80)).toBe('Parque Delta')
    expect(shortPlaceName('Una calle con un nombre muy largo, Colonia', 10)).toBe('Una calle')
  })
})
