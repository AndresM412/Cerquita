// Antes del build, escribe amplify_outputs.json (la dirección del backend) si no existe.
// En la app Gen 3 que publica la página viene de una variable de entorno:
//   - AMPLIFY_OUTPUTS_GZIP_BASE64: el JSON comprimido con gzip y en base64. Se usa esta
//     porque la consola limita cada variable a 4096 bytes y el JSON completo no cabe.
//   - AMPLIFY_OUTPUTS_JSON: el JSON tal cual (solo sirve si es pequeño).
// Para generar el valor comprimido: node prepare-amplify-config.cjs --comprimir <archivo>
const fs = require('node:fs')
const zlib = require('node:zlib')

const outputPath = 'amplify_outputs.json'

if (process.argv[2] === '--comprimir') {
  const json = JSON.stringify(JSON.parse(fs.readFileSync(process.argv[3], 'utf8')))
  process.stdout.write(zlib.gzipSync(json, { level: 9 }).toString('base64'))
  process.exit(0)
}

function readConfig() {
  const compressed = process.env.AMPLIFY_OUTPUTS_GZIP_BASE64
  if (compressed) return zlib.gunzipSync(Buffer.from(compressed, 'base64')).toString('utf8')
  return process.env.AMPLIFY_OUTPUTS_JSON
}

if (!fs.existsSync(outputPath)) {
  let config
  try {
    config = readConfig()
  } catch {
    console.error('AMPLIFY_OUTPUTS_GZIP_BASE64 no se pudo descomprimir.')
    process.exit(1)
  }
  if (!config) {
    console.error('Falta la configuración: AMPLIFY_OUTPUTS_GZIP_BASE64 o AMPLIFY_OUTPUTS_JSON.')
    process.exit(1)
  }

  try {
    const parsed = JSON.parse(config)
    fs.writeFileSync(outputPath, config)
    console.log(`Configuración de Amplify preparada (${parsed.data ? 'con' : 'sin'} base de datos).`)
  } catch {
    console.error('La configuración de Amplify no contiene JSON válido.')
    process.exit(1)
  }
}
