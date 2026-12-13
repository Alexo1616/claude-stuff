import { canType, type LayoutDef } from './keyboardLayout';
import type { TextOptions } from './types';

/**
 * Ersetzt typografische Zeichen, die auf einer Standardtastatur nicht direkt
 * erreichbar sind, durch tippbare Entsprechungen und vereinheitlicht Leerraum.
 */
export function normalizeTypography(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[\u201E\u201C\u201D\u00BB\u00AB\u2033]/g, '"')
    .replace(/[\u201A\u2018\u2019\u203A\u2039\u2032]/g, "'")
    .replace(/[\u2012-\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u00A0\u2000-\u200A\u202F\u205F\t]/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '')
    .replace(/ {2,}/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

/** Entfernt Zeichen, die im Layout nicht tippbar sind. */
export function removeUntypeable(
  text: string,
  layout: LayoutDef,
): { text: string; removed: string[] } {
  const removed = new Set<string>();
  const kept = Array.from(text).filter((ch) => {
    if (canType(layout, ch)) return true;
    removed.add(ch);
    return false;
  });
  return { text: kept.join(''), removed: Array.from(removed) };
}

const PUNCTUATION = /[^\p{L}\p{N}\s]/gu;

/** Wendet die Optionen Satzzeichen, Zahlen und Kleinschreibung an. */
export function applyTextOptions(
  text: string,
  options: Pick<TextOptions, 'punctuation' | 'numbers' | 'lowercase'>,
): string {
  let result = text;
  if (!options.punctuation) result = result.replace(PUNCTUATION, '');
  if (!options.numbers) result = result.replace(/\p{N}/gu, '');
  if (options.lowercase) result = result.toLocaleLowerCase('de-DE');
  return result
    .replace(/ {2,}/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

/**
 * Teilt einen langen Text in Abschnitte von ungefähr `maxLength` Zeichen.
 * Bevorzugt Zeilen- und Satzenden, notfalls Wortgrenzen.
 */
export function splitIntoSections(text: string, maxLength: number): string[] {
  const clean = text.trim();
  if (clean.length <= maxLength || maxLength <= 0) return clean ? [clean] : [];

  const sections: string[] = [];
  let rest = clean;
  const minLength = Math.floor(maxLength * 0.35);

  while (rest.length > maxLength) {
    const window = rest.slice(0, maxLength + 1);
    let cut = -1;
    // 1. Zeilenumbruch, 2. Satzende, 3. Leerzeichen
    const candidates = [
      () => window.lastIndexOf('\n'),
      () => {
        const re = /[.!?:;]["')]?(?=\s)/g;
        let last = -1;
        let m: RegExpExecArray | null;
        while ((m = re.exec(window)) !== null) last = m.index + m[0].length;
        return last;
      },
      () => window.lastIndexOf(' '),
    ];
    for (const find of candidates) {
      const idx = find();
      if (idx >= minLength) {
        cut = idx;
        break;
      }
    }
    if (cut < 0) cut = maxLength;
    sections.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) sections.push(rest);
  return sections.filter(Boolean);
}

/** Komplette Aufbereitung eines Rohtextes für eine Übung. */
export function prepareText(raw: string, options: TextOptions, layout: LayoutDef): string[] {
  const normalized = normalizeTypography(raw);
  const optioned = applyTextOptions(normalized, options);
  const { text } = removeUntypeable(optioned, layout);
  const cleaned = text.replace(/ {2,}/g, ' ').trim();
  if (!cleaned) return [];
  return options.splitSections ? splitIntoSections(cleaned, options.sectionLength) : [cleaned];
}
