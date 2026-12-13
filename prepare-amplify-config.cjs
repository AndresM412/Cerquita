const fs = require('node:fs')

const outputPath = 'amplify_outputs.json'
const config = process.env.AMPLIFY_OUTPUTS_JSON

if (!fs.existsSync(outputPath)) {
  if (!config) {
    console.error('Falta la configuración AMPLIFY_OUTPUTS_JSON.')
    process.exit(1)
  }

  try {
    JSON.parse(config)
    fs.writeFileSync(outputPath, config)
    console.log('Configuración de Amplify preparada.')
  } catch {
    console.error('AMPLIFY_OUTPUTS_JSON no contiene JSON válido.')
    process.exit(1)
  }
}
