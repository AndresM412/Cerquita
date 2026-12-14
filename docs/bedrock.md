# Búsqueda con Amazon Nova 2 Lite

Implementación en `feat/busqueda-ia`. Este documento acompaña la revisión y el despliegue;
no afirma que el backend compartido ya tenga los cambios.

## Flujo

1. La persona escribe una consulta en `/buscar`; se ejecuta primero la búsqueda normal.
2. Solo si esa búsqueda termina correctamente con cero coincidencias, se interpreta el texto con IA.
3. La Lambda `aiSearch` recibe solo ese texto y etiquetas de categorías públicas de la zona.
4. Amazon Nova 2 Lite devuelve categoría, hasta tres palabras o frases, y filtros de abierto ahora y envío.
5. Se valida la respuesta y se consulta `searchNearby`. Las tarjetas siempre son negocios reales.
6. Si no hay coincidencias de palabras, se puede ampliar a la categoría interpretada.
7. Ante error, límite o respuesta inválida, se conserva la respuesta de la búsqueda normal. Otra búsqueda puede volver a interpretarse automáticamente.

La categoría elegida manualmente y los filtros explícitos tienen prioridad sobre los sugeridos.
El mapa recibe una palabra o categoría interpretable por su búsqueda normal; no activa Bedrock.
Si hay coincidencias normales, no se llama a Bedrock. Los filtros de horario, envío y verificación
se aplican después y no disparan la IA por dejar vacía la lista.

## Modelo y permisos

- Modelo: **Amazon Nova 2 Lite**, perfil `us.amazon.nova-2-lite-v1:0`.
- La Lambda y AppSync se despliegan en **us-east-2 (Ohio)**. La inferencia puede procesarse en
  Ohio, Virginia u Oregón, conforme al perfil US de AWS.
- Permiso de la Lambda: solo `bedrock:InvokeModel` para ese perfil y ese modelo en sus tres destinos.
- No tiene permisos para tablas DynamoDB, S3 ni `PrivateLocation`.
- No se generan API keys ni se agregan secretos de Bedrock al frontend. La Lambda usa su rol de IAM.
- Entrada: máximo 350 caracteres y 20 categorías de hasta 80 caracteres.
- Salida: máximo 256 tokens, razonamiento extendido sin activar, sin reintentos automáticos del SDK.
- Timeout de la petición al modelo: 10 segundos; timeout de Lambda: 20 segundos.
- La pestaña reutiliza hasta 20 interpretaciones para evitar llamadas duplicadas.
- No se registran consultas, respuestas, coordenadas ni credenciales en los logs de esta función.
  Si falla la invocación, se registra únicamente el nombre del tipo de error.
- Los filtros y las palabras se aplican a los resultados públicos devueltos por `searchNearby`
  (hasta 50 negocios). No es una búsqueda vectorial ni consulta productos individuales.

## Prueba local y sandbox

Desde la raíz del proyecto:

```cmd
npm install
npm run lint && npm test && npm run build
npx tsc --noEmit -p amplify/tsconfig.json
```

`npm install` agrega el SDK de Bedrock y actualiza `package-lock.json`; incluir ese lock en el PR.

Desplegar primero en el sandbox personal, con credenciales vigentes:

```cmd
npx ampx sandbox --identifier luis
```

Esperar a que el despliegue termine y se escriba el `amplify_outputs.json` actualizado. Ese archivo
es local y no se sube al repositorio. En otra terminal:

```cmd
npm run dev
```

Abrir `/buscar` y probar sin activar ninguna casilla:

- `Quiero algo dulce para un cumpleaños` → categoría existente de postres y negocios de la zona.
- `Comida abierta ahora con envío a domicilio` → categoría y filtros, si hay negocios que los cumplan.
- Buscar `tamales` → coincidencias normales, sin invocar Bedrock.
- Probar sin sesión y con sesión.
- `npm run probar-privacidad` → `PrivateLocation` bloqueado para visitantes.

Si una consulta sin coincidencias no se interpreta, comprobar que la configuración activa ya tenga
`aiSearch` y que existan negocios en la zona. Una configuración antigua conserva la búsqueda normal.
Si aparece el aviso de que no se pudo ampliar la búsqueda, revisar CloudWatch de la Lambda `ai-search`.

## Backend compartido y página pública

Este cambio agrega una consulta y un tipo de respuesta; no cambia tablas ni reglas de dueño.
El workflow de producción solo acepta `main`. No ejecutarlo desde una rama de PR ni cambiar su confianza IAM.

1. Revisar el PR y sus checks; comprobar la función primero en el sandbox.
2. Al integrar en `main`, esperar el workflow **Backend de producción** hasta que termine correctamente.
3. Generar la configuración **del backend compartido**, sin reemplazar la del sandbox:

```cmd
npx ampx generate outputs --app-id d1pjbr6nhtlkob --branch produccion --out-dir .amplify/produccion
node prepare-amplify-config.cjs --comprimir .amplify/produccion/amplify_outputs.json | clip
```

4. Pegar ese valor en `AMPLIFY_OUTPUTS_GZIP_BASE64`, en la app de la página pública, para los ambientes
   que deban usarlo. Publicar de nuevo la página desde Amplify.
5. Verificar el registro de negocios, la búsqueda normal, la interpretación automática y la privacidad en la URL pública.

La página puede desplegarse antes que el backend: mientras use una configuración sin `aiSearch`,
mantiene la búsqueda normal. La variable de configuración no se actualiza sola.
Nunca pegar la configuración del sandbox `luis` en producción.

## Referencias

- [Nova 2 Lite: modelo, perfil US y regiones](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-2-lite.html).
- [Converse API con Nova 2](https://docs.aws.amazon.com/nova/latest/nova2-userguide/using-converse-api.html).
- [Permisos para perfiles de inferencia](https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles-prereq.html).
- [Consultas personalizadas con Amplify Gen 2](https://docs.amplify.aws/react/build-a-backend/data/custom-business-logic/).
