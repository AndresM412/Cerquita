/**
 * Enlaces de contacto para los botones de WhatsApp y llamada.
 * Los números se guardan con lada de país, por ejemplo "+52 55 1234 5678".
 */

/** Deja solo los dígitos de un número de teléfono. */
export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

/** Link de WhatsApp (wa.me) con un mensaje opcional ya escrito. */
export function whatsappLink(phone: string, message?: string): string {
  const digits = normalizePhone(phone);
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
export function publicMapLink(publicLat: number, publicLng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${publicLat.toFixed(5)},${publicLng.toFixed(5)}`;
}

/** Link para llamar desde el celular (tel:). */
export function phoneLink(phone: string): string {
  const digits = normalizePhone(phone);
  if (!digits) throw new Error('Número de teléfono vacío');
  return `tel:+${digits}`;
}
