import { describe, expect, it } from 'vitest';
import {
  applyTextOptions,
  normalizeTypography,
  prepareText,
  removeUntypeable,
  splitIntoSections,
} from './textProcessing';
import { deQwertz } from './layouts/deQwertz';
import { DEFAULT_SETTINGS } from './types';

describe('textProcessing', () => {
  it('normalisiert Anführungszeichen, Striche und Leerraum', () => {
    expect(normalizeTypography('»Hallo« – „Welt“…\r\n\r\n  Zeile\u00A0zwei')).toBe(
      '"Hallo" - "Welt"...\nZeile zwei',
    );
  });

  it('entfernt Satzzeichen, Zahlen und setzt klein', () => {
    const t = 'Es ist 12 Uhr, Herr Müller!';
    expect(applyTextOptions(t, { punctuation: false, numbers: true, lowercase: false })).toBe(
      'Es ist 12 Uhr Herr Müller',
    );
    expect(applyTextOptions(t, { punctuation: true, numbers: false, lowercase: true })).toBe(
      'es ist uhr, herr müller!',
    );
  });

  it('entfernt nicht tippbare Zeichen', () => {
    expect(removeUntypeable('Hallo 😀 Welt', deQwertz)).toEqual({
      text: 'Hallo  Welt',
      removed: ['😀'],
    });
  });

  it('teilt lange Texte an Satzgrenzen', () => {
    const text = 'Erster Satz ist hier. Zweiter Satz folgt jetzt. Dritter Satz kommt zum Schluss.';
    const parts = splitIntoSections(text, 45);
    expect(parts).toEqual([
      'Erster Satz ist hier.',
      'Zweiter Satz folgt jetzt.',
      'Dritter Satz kommt zum Schluss.',
    ]);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(45);
  });

  it('kurze Texte bleiben ein Abschnitt', () => {
    expect(splitIntoSections('kurz', 100)).toEqual(['kurz']);
    expect(splitIntoSections('   ', 100)).toEqual([]);
  });

  it('prepareText kombiniert alle Schritte', () => {
    const parts = prepareText('„Grüß Gott!“ 😀', DEFAULT_SETTINGS.textOptions, deQwertz);
    expect(parts).toEqual(['"Grüß Gott!"']);
  });
});
