import { describe, expect, it } from 'vitest';
import { normalizePhone, phoneLink, whatsappLink } from './contact';

describe('normalizePhone', () => {
  it('quita espacios, guiones, paréntesis y el signo +', () => {
    expect(normalizePhone('+52 (55) 1234-5678')).toBe('525512345678');
  });
});

describe('whatsappLink', () => {
  it('arma el link de wa.me solo con dígitos', () => {
    expect(whatsappLink('+52 55 1234 5678')).toBe('https://wa.me/525512345678');
  });

  it('agrega el mensaje codificado para URL', () => {
    expect(whatsappLink('+57 300 123 4567', 'Hola, ¿tienen tamales?')).toBe(
      'https://wa.me/573001234567?text=Hola%2C%20%C2%BFtienen%20tamales%3F',
    );
  });

  it('falla si el número está vacío', () => {
    expect(() => whatsappLink('  ')).toThrow();
  });
});

describe('phoneLink', () => {
  it('arma el link tel: con lada', () => {
    expect(phoneLink('+1 809 555 0101')).toBe('tel:+18095550101');
  });
});
