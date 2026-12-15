# Cerquita · Roadmap y estructura del proyecto

> Plataforma inspirada en las "nenis" y abierta a cualquier persona que emprenda, para que negocios informales aparezcan en un mapa, sean encontrados por lo que venden y reciban contacto directo por WhatsApp o teléfono, cuidando su privacidad.

**Hackathon AWS desde Cero · Código Facilito** · Categoría: impacto social · Equipo de 4

| Hito | CDMX (UTC-6) | Bogotá (UTC-5) | Santo Domingo (UTC-4) |
|---|---|---|---|
| Inicio oficial | Vie 11 dic, 17:00 | 18:00 | 19:00 |
| **Code freeze** (sin features nuevas) | Lun 14 dic, 16:00 | 17:00 | 18:00 |
| **Entrega interna** (todo subido) | Lun 14 dic, 21:00 | 22:00 | 23:00 |
| Cierre oficial de entregas | Lun 14 dic, 23:59 | Mar 15, 00:59 | Mar 15, 01:59 |

> Nos dejamos ~3 horas de colchón antes del cierre. No las usemos para programar.

### Estado al lunes 14 dic (CDMX)

Leyenda: ~~tachado~~ y `[x]` = hecho · `[~]` = parcial o en curso · `[ ]` = pendiente.

