# AGENTS.md · Cerquita v1

Guía para agentes de código (y personas) que trabajen en este repo. Define **la versión 1**: lo mínimo que tiene que funcionar en la demo del hackathon. Si algo no está aquí, no se construye todavía.

`ROADMAP.md` es la visión completa. **Cuando este archivo y el roadmap no coincidan, manda este archivo.**

---

## 1. Qué es el proyecto

Aplicación web (se usa desde el navegador; no hay app para instalar) para que negocios informales aparezcan en un mapa, los encuentren por lo que venden y les escriban directo por WhatsApp, **sin exponer su dirección exacta**.

**Origen:** "neni" es un término popularizado en México (y extendido en redes sociales hispanohablantes) para referirse a mujeres microemprendedoras que venden productos o servicios por internet y coordinan entregas en puntos intermedios o a domicilio. Ellas inspiran el proyecto, pero **la app es para cualquier persona que emprenda**: los textos de la UI no asumen género ("Registra tu negocio", "persona vendedora", "tu negocio"; evitar "vendedora" o "vendedor" a secas).

**Nombre:** **Cerquita**. Eslogan: "Encuentra lo que vende tu barrio". Ambos viven en una sola constante, `APP_NAME` y `APP_TAGLINE` en `src/config/brand.ts`, y en el `<title>` de `index.html`. Ningún componente escribe el nombre a mano.

"Neni" se usa en la narrativa (video, README, landing), **nunca** en el nombre de la app ni como forma de llamar a quien la usa.

Hackathon AWS desde Cero (Código Facilito). **Code freeze: lun 14 dic, 16:00 CDMX.** Todo el código se escribe entre el 11 y el 14 de diciembre.

---

## 2. Alcance de v1

### Entra en v1

| # | Funcionalidad | Ruta |
|---|---|---|
| 1 | **Landing**: propuesta de valor, buscador, CTAs "Buscar cerca de mí" y "Registrar mi negocio" | `/` |
| 2 | **Mapa** con Amazon Location Service + MapLibre: pin de área para zonas aproximadas (al tocarlo, círculo ~500 m), pin exacto solo para negocios verificados, lista ordenada por distancia | `/mapa?q=` |
| 3 | **Búsqueda / lista** por texto y categoría, con filtros "Abierto ahora" y "Envío a domicilio" | `/buscar?q=` |
| 4 | **Perfil del negocio**: fotos, categoría, horario (abierto/cerrado), zona, contacto, pagos, entrega, puntos de entrega, **muestrario** (ver abajo), "Ver catálogo completo" (una sola vez, en Contacto y detalles) si hay `catalogUrl`, "Cómo llegar" a Google Maps y botón fijo "Pedir por WhatsApp" | `/negocio/:slug` |
| 5 | **Registro / login de quien vende** con Cognito (`Authenticator` de Amplify en español, con recuperación de contraseña) | `/vender` |
| 6 | **Onboarding en 4 pasos**: datos y horario del negocio → zona → muestrario → puntos de entrega | `/vender/nuevo` |
| 7 | **Editar mi negocio**: datos, puntos de entrega y muestrario (el muestrario también se edita desde el perfil). `/vender/panel` lleva al perfil propio | `/vender/editar` |
| 8 | **Privacidad por diseño**: el público solo recibe coordenadas aproximadas | (transversal) |
| 9 | **Datos semilla**: ~30 negocios en 2 colonias de CDMX | `scripts/seed.ts` |
| 10 | Página de aviso de privacidad | `/privacidad` |
| 11 | **Nuestra Historia**: origen del proyecto y equipo, enlazada desde la barra de navegación y desde el pie | `/nuestra-historia` |

### Muestrario, no catálogo

Cerquita sirve para que **encuentren** el negocio; la venta sigue en el WhatsApp de quien vende. Por eso cada negocio muestra solo una muestra de lo que vende, no su catálogo completo:

