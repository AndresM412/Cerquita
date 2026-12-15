/**
 * Imágenes del demo, ya dentro de src/assets para que el bundler las versione.
 *
 * Cada archivo se declara con `new URL(..., import.meta.url)`:
 * - en el navegador, Vite devuelve la ruta del asset (con hash en producción);
 * - en los scripts de Node (tsx), devuelve una URL `file://` al archivo real,
 *   que `scripts/seed.ts` usa para subirlo a S3.
 */
const imageUrls: Record<string, string> = {
  'antojitos-18e626.png': new URL('../assets/antojitos-18e626.png', import.meta.url).href,
  'bazar-colibri-18e626.png': new URL('../assets/bazar-colibri-18e626.png', import.meta.url).href,
  'bella-nails-18e626.png': new URL('../assets/bella-nails-18e626.png', import.meta.url).href,
  'flag-colombia.png': new URL('../assets/flag-colombia.png', import.meta.url).href,
  'flag-mexico.png': new URL('../assets/flag-mexico.png', import.meta.url).href,
  'flag-republica-dominicana.png': new URL('../assets/flag-republica-dominicana.png', import.meta.url).href,
  'la-abejita-18e626.png': new URL('../assets/la-abejita-18e626.png', import.meta.url).href,
  'logo-cerquita.png': new URL('../assets/logo-cerquita.png', import.meta.url).href,
  'map-bg-full.png': new URL('../assets/map-bg-full.png', import.meta.url).href,
  'map-hero.svg': new URL('../assets/map-hero.svg', import.meta.url).href,
  'map-postres.png': new URL('../assets/map-postres.png', import.meta.url).href,
  'map-tacos.png': new URL('../assets/map-tacos.png', import.meta.url).href,
  'map-tamales.png': new URL('../assets/map-tamales.png', import.meta.url).href,
  'paso-whatsapp.svg': new URL('../assets/paso-whatsapp.svg', import.meta.url).href,
  'pin-aproximado.png': new URL('../assets/pin-aproximado.png', import.meta.url).href,
  'pin-exacto.png': new URL('../assets/pin-exacto.png', import.meta.url).href,
  'profile-avatar.png': new URL('../assets/profile-avatar.png', import.meta.url).href,
  'profile-gallery-1-full.png': new URL('../assets/profile-gallery-1-full.png', import.meta.url).href,
  'profile-gallery-2-full.png': new URL('../assets/profile-gallery-2-full.png', import.meta.url).href,
  'profile-gallery-3-full.png': new URL('../assets/profile-gallery-3-full.png', import.meta.url).href,
  'profile-map-full.png': new URL('../assets/profile-map-full.png', import.meta.url).href,
  'profile-product-1.png': new URL('../assets/profile-product-1.png', import.meta.url).href,
  'profile-product-2.png': new URL('../assets/profile-product-2.png', import.meta.url).href,
  'profile-product-3.png': new URL('../assets/profile-product-3.png', import.meta.url).href,
  'profile-product-4.png': new URL('../assets/profile-product-4.png', import.meta.url).href,
  'search-dulce-rosa.png': new URL('../assets/search-dulce-rosa.png', import.meta.url).href,
  'search-galletas.png': new URL('../assets/search-galletas.png', import.meta.url).href,
  'search-gelatinas.png': new URL('../assets/search-gelatinas.png', import.meta.url).href,
  'search-horno.png': new URL('../assets/search-horno.png', import.meta.url).href,
  'seller-avatar.png': new URL('../assets/seller-avatar.png', import.meta.url).href,
  'seller-map.png': new URL('../assets/seller-map.png', import.meta.url).href,
}

/** Ruta de una imagen del demo por nombre de archivo. */
export const asset = (file: string) => imageUrls[file] ?? ''