- **Hecho:** cuenta AWS con presupuesto, repo público, Amplify Hosting con deploys de `main`, CI (lint, tests y build), 4 sandboxes, Cognito por email, las 5 vistas en UI (landing, mapa, búsqueda, perfil y onboarding de 4 pasos), login de quien vende (PR #9), esquema limpio con `catalogUrl` y muestrario de máximo 6 más storage de fotos en S3 (PR #10), y la Lambda `searchNearby` con el cliente listo para el front (PR #11).
- **Producción:** la página pública ya usa su propio backend (app Gen 2 `cerquita-backend-produccion`, PR #15 y #16): login, datos (31 negocios del seed, pasa `npm run probar-privacidad`), búsqueda y fotos. La configuración va comprimida en `AMPLIFY_OUTPUTS_GZIP_BASE64` porque la consola limita las variables a 4096 bytes.
- **Mapa real (`feat/mapa`):** Amazon Location en producción (PR #17) y `/mapa` ya usa la API: MapLibre con dos tipos de pin (exacto para verificados; de área para los demás, que al tocarlo muestra su círculo de ~500 m), lista por distancia sincronizada con el mapa, filtros y estados de carga, vacío y error.
- **Búsqueda en integración (`feat/busqueda-real`, PR pendiente):** `/buscar` consulta `searchNearby` por texto y categoría, muestra fotos de S3 y contacto real por WhatsApp; agrega filtros de abierto ahora, envío y verificados, orden por distancia y estados de carga, vacío y error. Pendiente validar en local y en la URL de preview. Perfil y panel se trabajan por separado; Bedrock sigue fuera de esta tarea.
- **Pulido visual (`LandingPagePulidoFront`, en curso):** landing pulida contra la inspo, `NavBar` compartida en todas las páginas, pie compartido (Inicio, Buscar y Nuestra Historia) y colores homologados en Mapa y Buscar. Al integrar se conservó la versión nueva de main para mapa y búsqueda, así que falta reaplicar lo visual sobre ellas.

- **IA en integración (`feat/busqueda-ia`, PR pendiente):** Lambda `aiSearch` con Amazon Nova 2 Lite mediante el perfil US desde Ohio; interpreta categorías existentes, palabras y filtros. `/buscar` intenta primero la búsqueda normal y solo interpreta con IA si termina sin coincidencias; no hay casilla. Los filtros de presentación no disparan IA. Si no está disponible, conserva la búsqueda normal. Entrada y salida acotadas; sin acceso a tablas ni direcciones privadas. Prueba de consola del modelo aprobada; pendientes instalación, checks locales, sandbox y despliegue compartido.

---

## 1. Qué nos califican y cómo lo atacamos

| Criterio | Peso | Cómo lo ganamos con Cerquita |
|---|---|---|
| **Uso de servicios AWS** | **35%** | Arquitectura serverless completa: Amplify (hosting + CI/CD), Cognito, AppSync, DynamoDB, S3, Lambda, Amazon Location Service, Bedrock y Rekognition, todo dentro de la capa gratuita. Diagrama de arquitectura en el README y en el video. |
| Impacto tecnológico | 25% | Problema real: millones de negocios informales sin presencia digital ni forma segura de ser encontrados. Onboarding en minutos, sin conocimientos técnicos. |
| Innovación | 25% | **Privacidad por diseño** (zona aproximada por defecto, pin exacto solo con verificación), **búsqueda en lenguaje natural con IA** ("algo dulce para un cumpleaños cerca") y **verificación automática del comprobante** leyéndolo con Bedrock. Escalable: geohash + DynamoDB + serverless (costo casi cero en reposo). |
| Software funcional y entregables | 15% | Demo en línea en Amplify, repo público con README, video ≤ 5 min (**el video es excluyente**: sin video no hay evaluación). |

**Entregables obligatorios** (reglamento, sección 7):
1. Repositorio **público** en GitHub + README.
2. Enlace a la demo en línea (página web funcional).
3. Video de máximo **5:00** (si se pasa, quedamos fuera) que muestre objetivos, componentes, demo funcional y **cómo usamos AWS**. Un solo video por equipo.
4. Registrar en la entrega a todos los integrantes que contribuyeron.
5. Todo el código debe hacerse entre el 11 y el 14 de diciembre: no reciclar proyectos previos. Los bocetos de Stitch sí sirven como diseño.

---

## 2. Alcance: qué entra y qué no

### MVP (tiene que funcionar en la demo)
- **Landing** con propuesta de valor, buscador y dos CTAs: "Buscar cerca de mí" y "Registrar mi negocio".
- **Mapa** (estilo Google Maps) con Amazon Location Service: buscar por producto o categoría ("comida", "tamales", "uñas"), ver negocios cercanos como zonas aproximadas (círculos) o pines verificados, y una lista inferior ordenada por distancia.
- **Búsqueda / lista** de resultados con filtros: categoría, abierto ahora, verificados y envío a domicilio.
- **Perfil del negocio**: fotos, categoría, estado de horario (abierto/cerrado), zona o ubicación, contacto (WhatsApp, llamar, Instagram, sitio web), métodos de pago, entrega y productos con precio. Botón fijo "Pedir por WhatsApp".
- **Registro e inicio de sesión del vendedor** (Cognito) y **onboarding** en 3 pasos: datos del negocio, ubicación y fotos/productos.
- **Panel del vendedor**: editar su negocio y productos.
- **Privacidad**: el público solo recibe coordenadas aproximadas. Las exactas viven en otra tabla que solo lee su dueño.
- **Datos semilla**: ~30 negocios realistas en 1 o 2 colonias para que la demo se vea viva.
- **Nuestra Historia** (`/nuestra-historia`): cuenta el origen del proyecto, su inspiración en las nenis y cómo cuida la ubicación de los negocios. También aparece en la portada.

### Diferenciadores (en orden de prioridad, si da el tiempo)
1. **Búsqueda con IA (Bedrock)**: texto libre a filtros estructurados.
2. **Verificación de domicilio**: el vendedor sube su comprobante a S3, un modelo multimodal de Bedrock lee la imagen y extrae la dirección (Textract no está en el plan gratuito), se compara con la que registró y un admin aprueba. Con eso se habilita el pin exacto.
3. **Asistente de descripción (Rekognition + Bedrock)**: el vendedor sube la foto de su producto, Rekognition detecta etiquetas ("pastel", "fresa", "crema") y Bedrock las usa con 2 o 3 frases del vendedor para escribir una descripción atractiva. Es el mismo patrón que vimos en la Clase 7 del bootcamp. Suma mucho al impacto social (baja alfabetización digital). Rekognition también puede filtrar fotos inapropiadas con detección de contenido.
4. Reseñas y calificaciones.

### Fuera de alcance (decirlo en el video como "siguientes pasos")
Pagos dentro de la app, chat interno, app móvil nativa, multi-país y moderación avanzada.

---

## 3. Arquitectura

```mermaid
flowchart LR
  U[Usuario / Comprador] -->|HTTPS| AH[AWS Amplify Hosting<br/>React + Vite · CI/CD desde GitHub]
  V[Vendedor/a] --> AH
  AH --> COG[Amazon Cognito<br/>registro y login]
  AH --> AS[AWS AppSync<br/>API GraphQL]
  AH --> LOC[Amazon Location Service<br/>mapa, geocodificación]
  AH --> S3[(Amazon S3<br/>fotos públicas<br/>comprobantes privados)]
  AS --> DDB[(Amazon DynamoDB<br/>Business, Product,<br/>PrivateLocation, Verification)]
  AS --> L1[Lambda searchNearby<br/>geohash + distancia]
  AS --> L2[Lambda saveLocation<br/>calcula zona aproximada]
  AS --> BR[Amazon Bedrock<br/>búsqueda en lenguaje natural]
  S3 -->|evento de subida| L3[Lambda verifyAddress]
  L3 --> BR
  S3 --> L4[Lambda describeProduct]
  L4 --> RK[Amazon Rekognition<br/>etiquetas y moderación de fotos]
  L4 --> BR
  L3 --> DDB
  L1 --> DDB
  L2 --> DDB
  L2 --> LOC
```

### Servicios AWS y para qué sirve cada uno

| Servicio | Uso en Cerquita | Responsable |
|---|---|---|
| **AWS Amplify Gen 2** | Infraestructura como código en TypeScript (carpeta `amplify/`), hosting, CI/CD por rama y sandboxes por desarrollador | P1 |
| **Amazon Cognito** | Cuentas de vendedores (email + contraseña) y grupo `ADMINS` para verificar | P1 |
| **AWS AppSync** | API GraphQL generada por `amplify/data`, con reglas de autorización por campo y modelo | P1 |
| **Amazon DynamoDB** | Negocios, productos, ubicaciones privadas y solicitudes de verificación | P1 |
| **Amazon S3** | Fotos de negocios y productos (lectura pública) y comprobantes (privados, se borran solos a los 7 días) | P4 |
| **AWS Lambda** | `searchNearby`, `saveLocation` (zona aproximada), `verifyAddress` | P1 / P2 / P4 |
| **Amazon Location Service** | Tiles del mapa, geocodificar la dirección del vendedor y obtener el nombre de la colonia (geocodificación inversa) | P2 |
| **Amazon Bedrock** | Búsqueda en lenguaje natural y asistente de descripción. Usar un modelo ligero y barato (por ejemplo Claude Haiku o Amazon Nova Lite, el que esté habilitado en la cuenta) | P4 |
| ~~Amazon Textract~~ | **No disponible en el plan gratuito.** La lectura del comprobante la hace Bedrock (modelo que entiende imágenes) | P4 |
| **Amazon Rekognition** | Etiquetar fotos de productos (contexto para Bedrock) y bloquear fotos inapropiadas | P4 |
| CloudWatch | Logs de las Lambdas (para depurar y para mostrar en el video, como en la Clase 3) | Todos |
| CloudFront | Lo incluye Amplify Hosting: CDN para servir el frontend rápido (Clase 6) | P1 |
| AWS Budgets / AWS Settings | Presupuesto, alertas y control de créditos del proyecto (Clase 2) | P1 |

**Región:** `us-east-2` (Ohio). Es la región que AWS asigna a los proyectos del plan gratuito creados desde Colombia o México, y tiene todos los servicios que usamos. Todo el equipo usa la misma región.

**Solo capa gratuita:** usamos el plan gratuito de AWS (créditos de bienvenida, sin cobros). Todos los servicios de arriba están incluidos en ese plan. Textract es solo del plan pagado, por eso no se usa.

### Diseño de privacidad (es nuestro mejor argumento de innovación)

1. **Zona aproximada por defecto.** Cuando el vendedor guarda su ubicación, la Lambda `saveLocation`:
   - guarda las coordenadas exactas en `PrivateLocation` (solo las lee el dueño y el grupo `ADMINS`);
   - calcula una **coordenada pública** ajustada al centro de su celda de geohash de precisión 6 (≈ 1.2 km × 0.6 km), así que la ubicación real nunca viaja al navegador del comprador;
   - obtiene la **colonia** por geocodificación inversa ("Zona aproximada: Col. Narvarte");
   - en el mapa se dibuja un círculo de ~500 m, como en el boceto.
2. **Pin exacto solo si** el negocio está `VERIFIED` **y** el vendedor activa "mostrar ubicación exacta" (útil para un puesto o local fijo).
3. **Comprobantes**: se guardan en `verification/{identityId}/` en S3, solo los puede escribir su dueño y leer los admins. Regla de ciclo de vida que los **borra a los 7 días** y cifrado SSE-S3. Guardamos el resultado ("dirección coincide, 92%"), no el documento. El admin ve el comprobante solo con una **URL prefirmada** que expira en minutos (Clases 3 y 5), nunca con un enlace público.
4. **Minimización de datos**: no pedimos INE, CURP ni fecha de nacimiento. El teléfono solo se muestra como botón de WhatsApp o llamada si el vendedor lo autoriza.
5. **Aviso de privacidad** sencillo y casilla de consentimiento en el registro (referencia: Ley Federal de Protección de Datos Personales en México).

### Búsqueda por cercanía (escalable)
- Cada `Business` guarda `geohash5` (celda de ≈ 4.9 km) en un índice secundario (GSI) de DynamoDB.
- `searchNearby(lat, lng, radioKm, texto, categoría, filtros)` consulta la celda del usuario y sus 8 vecinas, calcula la distancia real (Haversine), filtra, ordena y regresa máximo 50 resultados.
- Con Bedrock: `aiSearch("algo dulce para un cumpleaños")` devuelve `{ categorias: ["postres","repostería"], palabras: ["pastel"], filtros: { abiertoAhora: true } }` y eso alimenta `searchNearby`.
- Plan B si algo se complica: un Scan filtrado en la Lambda. Con menos de 1,000 registros funciona igual para la demo; documentar el geohash como la versión escalable.

### Modelo de datos (`amplify/data/resource.ts`)

| Modelo | Campos clave | Quién puede leer |
|---|---|---|
| `Business` | `name, slug, category, tags[], description, whatsapp, phone, instagram, website, hours (JSON por día), paymentMethods[], delivery[], photoKeys[], publicLat, publicLng, geohash5, zoneLabel, verificationStatus (NONE/PENDING/VERIFIED/REJECTED), showExactLocation, ownerId` | Público (API key / invitado); solo el dueño edita |
| `Product` | `businessId, name, price, photoKey, available` | Público; el dueño edita |
| `PrivateLocation` | `businessId, lat, lng, addressText` | Solo el dueño y `ADMINS` |
| `VerificationRequest` | `businessId, documentKey, extractedAddress, matchScore, status, reviewedAt` | Solo el dueño y `ADMINS` |
| `Review` *(opcional)* | `businessId, rating, comment` | Público |

---

## 4. Stack y decisiones técnicas

- **Frontend:** React + Vite + TypeScript, React Router, CSS con variables (tokens de la paleta), MapLibre GL JS con el estilo de mapa de Amazon Location Service. Componentes de UI de Amplify solo para el `Authenticator`.
- **Backend:** Amplify Gen 2 (`npx ampx sandbox` para cada desarrollador; deploy automático por rama en Amplify Hosting).
  - **Ojo:** en la Clase 8 se usaron comandos de Amplify Gen 1 (`amplify init`, `amplify add auth`, `amplify add api`, `amplify push`). Gen 2 es la versión actual que AWS recomienda: los mismos conceptos (auth, API con datos por usuario, deploy) pero definidos en archivos TypeScript dentro de `amplify/` en lugar de comandos interactivos. Si el equipo se atora con Gen 2 el sábado en la mañana, el plan B es Gen 1 como en la clase; decidirlo antes del mediodía del sábado y no mezclar ambas.
- **Bedrock con control de costos** (Clase 7): modelo ligero, `maxTokens` bajo (≈ 300) y respuestas en JSON cortas. El costo es por tokens y los de salida son los más caros.
- **Mobile first**: los bocetos son de celular. Diseñamos a 390 px y que se vea decente en escritorio.
- **Paleta del equipo** (`src/theme/tokens.css`):

```css
:root {
  --color-menu: #09184D;     /* barra de navegación inferior */
  --color-primary: #7B5BF2;  /* botones, chips activos, pines */
  --color-title: #2F2E2E;    /* títulos */
  --color-info: #808085;     /* texto secundario */
  --color-bg: #EDF2FA;       /* fondo */
  --color-whatsapp: #25D366; /* botón de WhatsApp */
  --color-open: #1E9E5A;     /* "Abierto" */
  --radius-card: 20px;
}
```

Bocetos de referencia: `bocetos-stitch/v2-paleta-equipo/` (1-landing, 2-mapa, 3-busqueda, 4-perfil-negocio, 5-registro-vendedor).

---

## 5. Estructura del repositorio

```
cerquita/
├── amplify/                        # Backend como código (Amplify Gen 2)
│   ├── backend.ts                  # Junta todos los recursos y agrega Location y la regla del bucket
│   ├── auth/resource.ts            # Cognito: email + grupo ADMINS
│   ├── data/resource.ts            # Modelos, reglas de autorización y queries personalizadas
│   ├── storage/resource.ts         # S3: business-photos/ (público) y verification/ (privado)
│   └── functions/
│       ├── search-nearby/          # resource.ts + handler.ts
│       ├── save-location/          # exacta → privada; aproximada → pública
│       ├── verify-address/         # disparada por S3, Bedrock lee el comprobante
│       ├── describe-product/       # Rekognition (etiquetas) + Bedrock (descripción)
│       └── ai-search/              # Bedrock: texto libre → filtros
├── src/
│   ├── main.tsx · App.tsx · router.tsx
│   ├── config/brand.ts            # APP_NAME y APP_TAGLINE
│   ├── theme/tokens.css · global.css
│   ├── data/demo.ts               # datos fijos que usa el frontend mientras no hay API
│   ├── assets/                   # imágenes del demo (se registran en lib/assets.ts)
│   ├── lib/
│   │   ├── amplify-client.ts     # generateClient<Schema>() y searchNearby
│   │   ├── assets.ts             # nombre de archivo → URL del asset
│   │   ├── geo.ts                # geohash, Haversine, vecinos
│   │   ├── hours.ts              # ¿abierto ahora?, "cierra a las 8 pm"
│   │   ├── contact.ts            # links wa.me y tel:
│   │   └── showcase.ts           # muestrario: máximo 6 y "Desde $X"
│   ├── hooks/
│   │   ├── useGeolocation.ts
│   │   └── useNearbyBusinesses.ts
│   ├── components/
│   │   ├── BusinessCard.tsx · business-card.css
│   │   ├── business-morph-card.tsx · business-morph-card.css  # destacados de la landing
│   │   ├── Icon.tsx
│   │   ├── layout/NavBar.tsx · nav-bar.css # nav compartida (todas las páginas)
│   │   └── layout/Footer.tsx · footer.css # pie compartido (Inicio, Buscar, Nuestra Historia)
│   └── pages/
│       ├── Landing.tsx · landing.css      # /
│       ├── MapPage.tsx · map.css          # /mapa?q=
│       ├── SearchPage.tsx · search.css    # /buscar?q=
│       ├── ProfilePage.tsx · profile.css  # /negocio/:slug
│       ├── StoryPage.tsx · story-page.css # /nuestra-historia
│       ├── SellerAuth.tsx · seller-auth.css  # /vender
│       └── SellerOnboarding.tsx · seller.css
├── scripts/
│   └── seed.ts                     # Carga ~30 negocios demo con fotos
├── docs/
│   └── design.md
├── public/                         # lo que Vite sirve tal cual: cerquita-inicio/, icons.svg, favicon
├── .gitignore                      # Incluye amplify_outputs.json, .env, .amplify/
├── package.json
├── README.md
└── ROADMAP.md                      # Este archivo
```

### Reglas de trabajo con Git
- `main` siempre desplegable; Amplify Hosting publica `main` como la demo oficial (la página en la app Gen 3 y el backend con el workflow `backend-produccion.yml`; detalle en AGENTS.md §9).
- Una rama por tarea: `feat/mapa`, `feat/perfil`, `feat/onboarding`, `feat/ai-search`, etc.
- PR pequeño y otra persona lo revisa en menos de 15 minutos. Mergear seguido (cada 2 a 3 horas) para evitar conflictos grandes.
- Cada quien usa su propio `npx ampx sandbox` (con credenciales de la misma cuenta AWS) para no pisarse el backend.
- **Nunca subir llaves ni credenciales** al repo, que es público. Revisar antes de cada push.

---

## 6. Reparto del equipo

Pongan el nombre de cada quien en la columna "Persona". *(Equipo: Andrés, Luis, Shantal y Michelle. Andrés toma todo el backend desde el domingo 13. Luis lleva el login del vendedor (PR #9). P2 y P4 siguen sin dueño fijo.)*

| Rol | Persona | Responsable de | Entregables clave |
|---|---|---|---|
| **P1 · Backend e infraestructura** | Andrés | Cuenta AWS, Amplify, Cognito, modelos de datos y reglas de autorización, Lambda `searchNearby`, script de datos semilla | API funcionando y documentada para el resto; datos demo cargados |
| **P2 · Mapa y geolocalización** | | Amazon Location Service, MapLibre, `MapPage`, zonas y pines, `useGeolocation`, Lambda `saveLocation`, paso "ubicación" del onboarding | Mapa con zonas aproximadas y pines verificados, sincronizado con la lista |
| **P3 · Frontend y diseño** | Shantal y Michelle | Tokens y componentes base, `Landing`, `SearchPage`, `BusinessProfile`, `BottomNav`, responsive y accesibilidad | Las vistas públicas idénticas a los bocetos y conectadas a la API |
| **P4 · Vendedor, IA y entregables** | | `SellerAuth`, `Onboarding`, `Dashboard`, subida de fotos a S3, Bedrock (búsqueda y descripción), Rekognition (fotos), verificación con Bedrock, README y guion del video | Flujo completo de vendedor; IA funcionando; README y video |

Todas las personas: probar el flujo completo el lunes, grabar su parte del video y revisar PRs.

---

## 7. Plan paso a paso

### Fase 0 · Arranque (Viernes noche y sábado temprano, ~3 h)

- [~] **Todos:** leer este roadmap y asignar nombres a P1 a P4. *(Parcial: los roles se repartieron de hecho, ver sección 6, pero los nombres no están en la tabla.)*

- [x] ~~**P1:** crear (o elegir) la cuenta AWS del equipo.~~ *(Cuenta 467866783242.)* Como vimos en las Clases 1, 2 y 8: la cuenta nueva se crea solo con correo (o Google/GitHub), da 100 USD en créditos y se pueden ganar más créditos completando actividades como crear una app con Amplify.

- [x] ~~**P1:** renombrar el proyecto a **"Cerquita"** e **invitar a los otros 3**~~ desde settings.aws.com → Team (cada quien crea su AWS Builder ID; la invitación vence en 14 días).

- [x] ~~**P1:** crear un **presupuesto con alertas**~~ *(Budget "NeniMarket-presupuesto" de 5 USD/mes; gasto registrado previamente: 0.006 USD.)* en Budgets y revisar los créditos en AWS Settings.

- [x] ~~**Todos:** `aws login --region us-east-2`~~ (AWS CLI 2.32 o mayor) y comprobar con `aws sts get-caller-identity` que cada quien entra a la cuenta correcta.

- [ ] *(Sin evidencia todavía.)* **P1:** en el Playground de Bedrock (`us-east-2`), probar el modelo ligero que usaremos (los modelos ya vienen activados).

- [x] ~~**P1:** crear repo **público** `cerquita`~~ *(`AndresM412/cerquita-hackaton`, público.)* en GitHub con el template de Amplify Gen 2 + React + Vite + TS; subir `ROADMAP.md`.

- [x] ~~**P1:** conectar el repo a **Amplify Hosting**~~ *(App "cerquita-hackaton", deploys de `main` exitosos y previews por PR. Además hay CI en GitHub con lint, tests y build.)* y confirmar que la página "Hola Cerquita" ya está en línea. Ese es el link de la demo desde el día 1.

- [x] ~~**Todos:** clonar, `npm install`, configurar credenciales y levantar su `npx ampx sandbox`.~~ *(El arranque se comprobó con los sandboxes del equipo. Luis sustituyó su sandbox `Usuario` por `luis`; producción usa un backend compartido independiente.)*

- [x] ~~**P3:** crear `tokens.css`, `global.css`, el router con las rutas vacías y el `BottomNav`.~~ *(Se hizo `TopNav` en lugar de `BottomNav`; hoy `TopNav` ya no existe: todas las páginas usan `NavBar`.)*

**Arranque técnico cumplido.** **Hecho cuando:** los 4 corren la app local y la URL de Amplify muestra la app. Quedan las tareas de organización y Bedrock indicadas arriba.

### Fase 1 · Cimientos (Sábado 12 dic)

**Mañana**

- [~] **P1:** `auth/resource.ts` (email, grupo `ADMINS`) y `data/resource.ts` con `Business`, `Product`, `PrivateLocation`, `VerificationRequest` y sus reglas de autorización. *(Lo de v1 está hecho: PR #4 con login por email y los 3 modelos con reglas de dueño; PR #10 quitó `Todo`, agregó `catalogUrl`, índices por `slug` y `businessId`, y lectura pública con y sin sesión. Quedan para la verificación, fuera de v1: grupo `ADMINS`, `VerificationRequest`, estados `PENDING`/`REJECTED` y que el dueño no pueda editar `verificationStatus`. `geohash5` no hace falta en v1: se usa Scan + Haversine. En `feat/registro-completo`, Luis agregó campos para código postal, puntos de entrega, descripción y presentación de productos y fecha de aceptación de privacidad; desplegados y probados en sandbox `luis`, pendientes de integrar en producción.)*

- [~] **P1:** `storage/resource.ts` con `business-photos/` y `verification/{entity_id}/`. *(PR #10: `business-photos/{identityId}/` con lectura pública y escritura solo del dueño. `verification/` queda para la verificación. El bucket `nenimarket-fotos-hackathon-2026` creado a mano ya no se usa.)*

- [x] *(PR #17: API key de Location v2 por ambiente, con permisos solo para mapa y direcciones y uso solo desde la URL pública y localhost; `lib/location.ts` con `mapStyleUrl()`, `geocodeAddress()` y `reverseGeocode()`. `feat/mapa`: `components/map/CerquitaMap` con MapLibre: busca desde tu ubicación (punto azul); arrastras el mapa y "Buscar en esta zona" cambia el origen; "Mi ubicación" regresa. Sin permiso arranca en Narvarte, y lejos de los negocios ofrece "Ver la zona de la demo". Solo México: el mapa no sale del país y, si abres desde otro país, arranca en la CDMX. `feat/buscar-lugar`: barra en el mapa para buscar una colonia, calle o ciudad con autocompletado (`autocompleteAddress()` en `lib/location.ts`, componente `search/PlaceSearch`); al elegir, busca negocios desde ese lugar. `feat/radio-visible`: "Buscar en esta zona" también aparece al alejar o acercar, y busca en un radio que cubre lo que se ve (1 a 25 km).)* **P2:** recurso de mapa de Amazon Location Service en `backend.ts` (o API key de Location) y `CerquitaMap` con MapLibre centrado en la ubicación del usuario.

- [~] *(Parcial: `BusinessCard` y `lib/contact.ts` con links wa.me y tel: y sus tests. Lo demás está dentro de las páginas.)* **P3:** componentes `BusinessCard`, `ContactButtons` (wa.me y tel:), `HoursBadge`, `VerifiedBadge`, `FilterChips`, `SearchBar`.

- [x] ~~**P4:** `SellerAuth` con el `Authenticator` de Amplify, traducido al español y con la paleta.~~ *(PR #9 de Luis.)*

**Tarde**

- [x] *(`npm run seed` carga 31 negocios: los 7 de `src/data/demo.ts` y 24 de `scripts/seed-data.ts`, incluidos los 4 destacados de la landing; 6 categorías, 3 con pin y 50 productos (PR #13 y #14). Cargado en producción y comprobado con `npm run probar-privacidad`.)* **P1:** `scripts/seed.ts` con ~30 negocios (comida, postres, belleza, ropa, servicios) en 1 o 2 colonias y fotos en S3.

- [x] ~~**P1:** Lambda `searchNearby` (geohash + Haversine + filtros) expuesta como query en AppSync.~~ *(PR #11: Scan + Haversine, filtra por texto y categoría, ordena por distancia y regresa máximo 50; pública. Cliente listo en `src/lib/amplify-client.ts` y `useNearbyBusinesses`.)*

- [x] *(`feat/mapa`: cada negocio de `searchNearby` es un pin; los de área (no verificados) muestran su círculo de ~500 m solo al seleccionarlos, así no se enciman. Tocar un pin selecciona su tarjeta y pasar por una tarjeta marca su pin; los pines que comparten zona se separan unos píxeles en pantalla, sin cambiar coordenadas. Lógica en `lib/map-features.ts` con tests.)* **P2:** dibujar círculos de zona aproximada y pines verificados; hacer clic en un marcador abre la tarjeta.

- [x] ~~**P3:** `Landing` completa y `BusinessProfile` con datos semilla.~~ *(PR #6 y #8, con datos demo fijos en el frontend.)*

- [~] **P4:** `Onboarding` con datos del negocio, horario, pagos y entrega. *(UI inicial en PR #8. Luis implementó en `feat/registro-completo` el guardado real mediante AppSync en DynamoDB, incluidos contactos, catálogo, código postal y puntos de entrega con ventanas de 15 minutos. Probado en sandbox `luis`; pendiente PR y validación en producción.)*

  - `feat/flujo-acceso-perfil`: mantiene el registro del PR #20 y distingue entre una cuenta nueva y una con negocio. La portada enlaza al perfil público, que lee el muestrario real. Pendiente validar ambos recorridos en navegador.
  - La cuenta dueña puede agregar productos desde el encabezado del muestrario y editar o eliminar desde cada tarjeta, sin salir del perfil. Pendiente verificar en navegador con dos cuentas.
  - `feat/editar-borrar-negocio`: el perfil real (`/negocio/:slug`) sigue el diseño de Stitch "Perfil (PC)". Muestra galería, estado abierto o cerrado y horario de la semana (`hours.ts`), pagos, entrega, puntos de entrega (`deliveryPoints`, ahora en los campos públicos), Instagram, web, teléfono y zona aproximada sin dirección exacta. Si la cuenta es dueña, ve la barra para editar o eliminar el negocio. `probar-privacidad` pasa en el sandbox.

**Noche:** ~~primer merge a `main` y probar la URL pública~~ ✅. **Hecho cuando:** se ve el mapa con negocios semilla y se abre su perfil. *(Se cumple visualmente con datos fijos; falta que vengan de la API.)*

### Fase 2 · Funcionalidades (Domingo 13 dic)

**Mañana**

- [~] **P2:** guardar la ubicación privada y mostrar una zona aproximada del negocio. *(Luis conectó el registro con `geocodeAddress()` y AppSync en `feat/registro-completo`: coordenadas exactas y dirección en `PrivateLocation`; coordenadas aproximadas en `Business`. El MVP funciona sin Lambda `saveLocation`. Probado en sandbox `luis`; quedan la integración del mapa y la validación en producción.)*

- [~] *(`MapPage` y su lista ya usan `searchNearby` (`feat/mapa`). Luis conectó `SearchPage` en `feat/busqueda-real` con texto y categoría en la API, ubicación del navegador o Narvarte como respaldo, filtros de abierto ahora, envío y verificados, fotos de S3, contacto real y orden por distancia. Pendientes comprobaciones en local y preview y revisión del PR; no modifica el mapa ni el perfil.)* **P3:** `SearchPage` con lista, filtros y orden por distancia; conectar `MapPage` y la lista inferior (bottom sheet) a `searchNearby`.

- [~] **P4:** paso 3 del onboarding y `Dashboard` para editar. *(Luis implementó en `feat/registro-completo` fotos opcionales con validación y reducción de tamaño, subida a S3 y guardado de productos en DynamoDB. El registro exige entre 1 y 6 productos y al menos un punto de entrega. Guardado comprobado en sandbox `luis`; suite de 29 pruebas aprobada, lint sin advertencias y build exitoso. Pendientes PR, validación en producción y Dashboard.)*
  - `cambio-disenio-registro-negocio`: el paso 3 sigue la distribución de Figma con foto, vista previa en vivo y tarjetas de detalles, precio y presentación. Mantiene la gestión de hasta seis productos en el mismo paso.

- [x] *(Probado en sandbox con los datos semilla: sin sesión, `PrivateLocation` responde "Unauthorized" y `searchNearby`, el perfil y el muestrario no regresan `owner` ni coordenadas exactas. Repetido en sandbox `luis` después de guardar un registro real: 32 negocios encontrados, direcciones privadas bloqueadas y ninguna identidad de dueño expuesta en la búsqueda.)* **P1:** apoyar integración, revisar reglas de autorización y probar que `PrivateLocation` **no** sale en consultas públicas.

**Tarde**

- [~] **P4:** Lambda `ai-search` con Bedrock e interpretación automática cuando la búsqueda normal no tiene coincidencias. *(Luis preparó `feat/busqueda-ia` con Amazon Nova 2 Lite, perfil `us.amazon.nova-2-lite-v1:0`, validación de categorías, palabras y filtros y activación automática solo tras cero coincidencias normales. Sin casilla; conserva la búsqueda normal si la IA falla. Prueba del modelo en consola aprobada; pendientes checks locales, prueba en sandbox y despliegue compartido. PR pendiente.)*

- [~] **P4:** asistente «Generar con IA» en el muestrario del registro. La rama `implementacion-rekognition-bedrock-CreacionProducto` agrega una prueba optativa sin migraciones: Rekognition (hasta 10 etiquetas con 85 % o más) y Nova 2 Lite (foto JPEG y etiquetas; pide una pista si no identifica el producto). Pendiente validar en `shantal-prueba` las fotos de pastel y apuntes con el análisis visual; moderación y límite de uso por cuenta quedan fuera de esta prueba.
  - Prueba local en PowerShell: detén el watcher de `shantal-prueba` sin borrar el sandbox. Ejecuta `$env:CERQUITA_PRODUCT_SUGGESTIONS = 'true'` y luego `npx ampx sandbox --identifier shantal-prueba` en la misma terminal. Espera a que se regenere `amplify_outputs.json` y reinicia Vite. Para apagarla, detén el watcher, ejecuta `Remove-Item Env:CERQUITA_PRODUCT_SUGGESTIONS -ErrorAction SilentlyContinue` y vuelve a desplegar ese sandbox. No configures esta variable en producción antes de agregar el límite de uso por cuenta.

- [ ] **P1 + P4:** verificación: subir comprobante → evento S3 → Lambda `verify-address` → Bedrock lee la imagen ("¿cuál es la dirección de este comprobante?") → comparar con la dirección registrada → `PENDING`; página `admin/Verifications` para aprobar o rechazar (el documento se abre con URL prefirmada); regla de ciclo de vida de 7 días en el bucket.

- [x] *(`feat/mapa`: `showsExactPin()` en `lib/map-features.ts`; los 3 negocios con pin del seed salen como pin y los demás como zona.)* **P2:** al quedar `VERIFIED` y con `showExactLocation`, el mapa muestra el pin exacto.

- [~] *(En `/mapa` ya están los estados, el filtro "Abierto ahora" con `lib/hours.ts` (hora de CDMX, con tests) y "Verificados", "Envío a domicilio" y "< 1 km". En `feat/busqueda-real`, Luis agregó a `/buscar` los estados de carga, vacío y error con reintento y filtros de abierto ahora, envío y verificados; pendientes de validar e integrar mediante PR. Sigue pendiente el botón "Cómo llegar".)* **P3:** estados vacíos, cargando y error; filtro "Abierto ahora"; botón "Cómo llegar" (link a la app de mapas del teléfono con la zona o el pin).

**Noche:** merge de todo a `main`. **Hecho cuando:** un vendedor nuevo se registra, publica su negocio y aparece en el mapa como zona aproximada, y la búsqueda con IA regresa resultados. *(El guardado completo del registro ya se comprobó en sandbox `luis`; la integración con producción, el mapa y la búsqueda con IA conservan sus pendientes.)*

### Fase 3 · Integración y pulido (Lunes 14 dic, hasta las 16:00 CDMX)

- [ ] **Todos (mañana):** prueba completa en celular real con la URL pública; lista de bugs y repartirlos.
- [x] **P3:** vista **"Nuestra Historia"** (`/nuestra-historia`), enlazada desde la navegación y el pie de página. `feat/historia-contenido` agrega la historia del proyecto, la ilustración del barrio y el acceso al mapa tanto en la vista dedicada como en la portada.

- [~] **P3:** pulido visual contra los bocetos, página `/privacidad`, favicon y título. *(Luis agregó `/privacidad`, consentimiento obligatorio en el registro y fecha de aceptación en `PrivateLocation`, probados en sandbox `luis` dentro de `feat/registro-completo`. Pendiente integrar mediante PR. La rama `LandingPagePulidoFront` ya pulió landing, NavBar compartida y colores de Mapa y Buscar; faltan favicon y título. En `fix/altura-fotos-busqueda` (PR pendiente), Luis acotó las fotos de las tarjetas de búsqueda a 192 px de alto, con recorte sin deformación y sin desbordar sobre el texto; pendiente revisión visual en local y preview.)*
- [ ] **P1:** revisar costos, permisos IAM mínimos, que no haya secretos en el repo y que los logs estén limpios.

- [ ] **P2:** cuenta demo de vendedor y cuenta admin listas para el video.

- [ ] **P4:** **README** (ver sección 8) y exportar el diagrama a `docs/arquitectura.png`.

- [ ] **16:00 CDMX: code freeze.** Después solo se corrigen bugs que rompan la demo.

### Fase 4 · Video y entrega (Lunes 14 dic, 16:00 a 21:00 CDMX)

- [ ] Grabar el video siguiendo el guion de la sección 9. **Cronometrar: máximo 4:45 para tener margen.**

- [ ] Revisar que el repo sea público, el README tenga el link de la demo y el video esté accesible (YouTube no listado o Drive con permiso público).

- [ ] **Entregar por el canal oficial antes de las 21:00 CDMX** con los 4 integrantes registrados.

---

## 8. Contenido del README

> **Pendiente:** el README del repo todavía es el de la plantilla de Vite.

1. Nombre, logo y una frase: "Cerquita: encuentra lo que vende tu barrio".
2. El problema y a quién ayuda (impacto social), con el origen: el término "neni" y por qué la app es para cualquier persona que emprenda.
3. Link de la demo y del video; credenciales de prueba sin datos reales.
4. Capturas de las 5 vistas.
5. Diagrama de arquitectura y tabla "Servicio AWS → para qué lo usamos".
6. Diseño de privacidad (zona aproximada, verificación, borrado de comprobantes).
7. Cómo correrlo: `npm install`, `npx ampx sandbox`, `npm run dev`, `npm run seed`.
8. Siguientes pasos y equipo.

---

## 9. Guion del video (máximo 5:00)

| Tiempo | Contenido | Quién |
|---|---|---|
| 0:00 a 0:40 | El problema: negocios informales invisibles, qué es una "neni" y qué es Cerquita | P3 |
| 0:40 a 2:10 | Demo comprador: landing, buscar "tamales" en el mapa, zonas vs pin verificado, perfil, botón de WhatsApp, búsqueda con IA | P2 |
| 2:10 a 3:20 | Demo vendedora: registro, onboarding de 3 pasos, asistente de descripción, subir comprobante y aprobación | P4 |
| 3:20 a 4:30 | Arquitectura y servicios AWS (diagrama), privacidad por diseño, fragmento de código de `saveLocation` o del prompt de Bedrock | P1 |
| 4:30 a 4:50 | Impacto y siguientes pasos; cierre | Todos |

---

## 10. Riesgos y planes B

| Riesgo | Plan B |
|---|---|
| El acceso al modelo de Bedrock tarda | Pedirlo el viernes. Si no llega, la búsqueda normal por texto funciona igual y la IA queda como "próximamente" |
| Location Service se complica con Amplify Gen 2 | Usar una API key de Amazon Location directamente con MapLibre (sin Cognito) para los tiles del mapa |
| Amplify Gen 2 se complica (en clase vimos Gen 1) | Decidir antes del mediodía del sábado; plan B: Gen 1 con `amplify add auth/api/storage` y `amplify push`, como en la Clase 8 |
| Bedrock no lee bien la dirección del comprobante | Dejar la verificación manual por el admin, mostrando el documento al revisor |
| Conflictos de merge el domingo | Merges pequeños y frecuentes; P1 coordina el orden de merge |
| Costos | Alerta de presupuesto; borrar sandboxes al terminar (`npx ampx sandbox delete`) |
| El video pasa de 5 min | Guion cronometrado y ensayo antes de grabar; editar cortes |

---

## 11. Decisiones pendientes del equipo
- [~] Asignar P1 a P4. *(Andrés: backend; Shantal y Michelle: frontend; Luis: login del vendedor. Falta definir P2 y P4.)*
- [x] ~~¿Ciudad y colonias para los datos demo?~~ *(CDMX: Narvarte, Roma, Condesa y Doctores en los datos demo.)* (Sugerencia: 2 colonias de CDMX, coherente con los bocetos.)
- [x] ~~¿Qué cuenta AWS usamos y quién es su dueño?~~ *(467866783242.)*
- [~] *(La landing ya tiene texto; falta la cifra de impacto con fuente.)* Texto de la landing: propuesta de valor y cifra de impacto (citar fuente oficial, por ejemplo INEGI, y verificar el dato antes de usarlo).

---

### Referencias
- Notas del bootcamp "Fundamentos de AWS": `Notas_Clases/Clase1.md` a `Clase8.md` (nube y cuentas, proyectos y control de gasto, agentes de IA, cómputo, S3 y DynamoDB, Cognito y CloudFront, Bedrock y Rekognition, Amplify)
- Reglamento: `reglas.aws.cero.pdf` (en esta misma carpeta)
- Amplify Gen 2, Geo: https://docs.amplify.aws/react/build-a-backend/add-aws-services/geo/
- Amplify AI kit (Bedrock): https://docs.amplify.aws/react/ai/generation/
- Bocetos: `bocetos-stitch/v2-paleta-equipo/`