- **Máximo 6 productos** por negocio. En la UI se llama "Muestrario" o "Lo que vendo"; en el código el modelo sigue llamándose `Product`.
- **Precio opcional.** Si existe, se muestra como "Desde $20"; si no, no se muestra precio.
- **Catálogo completo fuera de la app:** campo opcional `catalogUrl` en `Business` (Drive, Instagram, catálogo de WhatsApp Business o página propia). En el perfil aparece una sola vez, como "Ver catálogo completo" en Contacto y detalles.
- **Fotos ligeras:** antes de subirlas, el navegador las redimensiona a máximo 1200 px de lado y las comprime (JPEG o WebP).
- El límite de 6 se valida en la UI (no se puede agregar un séptimo) y en el seed. Las reglas viven en `src/lib/showcase.ts` (`MAX_SHOWCASE_PRODUCTS`, `canAddShowcaseProduct`, `formatFromPrice`).

### Extra de v1 (solo cuando 1 a 10 funcionen en la URL pública)

- **Búsqueda con IA (Bedrock)**: primero se ejecuta la búsqueda normal. Solo si termina correctamente sin coincidencias, la Lambda `aiSearch` interpreta el texto libre en categorías, palabras y filtros y se buscan negocios reales. No hay casilla ni toggle: la activación es automática. Que un filtro de horario, envío o verificación deje vacía la lista no dispara la IA. Si el modelo falla o no está disponible, se conserva la búsqueda normal.
- **"Generar con IA" en el muestrario (Rekognition + Bedrock)**: en el registro, `describeProduct` etiqueta la foto con Rekognition y Nova 2 Lite sugiere nombre y descripción; si no reconoce el producto, pide una pista. Solo para usuarios con sesión y sin acceso a tablas ni S3. Se enciende con `CERQUITA_PRODUCT_SUGGESTIONS=true` al desplegar; si está apagado, la app oculta el botón.

### Fuera de v1 (no construir; se mencionan en el video como siguientes pasos)

- Verificación de domicilio con Textract, comprobantes en S3, regla de ciclo de vida y página de admin.
- Moderación de fotos con Rekognition y límite de uso de la IA por cuenta.
- Reseñas y calificaciones.
- Grupo `ADMINS` y flujo de aprobación. En v1 el estado `VERIFIED` solo se asigna en los datos semilla (o a mano en DynamoDB) para mostrar la diferencia zona vs pin.
- Búsqueda por geohash con GSI. En v1 se hace Scan + Haversine (menos de 1,000 registros); el geohash se documenta como la versión escalable.
- Pagos, chat interno, multi-país.

---

## 3. Stack

- **Frontend:** React + Vite + TypeScript, React Router, CSS plano con variables (`src/theme/tokens.css`), MapLibre GL JS. Sin Tailwind ni librerías de componentes; Amplify UI solo para el `Authenticator`.
- **Backend:** AWS Amplify Gen 2 (todo como código en `amplify/`). **No usar comandos de Gen 1** (`amplify init`, `amplify add`, `amplify push`) ni mezclar ambas.
- **Región:** `us-east-2`.

### Servicios AWS en v1

| Servicio | Uso |
|---|---|
| Amplify Hosting | Hosting + CI/CD desde `main` (incluye CloudFront) |
| Cognito | Cuentas de quienes venden (email + contraseña) |
| AppSync + DynamoDB | API GraphQL y modelos (`amplify/data/resource.ts`) |
| S3 | Fotos de negocios y del muestrario, ya comprimidas (lectura pública) |
| Lambda | `searchNearby`, `aiSearch` y `describeProduct` |
| Amazon Location Service | Tiles del mapa, geocodificar la dirección y obtener la colonia |
| Bedrock *(extra)* | Amazon Nova 2 Lite: búsqueda en lenguaje natural y descripción de productos; salida corta en JSON |
| Rekognition *(extra)* | `DetectLabels` sobre la foto del producto, como contexto para Bedrock |
| CloudWatch | Logs de las Lambdas |

---

## 4. Modelo de datos

