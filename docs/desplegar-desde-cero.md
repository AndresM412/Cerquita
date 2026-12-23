# Desplegar Cerquita desde cero

Guía para volver a poner la app en línea en una cuenta de AWS nueva o vacía: por ejemplo, si la cuenta del hackathon se cerró y AWS borró sus recursos.

Todo el backend está escrito como código en `amplify/`, así que no hay que configurar servicios a mano. Se usa **una sola app de Amplify Hosting** conectada a `main`: en cada build despliega el backend y luego publica la página, con el `amplify.yml` del repo. Lo que hay que rehacer es conectar el repo, ajustar los valores que dependen del dominio y cargar los datos de demo.

**Tiempo estimado:** de 1 a 2 horas.

---

## Qué se pierde y qué no

| Se conserva (está en el repo) | Se pierde (vivía en la cuenta de AWS) |
|---|---|
| Páginas, Lambdas, modelo de datos y permisos | Cuentas de usuarios (Cognito) |
| Los ~30 negocios de demo y sus fotos (`npm run seed`) | Negocios y fotos que registraron personas reales |
| CI de GitHub (lint, tests y build) | La URL anterior (`cerquita-hackaton.amplify.app`) |

---

## Antes de empezar

- **Node 22** y **AWS CLI v2** instalados.
- Una **cuenta de AWS** con acceso de administrador. Todo se despliega en **`us-east-2` (Ohio)**.
- Credenciales de esa cuenta en la terminal:

  ```bash
  aws login --region us-east-2
  aws sts get-caller-identity   # confirma que es la cuenta nueva
  ```

- **Amazon Bedrock:** la búsqueda con IA y "Generar con IA" usan **Amazon Nova 2 Lite** con el perfil `us.amazon.nova-2-lite-v1:0`. Si al probarlas los logs de CloudWatch muestran `AccessDeniedException`, habilita el modelo en la consola de Bedrock (*Model access*, región `us-east-2`). Sin Bedrock, el resto de la app funciona igual.
- **Alerta de presupuesto:** antes de desplegar, crea una en *Billing → Budgets* (por ejemplo, 5 USD al mes). AWS no corta el servicio al llegar al límite; solo avisa.

---

## 1. Crear la app

1. Consola de **AWS Amplify** (región `us-east-2`) → *Create new app* → **GitHub**. Autoriza el acceso y elige el repo y la rama **`main`**.
2. Amplify detecta `amplify.yml`. Déjalo así: primero corre `ampx pipeline-deploy` (backend) y luego `npm run build` (página).
3. **Service role:** deja que la consola cree uno nuevo. El build lo necesita para desplegar el backend.
4. **Variables de entorno** (opcional): `CERQUITA_PRODUCT_SUGGESTIONS` = `true` enciende el botón "Generar con IA". Si no la pones, el botón no aparece.
5. Guarda y despliega. El primer build tarda de 10 a 20 minutos.

Desde ahí, cada push a `main` vuelve a desplegar backend y página juntos.

## 2. Rutas de la app (rewrite)

La app usa React Router: `/mapa`, `/negocio/:slug` o `/vender` deben servir `index.html`. Agrégalo en *Hosting → Rewrites and redirects*:

| Source | Target | Type |
|---|---|---|
| `</^[^.]+$\|\.(?!(css\|gif\|ico\|jpg\|jpeg\|js\|png\|txt\|svg\|woff\|woff2\|ttf\|map\|json\|webp)$)([^.]+$)/>` | `/index.html` | `200 (Rewrite)` |

Sin esta regla, recargar cualquier página que no sea el inicio da "Not Found".

## 3. Permitir el dominio nuevo en la llave del mapa

La API key de Amazon Location solo acepta los sitios de una lista. Hoy esa lista tiene el dominio del hackathon, así que **en la URL nueva el mapa y la búsqueda de direcciones no funcionan** hasta agregarla.

