import { describe, expect, it } from 'vitest';
import { buildPractice, type PracticeContext } from './practice';
import { deQwertz } from './layouts/deQwertz';
import { seededRng } from './textGenerator';
import { DEFAULT_SETTINGS } from './types';

const ctx: PracticeContext = {
  library: [
    { id: 'l1', title: 'Lib', author: 'A', year: '1900', content: 'Satz eins. Satz zwei.' },
  ],
  customTexts: [
    { id: 'c1', title: 'Eigen', content: '„Hallo“ Welt 2026!', createdAt: '', updatedAt: '' },
  ],
  words: ['haus', 'öl', 'baum'],
  weakChars: ['ö'],
  textOptions: { ...DEFAULT_SETTINGS.textOptions, sectionLength: 12 },
  layout: deQwertz,
  rng: seededRng(1),
  labels: { random: 'Zufall', weakness: 'Schwächen' },
};

describe('buildPractice', () => {
  it('Bibliothekstext mit Abschnitten', () => {
    const r = buildPractice(
      { kind: 'library', textId: 'l1', length: { type: 'section' }, sectionIndex: 1 },
      ctx,
    );
    expect(r.ok && r.practice.sections).toEqual(['Satz eins.', 'Satz zwei.']);
    expect(r.ok && r.practice.text).toBe('Satz zwei.');
  });

  it('Zeitlimit: ganzer Text, Limit in ms', () => {
    const r = buildPractice(
      { kind: 'library', textId: 'l1', length: { type: 'time', minutes: 2 }, sectionIndex: 0 },
      ctx,
    );
    expect(r.ok && r.practice.text).toBe('Satz eins. Satz zwei.');
    expect(r.ok && r.practice.timeLimitMs).toBe(120000);
  });

  it('eigener Text wird normalisiert', () => {
    const r = buildPractice(
      { kind: 'custom', textId: 'c1', length: { type: 'section' }, sectionIndex: 0 },
      { ...ctx, textOptions: { ...ctx.textOptions, splitSections: false } },
    );
    expect(r.ok && r.practice.text).toBe('"Hallo" Welt 2026!');
  });

  it('Zufallswörter mit Wortanzahl', () => {
    const r = buildPractice(
      { kind: 'random', textId: null, length: { type: 'words', count: 10 }, sectionIndex: 0 },
      ctx,
    );
    expect(r.ok && r.practice.text.split(' ')).toHaveLength(10);
  });

  it('Schwächen üben merkt sich die Fokuszeichen', () => {
    const r = buildPractice(
      { kind: 'weakness', textId: null, length: { type: 'words', count: 10 }, sectionIndex: 0 },
      ctx,
    );
    expect(r.ok && r.practice.focusChars).toEqual(['ö']);
  });

  it('Fehler bei unbekanntem oder leerem Text', () => {
    expect(
      buildPractice(
        { kind: 'custom', textId: 'x', length: { type: 'section' }, sectionIndex: 0 },
        ctx,
      ),
    ).toEqual({ ok: false, error: 'textNotFound' });
    expect(
      buildPractice(
        { kind: 'custom', textId: 'c1', length: { type: 'section' }, sectionIndex: 0 },
        {
          ...ctx,
          customTexts: [{ id: 'c1', title: '', content: '😀', createdAt: '', updatedAt: '' }],
        },
      ),
    ).toEqual({ ok: false, error: 'emptyText' });
  });
});
