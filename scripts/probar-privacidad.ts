/**
 * Comprueba, como visitante sin sesión, las reglas de privacidad del AGENTS.md (sección 5).
 * Correrlo antes de cerrar cualquier tarea que toque datos.
 *
 *   npm run probar-privacidad                                        # sandbox (lee ./amplify_outputs.json)
 *   npm run probar-privacidad -- --outputs prod/amplify_outputs.json # otro ambiente, p. ej. producción
 *
 * Solo lee; no escribe nada. Termina con error si alguna regla falla.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Amplify } from 'aws-amplify'
import { getBusinessBySlug, getClient, listShowcase, searchNearby } from '../src/lib/amplify-client'
import { toPublicLocation } from '../src/lib/geo'

const args = process.argv.slice(2)
const outputsFlag = args.indexOf('--outputs')
const outputsPath = resolve(outputsFlag >= 0 ? args[outputsFlag + 1] : 'amplify_outputs.json')
Amplify.configure(JSON.parse(readFileSync(outputsPath, 'utf8')))

// Centro de las colonias del seed (Narvarte / Del Valle)
const ORIGIN = { lat: 19.3925, lng: -99.1555 }

let failures = 0
function check(ok: boolean, label: string, detail = '') {
  console.log(`${ok ? '✅' : '❌'} ${label}${detail ? ` — ${detail}` : ''}`)
  if (!ok) failures++
}
const message = (error: unknown) => (error instanceof Error ? error.message : String(error))
const isAuthorizationError = (detail: string) => /unauthorized|not authorized|access denied/i.test(detail)

console.log(`Probando como visitante sin sesión contra: ${outputsPath}\n`)

// Regla 1 y 6: las direcciones exactas no se pueden leer sin sesión
try {
  const { data, errors } = await getClient().models.PrivateLocation.list()
  check(
    (data?.length ?? 0) === 0 && Boolean(errors?.length) &&
      Boolean(errors?.every((error) => isAuthorizationError(error.message))),
    'Direcciones exactas (PrivateLocation) bloqueadas',
    `${data?.length ?? 0} registros visibles · ${errors?.[0]?.message ?? 'sin mensaje de error'}`,
  )
} catch (error) {
  check(false, 'No se pudo comprobar el bloqueo de PrivateLocation', message(error))
}

// La búsqueda pública funciona y solo regresa datos públicos
let businesses: Awaited<ReturnType<typeof searchNearby>> = []
try {
  businesses = await searchNearby({ ...ORIGIN, radiusKm: 25 })
  check(businesses.length > 0, 'La búsqueda cercana funciona sin sesión', `${businesses.length} negocios`)
} catch (error) {
  check(false, 'La búsqueda cercana funciona sin sesión', message(error))
}

const withOwner = businesses.filter((b) => 'owner' in b && b.owner)
check(withOwner.length === 0, 'La búsqueda no revela quién es la persona dueña (owner)', `${withOwner.length} con owner`)

// Regla 2 y 3: sin pin, la ubicación pública es el centro de la celda, no el punto exacto
const zones = businesses.filter((b) => !(b.verificationStatus === 'VERIFIED' && b.showExactLocation))
const exact = zones.filter((b) => {
  const center = toPublicLocation({ lat: b.publicLat, lng: b.publicLng })
  return Math.abs(center.lat - b.publicLat) > 1e-9 || Math.abs(center.lng - b.publicLng) > 1e-9
})
check(
  exact.length === 0,
  'Los negocios sin pin solo muestran zona aproximada',
  exact.length ? `revisar: ${exact.map((b) => b.name).join(', ')}` : `${zones.length} revisados`,
)

// El perfil y el muestrario se abren sin sesión
const sample = businesses[0]
if (sample) {
  try {
    const profile = await getBusinessBySlug(sample.slug)
    check(Boolean(profile), 'El perfil se abre sin sesión', sample.name)
  } catch (error) {
    check(false, 'El perfil se abre sin sesión', message(error))
  }
  try {
    const products = await listShowcase(sample.id)
    check(true, 'El muestrario se abre sin sesión', `${products.length} productos`)
  } catch (error) {
    check(false, 'El muestrario se abre sin sesión', message(error))
  }
}

console.log(failures ? `\n${failures} prueba(s) fallaron.` : '\nTodo bien: la privacidad se cumple.')
process.exit(failures ? 1 : 0)
