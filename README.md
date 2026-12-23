<div align="center">

<img src="src/assets/logo-cerquita.png" width="88" alt="Logo de Cerquita">

# Cerquita

**Encuentra lo que vende tu barrio**

Una aplicación web para que los negocios informales aparezcan en un mapa, los encuentren por lo que venden y les escriban directo por WhatsApp, **sin exponer su dirección exacta**.

[**Demo en vivo**](https://cerquita-hackaton.amplify.app) · [**Video del recorrido (80 s)**](https://github.com/user-attachments/assets/f1e59e23-7bef-4051-a372-2cb7a58a927e) · [En celular](https://github.com/user-attachments/assets/ae447d19-189c-42fb-8a89-346b395f6527) · [Arquitectura](#arquitectura) · [Privacidad](#privacidad-por-diseño)

![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![AWS Amplify](https://img.shields.io/badge/AWS_Amplify_Gen_2-FF9900?logo=awsamplify&logoColor=white)
![Amazon Bedrock](https://img.shields.io/badge/Amazon_Bedrock-232F3E?logo=amazonwebservices&logoColor=white)
![Pruebas](https://img.shields.io/badge/pruebas-107-1E9E5A)

<a href="https://github.com/user-attachments/assets/f1e59e23-7bef-4051-a372-2cb7a58a927e"><img src="docs/media/cerquita-demo.gif" width="800" alt="Recorrido por Cerquita: buscar tamales desde el inicio, verlos en el mapa como zona aproximada y como pin verificado"></a>

<sub>Hackathon **AWS desde Cero** · Código Facilito (diciembre 2026), categoría impacto social. Construido en 4 días por un equipo de 4.</sub>

</div>

### Qué muestra el video

| Minuto | Escena |
|---|---|
| 0:00 | Inicio: propuesta, categorías y negocios destacados |
| 0:12 | Buscar "tamales" y verlos en el mapa: zona aproximada (círculo) frente a ubicación verificada (pin) |
| 0:28 | Búsqueda con IA: "algo dulce para un cumpleaños" se interpreta como Postres |
| 0:43 | Perfil del negocio: horario, zona, muestrario con precios y pedido por WhatsApp |
| 1:02 | Nuestra Historia |
| 1:11 | Acceso de quien vende (Cognito) |

https://github.com/user-attachments/assets/f1e59e23-7bef-4051-a372-2cb7a58a927e

#### En celular

<table>
<tr>
<td width="290" align="center"><a href="https://github.com/user-attachments/assets/ae447d19-189c-42fb-8a89-346b395f6527"><img src="docs/media/cerquita-demo-movil.gif" width="260" alt="Cerquita en un celular: buscar tamales y ver la zona aproximada en el mapa"></a></td>
<td>La app se diseñó primero para una pantalla de 390 px: el mapa queda arriba y la lista abajo, la navegación cabe en dos renglones y en el perfil el botón "Pedir por WhatsApp" se queda fijo al pie mientras deslizas.<br><br>Abajo, el mismo recorrido en un celular (85 s).</td>
</tr>
</table>

https://github.com/user-attachments/assets/ae447d19-189c-42fb-8a89-346b395f6527

### En resumen

- **Privacidad por diseño:** el público solo ve una zona aproximada de ~1 km; la dirección exacta vive en una tabla que solo lee la persona dueña del negocio.
- **IA donde ayuda:** si una búsqueda no encuentra nada, Amazon Bedrock interpreta el texto libre ("algo dulce para un cumpleaños"). Al registrar un producto, Rekognition y Bedrock proponen su nombre y descripción a partir de la foto.
- **100 % serverless y como código:** Amplify Gen 2, AppSync, DynamoDB, Lambda, S3, Cognito y Amazon Location, definidos en TypeScript. Con tráfico de demo, el costo es prácticamente cero.
- **Calidad:** cada PR corre lint, más de 100 pruebas y el build en GitHub Actions, y una prueba automática comprueba que ninguna consulta pública filtre ubicaciones privadas.

| Capa | Tecnologías |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, MapLibre GL, CSS con variables |
| Backend | AWS Amplify Gen 2, AppSync (GraphQL), DynamoDB, Lambda, S3, Cognito |
| Mapas e IA | Amazon Location Service, Amazon Bedrock (Nova 2 Lite), Amazon Rekognition |
| Calidad y CI/CD | Vitest, oxlint, GitHub Actions, Amplify Hosting |

---

## El problema

En México, "neni" es el término popular para las mujeres microemprendedoras que venden por redes sociales y entregan en puntos intermedios o a domicilio. Como ellas, millones de personas venden desde casa (comida, postres, uñas, ropa, manualidades) y dependen de que alguien comparta su publicación.

Sus vecinos no las encuentran, y publicar su dirección para aparecer en un mapa las pone en riesgo.

Cerquita se inspira en las nenis, pero es para **cualquier persona que emprenda**:

- **Quien compra** busca "tamales", ve los negocios cercanos y pide por WhatsApp.
- **Quien vende** registra su negocio en minutos y aparece en el mapa como una **zona aproximada**, nunca en su casa.

## Qué hace

| Vista | Ruta | Qué puedes hacer |
|---|---|---|
| Inicio | `/` | Buscar, explorar categorías y ver negocios destacados |
| Mapa | `/mapa?q=` | Ver zonas aproximadas y pines verificados, con la lista ordenada por distancia |
| Buscar | `/buscar?q=` | Filtrar por categoría, "Abierto ahora", envío y verificados. Si no hay coincidencias, la IA interpreta lo que escribiste |
| Perfil | `/negocio/:slug` | Ver fotos, horario, zona, pagos, entrega, puntos de entrega y un muestrario de hasta 6 productos. Pedir por WhatsApp y ver cómo llegar |
| Acceso | `/vender` | Crear cuenta, iniciar sesión y restablecer la contraseña (Cognito) |
| Registro | `/vender/nuevo` | Datos y horario → zona → muestrario (con "Generar con IA") → puntos de entrega |
| Editar | `/vender/editar` | Cambiar el negocio, el muestrario y los puntos de entrega |
| Nuestra Historia | `/nuestra-historia` | Origen del proyecto y equipo |
| Privacidad | `/privacidad` | Aviso de privacidad (la casilla de consentimiento del registro enlaza aquí) |

---

## Arquitectura

Todo el backend es serverless y está definido como código con **AWS Amplify Gen 2** (carpeta `amplify/`), en la región `us-east-2` (Ohio).

```mermaid
flowchart LR
  subgraph Personas
    C[Quien compra]
    V[Quien vende]
  end

  subgraph Frontend["Amplify Hosting + CloudFront"]
    APP[App web<br/>React · Vite · MapLibre]
  end

  C -->|HTTPS| APP
  V -->|HTTPS| APP

  APP -->|registro y login| COG[Amazon Cognito<br/>email + contraseña]
  APP -->|GraphQL| AS[AWS AppSync]
  APP -->|fotos ya comprimidas| S3[(Amazon S3<br/>business-photos/)]
  APP -->|API key: mapa, geocodificación<br/>y autocompletado| LOC[Amazon Location Service]

  AS --> DDB[(Amazon DynamoDB<br/>Business · Product<br/>PrivateLocation)]
  AS --> L1[Lambda searchNearby<br/>Scan + Haversine]
  AS --> L2[Lambda aiSearch<br/>texto libre → filtros]
  AS --> L3[Lambda describeProduct<br/>foto → nombre y descripción]

  L1 -->|solo lectura de Business| DDB
  L2 --> BR[Amazon Bedrock<br/>Nova 2 Lite]
  L3 --> RK[Amazon Rekognition<br/>DetectLabels]
  L3 --> BR

  L1 -.-> CW[Amazon CloudWatch<br/>logs]
  L2 -.-> CW
  L3 -.-> CW

  subgraph CICD["GitHub"]
    GH[Repo público] --> GA[GitHub Actions<br/>lint · tests · build]
    GA -->|cambios en amplify/| CF[AWS CloudFormation<br/>backend de producción]
  end
  GH -->|cada push a main| APP
```

### Servicios AWS y para qué los usamos

| Servicio | Uso en Cerquita |
|---|---|
| **AWS Amplify Gen 2** | Backend como código en TypeScript, sandboxes por persona y hosting con CI/CD desde `main` |
| **Amazon CloudFront** | CDN del frontend (incluido en Amplify Hosting) |
| **Amazon Cognito** | Cuentas de quienes venden (email y contraseña, con recuperación por código) |
| **AWS AppSync** | API GraphQL con reglas por modelo: lectura pública, escritura solo del dueño |
| **Amazon DynamoDB** | `Business` (datos públicos), `Product` (muestrario) y `PrivateLocation` (solo el dueño) |
| **Amazon S3** | Fotos del negocio y del muestrario. El navegador las reduce a 1200 px y las comprime antes de subirlas |
| **AWS Lambda** | `searchNearby` (cercanía y filtros), `aiSearch` (búsqueda con IA) y `describeProduct` (asistente de productos) |
| **Amazon Location Service** | Mapa con MapLibre, geocodificación de la dirección, colonia por geocodificación inversa y autocompletado. Usa una API key limitada al dominio de la app y a esas acciones |
| **Amazon Bedrock** | Amazon Nova 2 Lite, que convierte texto libre en filtros y escribe la descripción de un producto a partir de su foto |
| **Amazon Rekognition** | Etiqueta la foto del producto para darle contexto a Bedrock |
| **Amazon CloudWatch** | Logs de las Lambdas, sin datos personales |
| **AWS CloudFormation** | Despliegue del backend de producción desde GitHub Actions, con un rol IAM que solo acepta la rama `main` |

### Privacidad por diseño

1. **La dirección exacta nunca es pública.** Las coordenadas exactas solo se guardan en `PrivateLocation`, que solo lee la persona dueña.
2. **Zona aproximada por defecto.** La coordenada pública es el centro de la celda de geohash de precisión 6 (≈ 1.2 × 0.6 km). En el mapa se ve como un pin de área con un círculo de ~500 m.
3. **Pin exacto solo para negocios verificados** que además lo autorizan (`VERIFIED` + `showExactLocation`).
4. **Mínimos datos.** No pedimos INE, CURP ni fecha de nacimiento. El teléfono solo aparece si la persona lo agrega.
5. **Consentimiento** en el registro, con enlace al aviso de privacidad.
6. **"Cómo llegar"** abre Google Maps con la colonia, no con un punto, si el negocio no está verificado.
7. **IA sin acceso a datos.** Las Lambdas de IA no tienen permisos sobre DynamoDB, S3 ni `PrivateLocation`.

`npm run probar-privacidad` comprueba, sin iniciar sesión, que ninguna consulta pública devuelve datos de `PrivateLocation`.

### Búsqueda con IA

Primero corre la búsqueda normal. Solo si termina **sin coincidencias**, `aiSearch` le pide a Nova 2 Lite que interprete el texto ("algo dulce para un cumpleaños") en categoría, palabras y filtros, y se buscan negocios reales con eso. Si el modelo falla, se queda el resultado normal. Detalle en [docs/bedrock.md](docs/bedrock.md).

### Decisiones técnicas

| Decisión | Por qué |
|---|---|
| La ubicación exacta en su propio modelo (`PrivateLocation`), no como campos ocultos de `Business` | AppSync aplica las reglas por modelo: así es imposible que una consulta pública la devuelva por error, aunque alguien olvide filtrar un campo |
| Zona pública = centro de la celda de geohash 6 | Todos los negocios de la misma celda caen en el mismo punto, así que no se puede deducir la casa a partir de la coordenada pública |
| Scan + Haversine en lugar de un índice geográfico | Con menos de 1,000 negocios es más simple y responde rápido. El paso a geohash con un GSI está documentado para cuando crezca |
| La IA solo entra si la búsqueda normal no encuentra nada | Bedrock no corre en cada búsqueda (menos costo y latencia) y nunca empeora un resultado que ya funcionaba |
| Las Lambdas de IA sin permisos sobre tablas ni S3 | Un modelo de lenguaje no debe poder leer datos de nadie; reciben texto o una foto y devuelven JSON |
| Fotos reducidas y comprimidas en el navegador | Menos datos móviles para quien vende, menos almacenamiento y páginas más rápidas |
| GitHub Actions con OIDC para el backend | No hay llaves de AWS guardadas en GitHub; el rol solo acepta la rama `main` de este repo |

---

## Cómo correrlo

Requisitos: Node 20+, una cuenta AWS y credenciales configuradas (`aws login --region us-east-2`).

```bash
npm install
npx ampx sandbox --identifier <tu-nombre>   # tu backend personal; genera amplify_outputs.json
npm run seed                                # carga ~30 negocios de demo en CDMX
npm run dev                                 # http://localhost:5173
```

| Comando | Para qué |
|---|---|
| `npm run lint` · `npm test` · `npm run build` | Lo mismo que corre la CI en cada PR |
| `npm run probar-privacidad` | Comprueba las reglas de privacidad sin sesión |
| `npx ampx sandbox delete --identifier <tu-nombre>` | Borra tu backend al terminar |

Para encender "Generar con IA" en un sandbox: `$env:CERQUITA_PRODUCT_SUGGESTIONS = 'true'` antes de `npx ampx sandbox`.

### Despliegue

- **Página:** Amplify Hosting publica cada cambio de `main`.
- **Backend:** el workflow `backend-produccion.yml` lo despliega cuando cambia `amplify/`.

El detalle está en [AGENTS.md](AGENTS.md) §9. Para levantar la app en una cuenta de AWS nueva, sigue [docs/desplegar-desde-cero.md](docs/desplegar-desde-cero.md).

## Estado del proyecto

El hackathon terminó el 14 de diciembre de 2026 y el código quedó como se entregó. La demo sigue en línea en la cuenta de AWS del equipo, con una alerta de presupuesto. Si en algún momento el enlace deja de cargar, el [video](https://github.com/user-attachments/assets/f1e59e23-7bef-4051-a372-2cb7a58a927e) muestra cómo funciona y la app se puede volver a desplegar en otra cuenta en 1 o 2 horas con la [guía de despliegue](docs/desplegar-desde-cero.md).

## Estructura

```
amplify/            backend como código (auth, data, storage, location, functions/)
src/pages/          una vista por ruta
src/components/     tarjetas, formularios, mapa, NavBar y Footer
src/lib/            lógica con tests: geo, horarios, contacto, muestrario, registro, búsqueda
scripts/            seed y prueba de privacidad
docs/               diseño, búsqueda con Bedrock, guía para desplegar desde cero y el video (media/)
```

## Siguientes pasos

- Verificación de domicilio con un comprobante leído por Bedrock, con aprobación de un admin y borrado automático del documento.
- Moderación de fotos con Rekognition y límite de uso de la IA por cuenta.
- Búsqueda por geohash con un índice de DynamoDB para escalar más allá de miles de negocios.
- Reseñas y calificaciones.

## Equipo

Andrés, Luis, Shantal y Michelle, desde México, Colombia y República Dominicana.
