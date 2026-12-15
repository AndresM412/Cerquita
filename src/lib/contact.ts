/**
 * Enlaces de contacto para los botones de WhatsApp y llamada.
 * Los números se guardan con lada de país, por ejemplo "+52 55 1234 5678".
 */

/** Deja solo los dígitos de un número de teléfono. */
export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

/** Cerquita es solo para México: los números son de 10 dígitos y la lada +52 se agrega sola. */
export const MX_PHONE_DIGITS = 10;

/**
 * Los 10 dígitos nacionales de un número mexicano, para el campo con "+52" fijo.
 * Quita la lada 52 (y el 1 viejo de celulares, 521) si ya venía en el número guardado.
 */
export function nationalPhone(phone: string): string {
  const digits = normalizePhone(phone);
  if (digits.length === 13 && digits.startsWith('521')) return digits.slice(3);
  if (digits.length === 12 && digits.startsWith('52')) return digits.slice(2);
  return digits.slice(0, MX_PHONE_DIGITS);
}

/**
 * Número listo para wa.me y tel:, siempre con lada de país.
 * Un número de 10 dígitos es de México: se le agrega el 52 (negocios guardados sin lada).
 */
export function internationalPhone(phone: string): string {
  const digits = normalizePhone(phone);
  return digits.length === MX_PHONE_DIGITS ? '52' + digits : digits;
}

/** Link de WhatsApp (wa.me) con un mensaje opcional ya escrito. */
export function whatsappLink(phone: string, message?: string): string {
  const digits = internationalPhone(phone);
  if (!digits) throw new Error('Número de WhatsApp vacío');
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Perfil de Instagram a partir de "@usuario", "usuario" o un enlace completo; null si no se puede leer. */
export function instagramLink(value: string): string | null {
  const text = value.trim();
  if (/^https?:\/\//i.test(text)) return text;
  const handle = text.replace(/^@/, '');
  return /^[\w.]{1,30}$/.test(handle) ? `https://instagram.com/${handle}` : null;
}

/**
 * Mapa externo en el punto PÚBLICO del negocio (aproximado salvo negocios verificados).
 * Nunca recibe la ubicación de PrivateLocation.
 */
export function publicMapLink({ publicLat, publicLng, zoneLabel, exact }: {
  publicLat: number; publicLng: number; zoneLabel?: string | null; exact: boolean
}): string {
  // Zona aproximada: buscar la colonia, no el punto, para que Google no ponga un pin que parezca la dirección
  const query = !exact && zoneLabel?.trim()
    ? `${zoneLabel.trim()}, México`
    : `${publicLat.toFixed(5)},${publicLng.toFixed(5)}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** Teléfono para mostrar: "+52 55 1234 5678" si es de México; si no, con su lada tal cual. */
export function formatPhone(phone: string): string {
  const digits = internationalPhone(phone);
  const mx = digits.match(/^52(\d{2})(\d{4})(\d{4})$/);
  return mx ? `+52 ${mx[1]} ${mx[2]} ${mx[3]}` : `+${digits}`;
}

/** Link para llamar desde el celular (tel:). */
export function phoneLink(phone: string): string {
  const digits = internationalPhone(phone);
  if (!digits) throw new Error('Número de teléfono vacío');
  return `tel:+${digits}`;
}
