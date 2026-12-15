import { describe, expect, it } from 'vitest';
import { formatPhone, instagramLink, nationalPhone, normalizePhone, phoneLink, publicMapLink, whatsappLink } from './contact';

describe('instagramLink', () => {
  it('acepta @usuario, usuario o un enlace completo', () => {
    expect(instagramLink('@postres.karla')).toBe('https://instagram.com/postres.karla');
    expect(instagramLink('https://instagram.com/x')).toBe('https://instagram.com/x');
  });

  it('regresa null si no parece un usuario', () => {
    expect(instagramLink('no es usuario')).toBeNull();
  });
});

describe('publicMapLink', () => {
  it('con zona aproximada busca la colonia, no el punto', () => {
    expect(publicMapLink({ publicLat: 19.3907, publicLng: -99.15, zoneLabel: 'Col. Narvarte', exact: false }))
      .toBe('https://www.google.com/maps/search/?api=1&query=Col.%20Narvarte%2C%20M%C3%A9xico');
  });

  it('con ubicación verificada (o sin colonia) abre el punto público', () => {
    expect(publicMapLink({ publicLat: 19.3907, publicLng: -99.15, zoneLabel: 'Col. Narvarte', exact: true }))
      .toBe('https://www.google.com/maps/search/?api=1&query=19.39070%2C-99.15000');
  });
});

describe('formatPhone', () => {
  it('muestra los números de México como +52 55 1234 5678', () => {
    expect(formatPhone('525512345678')).toBe('+52 55 1234 5678');
    expect(formatPhone('5512345678')).toBe('+52 55 1234 5678');
  });
});

describe('normalizePhone', () => {
  it('quita espacios, guiones, paréntesis y el signo +', () => {
    expect(normalizePhone('+52 (55) 1234-5678')).toBe('525512345678');
  });
});

describe('nationalPhone', () => {
  it('quita la lada 52 o 521 de un número guardado', () => {
    expect(nationalPhone('525512345678')).toBe('5512345678');
    expect(nationalPhone('+52 1 55 1234 5678')).toBe('5512345678');
  });

  it('deja como máximo 10 dígitos', () => {
    expect(nationalPhone('55 1234 5678 99')).toBe('5512345678');
  });
});

describe('whatsappLink', () => {
  it('arma el link de wa.me solo con dígitos', () => {
    expect(whatsappLink('+52 55 1234 5678')).toBe('https://wa.me/525512345678');
  });

  it('agrega la lada 52 a un número de 10 dígitos', () => {
    expect(whatsappLink('5512345678')).toBe('https://wa.me/525512345678');
    expect(phoneLink('55 1234 5678')).toBe('tel:+525512345678');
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
