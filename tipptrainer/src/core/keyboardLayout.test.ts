import { describe, expect, it } from 'vitest';
import {
  buildCharMap,
  canType,
  fingerInfo,
  keysForChar,
  primaryKeyCode,
  keyDisplayName,
} from './keyboardLayout';
import { deQwertz } from './layouts/deQwertz';

const codes = (ch: string) => keysForChar(deQwertz, ch).map((k) => k.code);

describe('deQwertz', () => {
  it('jede Zeile ist 15 Einheiten breit', () => {
    for (const row of deQwertz.rows) {
      const width = row.reduce((sum, k) => sum + (k.width ?? 1), 0);
      expect(width).toBeCloseTo(15, 5);
    }
  });

  it('Kleinbuchstaben ohne Modifier', () => {
    expect(codes('a')).toEqual(['KeyA']);
    expect(codes('z')).toEqual(['KeyY']);
    expect(codes('y')).toEqual(['KeyZ']);
  });

  it('Umlaute und ß', () => {
    expect(codes('ä')).toEqual(['Quote']);
    expect(codes('ö')).toEqual(['Semicolon']);
    expect(codes('ü')).toEqual(['BracketLeft']);
    expect(codes('ß')).toEqual(['Minus']);
  });

  it('Großbuchstaben nutzen Shift der Gegenhand', () => {
    expect(codes('A')).toEqual(['ShiftRight', 'KeyA']);
    expect(codes('J')).toEqual(['ShiftLeft', 'KeyJ']);
    expect(codes('Ä')).toEqual(['ShiftLeft', 'Quote']);
    expect(codes('?')).toEqual(['ShiftLeft', 'Minus']);
    expect(codes('"')).toEqual(['ShiftRight', 'Digit2']);
  });

  it('AltGr-Zeichen', () => {
    expect(codes('@')).toEqual(['AltRight', 'KeyQ']);
    expect(codes('€')).toEqual(['AltRight', 'KeyE']);
    expect(codes('{')).toEqual(['AltRight', 'Digit7']);
    expect(codes('}')).toEqual(['AltRight', 'Digit0']);
    expect(codes('\\')).toEqual(['AltRight', 'Minus']);
    expect(codes('|')).toEqual(['AltRight', 'IntlBackslash']);
  });

  it('Leertaste, Enter und Satzzeichen', () => {
    expect(codes(' ')).toEqual(['Space']);
    expect(codes('\n')).toEqual(['Enter']);
    expect(codes(',')).toEqual(['Comma']);
    expect(codes('.')).toEqual(['Period']);
    expect(codes('-')).toEqual(['Slash']);
    expect(codes(';')).toEqual(['ShiftLeft', 'Comma']);
    expect(codes("'")).toEqual(['ShiftLeft', 'Backslash']);
  });

  it('tote Tasten: Akzent allein und zusammengesetzte Zeichen', () => {
    expect(keysForChar(deQwertz, '^').map((k) => [k.code, k.step])).toEqual([
      ['Backquote', 0],
      ['Space', 1],
    ]);
    expect(codes('é')).toEqual(['Equal', 'KeyE']);
    expect(codes('É')).toEqual(['Equal', 'ShiftRight', 'KeyE']);
    expect(codes('`')).toEqual(['ShiftLeft', 'Equal', 'Space']);
    expect(codes('ô')).toEqual(['Backquote', 'KeyO']);
  });

  it('Fingerzuordnung', () => {
    const finger = (ch: string) => keysForChar(deQwertz, ch).at(-1)?.finger;
    expect(finger('f')).toBe('left-index');
    expect(finger('j')).toBe('right-index');
    expect(finger('ä')).toBe('right-pinky');
    expect(finger('w')).toBe('left-ring');
    expect(finger('k')).toBe('right-middle');
    expect(finger(' ')).toBe('thumbs');
    expect(fingerInfo('left-ring')).toEqual({ hand: 'left', name: 'ring' });
  });

  it('nicht tippbare Zeichen werden erkannt', () => {
    expect(canType(deQwertz, '😀')).toBe(false);
    expect(canType(deQwertz, '»')).toBe(false);
    expect(canType(deQwertz, 'ß')).toBe(true);
    expect(buildCharMap(deQwertz).size).toBeGreaterThan(90);
  });

  it('primäre Taste und Anzeigename', () => {
    expect(primaryKeyCode(deQwertz, 'A')).toBe('KeyA');
    expect(primaryKeyCode(deQwertz, '@')).toBe('KeyQ');
    expect(keyDisplayName(deQwertz, 'Quote')).toBe('Ä');
    expect(keyDisplayName(deQwertz, 'Minus')).toBe('ß');
  });
});