```
Business
  name, slug, category, tags[], description
  whatsapp, phone, instagram, website
  catalogUrl             # opcional: catálogo completo fuera de la app
  hours            # JSON: { lun: [["09:00","18:00"]], ..., dom: [] }
  paymentMethods[] # "efectivo" | "transferencia" | "tarjeta"
  delivery[]       # "recoger" | "domicilio" | "punto_medio"
  photoKeys[]
  publicLat, publicLng   # SIEMPRE aproximadas
  zoneLabel              # "Col. Narvarte"
  verificationStatus     # NONE | VERIFIED   (v1 solo usa estos dos)
  showExactLocation      # boolean
  owner                  # lo llena Amplify
  -> lectura: pública (API key / invitado); escritura: solo el dueño

Product                  # muestrario: máximo 6 por negocio
  businessId, name, photoKey, available
  price                  # opcional; se muestra como "Desde $X"
  -> lectura: pública; escritura: solo el dueño

PrivateLocation
  businessId, lat, lng, addressText
  -> lectura y escritura: SOLO el dueño
```

---

## 5. Reglas de privacidad (no negociables)

1. Las coordenadas exactas **solo** se guardan en `PrivateLocation`. Nunca en `Business`, nunca en logs, nunca en respuestas públicas.
2. `publicLat/publicLng` se calculan redondeando al **centro de la celda de geohash de precisión 6** (≈ 1.2 × 0.6 km). La función vive en `src/lib/geo.ts` y la usa el onboarding antes de guardar.
3. Los negocios no verificados se ven como **pin de área** en su punto público (centro de su celda) y, al seleccionarlos, con un **círculo** de ~500 m; nunca en su dirección real. El **pin exacto** (con palomita) solo aparece si `verificationStatus === "VERIFIED"` **y** `showExactLocation === true`; en ese caso usa `publicLat/publicLng` del negocio, que el seed pone exactas solo para esos casos. Los pines que comparten punto se separan unos píxeles en pantalla, sin cambiar coordenadas.
4. No pedimos INE, CURP ni fecha de nacimiento. El teléfono solo se muestra si la persona dueña del negocio lo llenó.
5. Registro con casilla de consentimiento que enlaza a `/privacidad`.
6. Antes de dar por terminada una tarea que toque datos, comprobar que una consulta como invitado **no** puede leer `PrivateLocation` (`npm run probar-privacidad`).

---

## 6. Estructura del repo

```
amplify/
  backend.ts
  auth/resource.ts
  data/resource.ts
  storage/resource.ts            # solo business-photos/ en v1
  functions/search-nearby/       # resource.ts + handler.ts
  functions/ai-search/           # extra: búsqueda con IA
  functions/describe-product/    # extra: "Generar con IA" en el muestrario
  location/resource.ts           # API key de Amazon Location
src/
  main.tsx  App.tsx  router.tsx
  config/brand.ts                # APP_NAME y APP_TAGLINE (único lugar)
  theme/tokens.css  theme/global.css
  data/demo.ts                   # datos fijos del frontend mientras no use la API
  assets/                        # imágenes del demo (se registran en lib/assets.ts)
  lib/        amplify-client.ts  assets.ts  geo.ts  hours.ts  contact.ts  showcase.ts
              location.ts  registration.ts  business-edit.ts  ai-search.ts  product-suggestion.ts …
  hooks/      useGeolocation.ts  useNearbyBusinesses.ts
  components/ BusinessCard.tsx  business-morph-card.tsx  Icon.tsx
              layout/NavBar.tsx  layout/Footer.tsx
  pages/      Landing  MapPage  SearchPage  ProfilePage  StoryPage  Privacy
              SellerAuth  SellerOnboarding  BusinessEditPage
scripts/    seed.ts  seed-data.ts  probar-privacidad.ts
docs/        design.md  bedrock.md  desplegar-desde-cero.md
public/      cerquita-inicio/ (íconos)  icons.svg  favicon.svg
```

