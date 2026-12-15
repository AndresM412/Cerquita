import { MX_PHONE_DIGITS, nationalPhone } from '../lib/contact'

/**
 * Teléfono de México: la lada +52 va fija y el campo solo acepta 10 dígitos.
 * Muestra bien los números ya guardados con lada (525512345678 → 5512345678).
 * Sin maxLength a propósito: un número pegado con +52 no se corta antes de quitarle la lada.
 */
export function PhoneInput({ id, value, onChange, required = false, describedBy }: {
  id: string
  value: string
  onChange: (digits: string) => void
  required?: boolean
  describedBy?: string
}) {
  return <div className="phone-input">
    <span className="phone-input-prefix" aria-hidden="true">+52</span>
    <input className="seller-input" id={id} type="tel" inputMode="numeric" autoComplete="tel-national"
      required={required} pattern={`[0-9]{${MX_PHONE_DIGITS}}`}
      title="10 dígitos, sin el +52" aria-describedby={describedBy}
      value={nationalPhone(value)} placeholder="5512345678"
      onChange={(event) => onChange(nationalPhone(event.target.value))} />
  </div>
}
