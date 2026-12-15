/**
 * Filtros para los campos de los formularios: al escribir o pegar, se quita lo que no corresponde
 * al tipo de dato del campo (letras en un teléfono, espacios en un usuario, etc.).
 */

/** Solo dígitos, hasta `max` (teléfonos, código postal). */
export function digitsOnly(value: string, max: number): string {
  return value.replace(/\D/g, '').slice(0, max)
}

/** Precio en pesos: dígitos y un punto con hasta 2 decimales; máximo `maxIntegerDigits` enteros. */
export function priceInput(value: string, maxIntegerDigits = 5): string {
  const clean = value.replace(',', '.').replace(/[^\d.]/g, '')
  const [whole = '', ...rest] = clean.split('.')
  const integer = whole.slice(0, maxIntegerDigits)
  if (!rest.length) return integer
  return (integer || '0') + '.' + rest.join('').slice(0, 2)
}

/** Usuario de Instagram: letras, números, punto y guion bajo, con @ opcional. Un enlace completo se deja tal cual. */
export function instagramInput(value: string): string {
  const text = value.trim()
  if (/^https?:\/\//i.test(text)) return text.replace(/\s/g, '')
  return text.replace(/[^\w.@]/g, '').replace(/(?!^)@/g, '')
}
