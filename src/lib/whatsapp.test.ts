import { describe, expect, it } from 'vitest';
import { buildInterestMessage, buildWhatsAppUrl, formatLocalNumber, normalizeNigerianNumber } from './whatsapp';
import { isDifferentCity } from './cities';

describe('normalizeNigerianNumber', () => {
  it('accepts the usual ways Nigerians write a number', () => {
    expect(normalizeNigerianNumber('08012345678')).toBe('2348012345678');
    expect(normalizeNigerianNumber('0801 234 5678')).toBe('2348012345678');
    expect(normalizeNigerianNumber('+234 801 234 5678')).toBe('2348012345678');
    expect(normalizeNigerianNumber('2348012345678')).toBe('2348012345678');
    expect(normalizeNigerianNumber('8012345678')).toBe('2348012345678');
    expect(normalizeNigerianNumber('0701-234-5678')).toBe('2347012345678');
  });
  it('rejects anything else', () => {
    expect(normalizeNigerianNumber('')).toBeNull();
    expect(normalizeNigerianNumber('0123456789')).toBeNull();
    expect(normalizeNigerianNumber('0801234567')).toBeNull();
    expect(normalizeNigerianNumber('+44 7911 123456')).toBeNull();
  });
});

describe('whatsapp links', () => {
  it('formats numbers for display', () => {
    expect(formatLocalNumber('2348012345678')).toBe('0801 234 5678');
  });
  it('encodes the message', () => {
    const url = buildWhatsAppUrl('2348012345678', buildInterestMessage({ title: 'Rice 10kg', price: 14500, link: 'https://x.test/product/1' }));
    expect(url.startsWith('https://wa.me/2348012345678?text=')).toBe(true);
    const text = decodeURIComponent(url.split('?text=')[1]);
    expect(text).toContain('"Rice 10kg"');
    expect(text).toContain('₦14,500');
    expect(text).toContain('https://x.test/product/1');
  });
});

describe('isDifferentCity', () => {
  it('flags only known, different cities', () => {
    expect(isDifferentCity('Lagos', 'Abuja')).toBe(true);
    expect(isDifferentCity('lagos', 'Lagos')).toBe(false);
    expect(isDifferentCity('Lagos', null)).toBe(false);
    expect(isDifferentCity('Other', 'Lagos')).toBe(false);
    expect(isDifferentCity(undefined, undefined)).toBe(false);
  });
});
