/**
 * Erzeugt Übungstexte: Zufallswörter und gezielte Übungen für Problemtasten.
 */

export type Rng = () => number;

/** Deterministischer Zufallsgenerator (mulberry32) für reproduzierbare Tests. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(list: readonly T[], rng: Rng): T {
  const item = list[Math.floor(rng() * list.length)];
  if (item === undefined) throw new Error('Leere Liste');
  return item;
}

/** `count` zufällige Wörter, ohne direkte Wiederholung. */
export function randomWords(
  words: readonly string[],
  count: number,
  rng: Rng = Math.random,
): string {
  if (words.length === 0 || count <= 0) return '';
  const result: string[] = [];
  while (result.length < count) {
    const w = pick(words, rng);
    if (words.length > 1 && w === result[result.length - 1]) continue;
    result.push(w);
  }
  return result.join(' ');
}

/** Anzahl der Vorkommen schwacher Zeichen in einem Wort (Groß/klein egal). */
export function weaknessScore(word: string, weak: readonly string[]): number {
  const lower = word.toLocaleLowerCase('de-DE');
  let score = 0;
  for (const ch of lower) if (weak.includes(ch)) score++;
  return score;
}

/**
 * Übungstext für Problemtasten: überwiegend echte Wörter, die die schwachen
 * Zeichen enthalten, dazwischen kurze Buchstabenfolgen (z. B. „äöä").
 */
export function weaknessText(
  words: readonly string[],
  weak: readonly string[],
  count: number,
  rng: Rng = Math.random,
): string {
  const weakLower = weak.map((c) => c.toLocaleLowerCase('de-DE')).filter(Boolean);
  if (weakLower.length === 0) return randomWords(words, count, rng);

  // Gewichtete Liste: Wörter mit mehr Treffern erscheinen häufiger
  const weighted: string[] = [];
  for (const w of words) {
    const score = weaknessScore(w, weakLower);
    for (let i = 0; i < score; i++) weighted.push(w);
  }

  const result: string[] = [];
  while (result.length < count) {
    const r = rng();
    if (r < 0.2 || weighted.length === 0) {
      // Drill: 3 bis 4 Zeichen aus schwachen Zeichen und Grundreihe
      const pool = [...weakLower, ...weakLower, 'a', 's', 'd', 'f', 'j', 'k', 'l', 'e', 'n'];
      const len = 3 + Math.floor(rng() * 2);
      let drill = '';
      for (let i = 0; i < len; i++) drill += pick(pool, rng);
      result.push(drill);
    } else {
      const w = pick(weighted, rng);
      if (w !== result[result.length - 1]) result.push(w);
    }
  }
  return result.join(' ');
}