No crear carpetas o archivos para funcionalidades fuera de v1.

Rutas activas (`src/router.tsx`): `/`, `/mapa`, `/buscar`, `/nuestra-historia`, `/negocio/:slug`, `/privacidad` y `/vender` con `/vender/nuevo`, `/vender/panel` y `/vender/editar` (todas pasan por `SellerAuth`, que decide si mostrar registro, perfil o edición).

---

## 7. Comandos

```bash
npm install
npx ampx sandbox --identifier <tu-nombre>   # backend personal; cada quien el suyo (ver abajo)
npm run dev               # frontend local
npm run build             # debe pasar antes de abrir PR
npm run lint
npm test                  # tests con Vitest
npm run seed              # carga los datos demo en el sandbox activo
npm run probar-privacidad # comprueba sin sesión las reglas de privacidad (sección 5)
npx ampx sandbox delete --identifier <tu-nombre>   # solo al final del hackathon: borra tu backend y sus datos
```

### Sandbox con tu nombre

Sin `--identifier`, Amplify nombra el sandbox con el usuario de Windows o Mac de tu compu (en AWS salen como "Usuario" y no se sabe de quién son). Con `--identifier luis` el sandbox se llama `amplify-nenihackaton-luis-sandbox-…` y sus tablas se reconocen en CloudFormation.

- Usa **siempre el mismo nombre**, en minúsculas y sin acentos (`andre`, `luis`, `michelle`, `shantal`). Si un día lo prendes sin `--identifier`, Amplify crea otro sandbox aparte, vacío.
- **Para cambiar un sandbox viejo a tu nombre** (no se puede renombrar; se crea uno nuevo):
  1. Desde la misma compu donde lo creaste: `npx ampx sandbox delete` (borra el viejo y sus datos).
  2. `npx ampx sandbox --identifier <tu-nombre>` y espera a que termine de desplegar.
  3. `npm run seed` para volver a tener los negocios de demo.
- El sandbox nuevo empieza vacío: las cuentas de prueba que hayas creado se pierden.

---

## 8. Convenciones

- **Idioma:** toda la UI en español de México, tuteando ("Busca", "Registra tu negocio"). Nombres de código (variables, funciones, componentes) en inglés; comentarios en español, solo cuando expliquen un porqué.
- **Diseño responsive:** la app web se abre tanto en el navegador del celular como en el de la computadora. Como los bocetos son de celular, se diseña primero a 390 px de ancho y en pantallas grandes se ve centrada, sin un layout aparte.
- **Diseño:** seguir los bocetos de `bocetos-stitch/v2-paleta-equipo/` (o `docs/bocetos/`). Colores solo desde las variables de `tokens.css`, nunca hex sueltos en componentes:

  ```css
  --color-menu: #09184D;  --color-primary: #7B5BF2;  --color-title: #2F2E2E;
  --color-info: #808085;  --color-bg: #EDF2FA;       --color-whatsapp: #25D366;
  --color-open: #1E9E5A;  --radius-card: 20px;
  ```

- **Datos:** acceder a la API siempre con el cliente tipado de `src/lib/amplify-client.ts` (`generateClient<Schema>()`).
- **Imágenes:** las del demo viven en `src/assets/` y se registran en `src/lib/assets.ts` (se usan con `asset('archivo.png')`); `public/` queda solo para lo que Vite sirve tal cual (íconos de `cerquita-inicio/`, `icons.svg`, favicon).
- **Contacto:** los links de WhatsApp (`https://wa.me/52...`) y teléfono (`tel:`) se arman solo en `src/lib/contact.ts`.
- **Horarios:** "¿abierto ahora?" y "cierra a las 8 pm" se calculan solo en `src/lib/hours.ts`, en zona horaria `America/Mexico_City`.
- **Estados:** toda vista que carga datos muestra cargando, vacío y error.
- **Accesibilidad:** botones con texto o `aria-label`, contraste suficiente, imágenes con `alt`.
- **Sin dependencias nuevas** sin una razón clara; preferir lo que ya trae Amplify o el navegador.