1. Copia la URL de la app desde la consola. Tiene la forma `https://main.<appId>.amplifyapp.com`.
2. En `amplify/location/resource.ts`, agrégala a `ALLOWED_REFERERS`:

   ```ts
   const ALLOWED_REFERERS = [
     'https://main.<appId>.amplifyapp.com/*',
     // ...los del dominio del hackathon se pueden quitar si ya no existe
     'http://localhost:*',
     'http://127.0.0.1:*',
   ]
   ```

3. Haz commit y push a `main`. Amplify vuelve a desplegar solo.

## 4. Cargar los datos de demo

1. Genera la configuración del backend nuevo (el `appId` sale en la consola):

   ```bash
   npx ampx generate outputs --app-id <appId> --branch main --out-dir .amplify/produccion
   ```

2. Carga los negocios de demo y sus fotos. `SEED_WHATSAPP` es el número al que abren los botones "Pedir por WhatsApp" del demo; pon uno tuyo:

   ```bash
   SEED_WHATSAPP=5215512345678 npm run seed -- --outputs .amplify/produccion/amplify_outputs.json --yes
   ```

   En PowerShell: `$env:SEED_WHATSAPP = '5215512345678'` antes del comando. El seed se puede correr varias veces: los ids son fijos y sobrescribe lo mismo.

`.amplify/` y `amplify_outputs.json` están en `.gitignore`. Nunca los subas: el repo es público.

## 5. Limpiar lo del despliegue del hackathon

En el hackathon la página y el backend se publicaban por separado, por el límite de builds de Amplify. Con una sola app, esto ya no se usa:

- **`.github/workflows/backend-produccion.yml`:** desplegaba el backend con un rol de la cuenta vieja (`467866783242`, app `d1pjbr6nhtlkob`). **Bórralo**; si no, fallará cada vez que cambie `amplify/`. El workflow `ci.yml` (lint, tests y build en cada PR) sí se queda.
- **`amplify.jsonc`:** era la configuración de la app que solo publicaba la página. Se puede borrar; la regla del paso 2 la reemplaza.
- **`prepare-amplify-config.cjs`** no hace falta quitarlo: antes del build revisa si existe `amplify_outputs.json` y, como el backend ya lo generó, no hace nada.

## 6. Comprobar

1. **Privacidad:** una consulta sin sesión no debe devolver nada de `PrivateLocation`:

   ```bash
   npm run probar-privacidad -- --outputs .amplify/produccion/amplify_outputs.json
   ```

2. **En la URL nueva**, en el celular y en la computadora:
   - Busco "tamales" en el inicio y llego al mapa con zonas y la lista ordenada por distancia.
   - Abro un perfil y "Pedir por WhatsApp" abre el chat con el mensaje prellenado.
   - Creo una cuenta, registro un negocio en los 4 pasos y aparece en el mapa **como zona aproximada**.
   - Recargo `/mapa` y `/negocio/<slug>` sin que salga "Not Found".

## 7. Actualizar los enlaces y la documentación

- `README.md`: el enlace de la demo y la sección "Despliegue".
- `AGENTS.md` §9: ya no hay app aparte para la página, ni workflow del backend, ni variable `AMPLIFY_OUTPUTS_GZIP_BASE64` que actualizar.
- Tu CV, LinkedIn y cualquier otro lugar donde esté la URL vieja.

---

## Problemas conocidos

| Síntoma | Causa | Solución |
|---|---|---|
| El mapa sale en blanco o la búsqueda de direcciones falla con 403 | El dominio no está en `ALLOWED_REFERERS` | Paso 3 |
| "Not Found" al recargar una página | Falta la regla de rutas | Paso 2 |
| La búsqueda con IA nunca interpreta nada | Bedrock no tiene acceso a Nova 2 Lite | Habilitar el modelo; revisar los logs de `ai-search` en CloudWatch |
| No aparece "Generar con IA" | `CERQUITA_PRODUCT_SUGGESTIONS` no es `true` al desplegar | Agregar la variable en la app y volver a desplegar |
| Falla el workflow "Backend de producción" en GitHub | Sigue apuntando a la cuenta vieja | Paso 5 |
| No llegan los códigos de verificación por correo | Cognito envía con su correo por defecto, con un límite diario bajo | Esperar al día siguiente o configurar Amazon SES en `amplify/auth/resource.ts` |
