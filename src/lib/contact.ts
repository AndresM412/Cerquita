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

/** Link para llamar desde el celular (tel:). */
export function phoneLink(phone: string): string {
  const digits = normalizePhone(phone);
  if (!digits) throw new Error('Número de teléfono vacío');
  return `tel:+${digits}`;
}