---

## 9. Git y seguridad

- `main` siempre desplegable: es la demo oficial. Producción se despliega en dos partes:
  - **Página:** la app Gen 3 `cerquita-hackaton` (https://cerquita-hackaton.amplify.app) publica cada cambio de `main`. Solo corre `npm install` y `npm run build` (no lee `amplify.yml`) y toma la configuración del backend de la variable `AMPLIFY_OUTPUTS_GZIP_BASE64` (comprimida: la consola limita cada variable a 4096 bytes).
  - **Backend:** la app Gen 2 `cerquita-backend-produccion` (rama `produccion`). El workflow `backend-produccion.yml` la despliega solo cuando se une a `main` un cambio en `amplify/`, `src/lib/geo.ts` o las dependencias; también se puede correr a mano desde la pestaña Actions ("Run workflow"). Usa el rol `CerquitaGitHubDeploy`, que solo acepta la rama `main` de este repo.
  - **Esa variable es una copia; no se actualiza sola.** Si un PR agrega un servicio (como Location) o cambia el modelo de datos (`amplify/data/resource.ts`), cuando termine el workflow "Backend de producción":
    1. `npx ampx generate outputs --app-id d1pjbr6nhtlkob --branch produccion --out-dir .amplify/produccion`
    2. `node prepare-amplify-config.cjs --comprimir .amplify/produccion/amplify_outputs.json | Set-Clipboard` (en PowerShell)
    3. Pegar en `AMPLIFY_OUTPUTS_GZIP_BASE64` en la consola y, en Deployments, "Create deployment".
  - Los cambios que solo tocan la lógica de una Lambda no cambian la configuración.
- Una rama por tarea (`feat/mapa`, `feat/perfil`, `feat/onboarding`…), PR pequeño, otra persona lo revisa.
- **El repo es público.** Nunca subir llaves, `.env`, `amplify_outputs.json` ni `.amplify/`. Revisar el diff antes de cada push.
- No modificar el modelo de datos sin avisar al equipo: rompe los sandboxes de los demás.
- **ROADMAP al día:** si tu PR termina o avanza una tarea del `ROADMAP.md`, en ese mismo PR marca su casilla en la sección 7 (`[x]` hecho, `[~]` parcial) con una nota corta de qué se hizo y en qué PR. Si cambió algo grande, actualiza también el bloque "Estado al…". No hace falta un PR aparte para esto.

### Tests y revisión de PRs

- Cada PR a `main` corre automáticamente en GitHub: `npm run lint`, `npm test` y `npm run build`. **No se une un PR en rojo.**
- **Llevan test** (archivo `.test.ts` junto al archivo, con 2 o 3 casos) las funciones que calculan o deciden algo: todo lo de `src/lib/` (`geo.ts`, `hours.ts`, `contact.ts`…) y la lógica de las Lambdas (por ejemplo, leer la respuesta de Bedrock y caer a la búsqueda normal si falla).
- **No llevan test** las pantallas ni los componentes visuales, ni los modelos de `amplify/`. Las pantallas se revisan con el link de vista previa que Amplify deja en cada PR; el backend, con el sandbox.
- Antes de abrir un PR: `npm run lint && npm test && npm run build` en local.

---

## 10. Definición de "v1 terminada"

En la URL pública de Amplify, abierta en el navegador del celular y en el de la computadora:

1. Busco "tamales" en la landing y llego al mapa con zonas y la lista ordenada por distancia.
2. Abro un perfil y el botón "Pedir por WhatsApp" abre el chat con un mensaje prellenado.
3. Registro un negocio nuevo, completo los 4 pasos y mi negocio aparece en el mapa **como zona aproximada**, no como punto exacto.
4. Cambio una foto o un precio del muestrario desde el panel y el cambio se ve en el perfil público.
5. Una consulta sin sesión no devuelve ningún dato de `PrivateLocation`.
