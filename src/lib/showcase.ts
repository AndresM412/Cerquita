/**
 * Reglas del muestrario ("Lo que vendo"): una muestra de lo que vende el negocio,
 * no su catálogo completo. Lo usan la UI (onboarding y panel) y el seed.
 */

export const MAX_SHOWCASE_PRODUCTS = 6
export const MAX_PRODUCT_DESCRIPTION = 240
export const MAX_PRODUCT_PHOTO_BYTES = 600 * 1024

/** ¿Se puede agregar otro producto al muestrario? */
export function canAddShowcaseProduct(currentCount: number): boolean {
  return currentCount < MAX_SHOWCASE_PRODUCTS
}

/** "Desde $20"; sin precio no se muestra nada. */
export function formatFromPrice(price?: number | null): string | null {
  if (price == null || !Number.isFinite(price) || price <= 0) return null
  const amount = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(price)
  return `Desde $${amount}`
}
