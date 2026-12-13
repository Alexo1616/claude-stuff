import { describe, expect, it } from 'vitest';
import { randomWords, seededRng, weaknessScore, weaknessText } from './textGenerator';

const WORDS = ['haus', 'baum', 'öl', 'süß', 'käse', 'tag'];

describe('textGenerator', () => {
  it('erzeugt die gewünschte Wortzahl reproduzierbar', () => {
    const a = randomWords(WORDS, 20, seededRng(1));
    const b = randomWords(WORDS, 20, seededRng(1));
    expect(a).toBe(b);
    expect(a.split(' ')).toHaveLength(20);
  });

  it('wiederholt kein Wort direkt hintereinander', () => {
    const words = randomWords(WORDS, 200, seededRng(7)).split(' ');
    for (let i = 1; i < words.length; i++) expect(words[i]).not.toBe(words[i - 1]);
  });

  it('weaknessScore zählt schwache Zeichen', () => {
    expect(weaknessScore('Käsekuchen', ['ä', 'k'])).toBe(3);
  });

  it('Schwächen-Text enthält die schwachen Zeichen häufig', () => {
    const text = weaknessText(WORDS, ['ö', 'ß'], 50, seededRng(3));
    const tokens = text.split(' ');
    expect(tokens).toHaveLength(50);
    const hits = tokens.filter((t) => /[öß]/.test(t)).length;
    expect(hits / tokens.length).toBeGreaterThan(0.6);
  });
});
