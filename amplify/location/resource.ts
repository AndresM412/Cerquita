import { Stack } from 'aws-cdk-lib'
import { CfnAPIKey } from 'aws-cdk-lib/aws-location'
import * as iam from 'aws-cdk-lib/aws-iam'
import {
  AwsCustomResource,
  AwsCustomResourcePolicy,
  Logging,
  PhysicalResourceId,
} from 'aws-cdk-lib/custom-resources'

/** Estilo de mapa de Amazon Location que usa el front (MapLibre). */
export const MAP_STYLE = 'Standard'

/**
 * Sitios desde donde el navegador puede usar la API key. La key viaja en el front
 * (es pública por diseño), así que se limita por sitio y por acción.
 */
const ALLOWED_REFERERS = [
  'https://cerquita-hackaton.amplify.app/*',
  // Vistas previas de los PR: Amplify Gen 3 las publica como pr-21-xxxx--cerquita-hackaton.amplify.app
  // (con "--", no como subdominio)
  'https://*--cerquita-hackaton.amplify.app/*',
  'https://*.cerquita-hackaton.amplify.app/*',
  'http://localhost:*',
  'http://127.0.0.1:*',
]

/**
 * API key de Amazon Location (Maps y Places v2): pintar el mapa y convertir
 * direcciones en coordenadas. No crea recursos de mapa: usa los proveedores por defecto.
 * Cada sandbox y producción tienen la suya (el nombre sale del stack).
 */
export function createLocationApiKey(stack: Stack) {
  const region = stack.region
  // Nombre único por ambiente: "cerquita-" + nombre del stack (que ya es único en la cuenta)
  const keyName = `cerquita-${stack.stackName}`

  const key = new CfnAPIKey(stack, 'LocationApiKey', {
    keyName,
    description: 'Cerquita: mapa y búsqueda de direcciones desde el navegador',
    noExpiry: true,
    // AWS no deja cambiar las restricciones de una key usada en los últimos 7 días sin
    // confirmarlo; sin esto, agregar un sitio a la lista hace fallar el despliegue
    forceUpdate: true,
    restrictions: {
      allowActions: [
        'geo-maps:GetTile',
        'geo-maps:GetStaticMap',
        'geo-places:Geocode',
        'geo-places:ReverseGeocode',
        'geo-places:Autocomplete',
      ],
      allowResources: [
        `arn:aws:geo-maps:${region}::provider/default`,
        `arn:aws:geo-places:${region}::provider/default`,
      ],
      allowReferers: ALLOWED_REFERERS,
    },
  })

  // CloudFormation no expone el valor de la key: se lee una vez con DescribeKey
  const keyValue = new AwsCustomResource(stack, 'LocationApiKeyValue', {
    onUpdate: {
      service: 'Location',
      action: 'DescribeKey',
      parameters: { KeyName: key.keyName },
      physicalResourceId: PhysicalResourceId.of(key.keyName),
      outputPaths: ['Key'],
      logging: Logging.withDataHidden(),
    },
    policy: AwsCustomResourcePolicy.fromStatements([
      new iam.PolicyStatement({ actions: ['geo:DescribeKey'], resources: [key.attrArn] }),
    ]),
    installLatestAwsSdk: false,
  })
  keyValue.node.addDependency(key)

  return {
    apiKey: keyValue.getResponseField('Key'),
    region,
    mapStyle: MAP_STYLE,
  }
}
