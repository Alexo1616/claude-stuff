import { describe, expect, it } from 'vitest';
import {
  aggregateByKeyCode,
  aggregateCharStats,
  averageOfLast,
  bestValues,
  buildSessionRecord,
  compareSessions,
  filterByPeriod,
  keyMetrics,
  problemKeys,
  problemWords,
  progressSeries,
  streakDays,
  totalPracticeMs,
  weakChars,
} from './stats';
import { createEngine, inputChar } from './typingEngine';
import { deQwertz } from './layouts/deQwertz';
import type { SessionRecord } from './types';

function session(partial: Partial<SessionRecord>): SessionRecord {
  return {
    id: Math.random().toString(36),
    date: '2026-12-01T10:00:00.000Z',
    durationMs: 60000,
    source: 'custom',
    textId: null,
    title: 'Test',
    layoutId: 'de-qwertz',
    errorMode: 'correct',
    finishReason: 'completed',
    chars: 100,
    keystrokes: 105,
    errors: 5,
    cpm: 200,
    wpm: 40,
    accuracy: 95,
    keyStats: {},
    errorWords: [],
    ...partial,
  };
}

const local = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).toISOString();

describe('stats – Kennzahlen', () => {
  const sessions = [
    session({ date: local(2026, 12, 1), wpm: 30, cpm: 150, accuracy: 90, durationMs: 1000 }),
    session({ date: local(2026, 12, 2), wpm: 50, cpm: 250, accuracy: 92, durationMs: 2000 }),
    session({ date: local(2026, 12, 3), wpm: 40, cpm: 200, accuracy: 98, durationMs: 3000 }),
  ];

  it('Bestwerte', () => {
    expect(bestValues(sessions)).toEqual({ wpm: 50, cpm: 250, accuracy: 98 });
    expect(bestValues([])).toBeNull();
  });

  it('Durchschnitt der letzten n Übungen', () => {
    expect(averageOfLast(sessions, 2)).toEqual({ wpm: 45, cpm: 225, accuracy: 95, count: 2 });
    expect(averageOfLast(sessions, 10)?.count).toBe(3);
    expect(averageOfLast([], 10)).toBeNull();
  });

  it('Gesamtübungszeit', () => {
    expect(totalPracticeMs(sessions)).toBe(6000);
  });

  it('Zeitraumfilter', () => {
    const now = new Date(2026, 11, 3, 18);
    expect(filterByPeriod(sessions, 1, now)).toHaveLength(1);
    expect(filterByPeriod(sessions, 2, now)).toHaveLength(2);
    expect(filterByPeriod(sessions, null, now)).toHaveLength(3);
  });

  it('Verlauf als Tagesdurchschnitt', () => {
    const series = progressSeries([
      ...sessions,
      session({ date: local(2026, 12, 3, 15), wpm: 60, cpm: 300, accuracy: 96 }),
    ]);
    expect(series).toHaveLength(3);
    expect(series[2]).toMatchObject({ day: '2026-12-03', wpm: 50, accuracy: 97, sessions: 2 });
    expect(series[0]?.label).toBe('01.12.26');
  });

  it('Vergleich mit vorheriger Übung', () => {
    expect(compareSessions(sessions[2]!, sessions[1])).toEqual({ wpm: -10, cpm: -50, accuracy: 6 });
    expect(compareSessions(sessions[0]!, undefined)).toBeNull();
  });
});

describe('stats – Tage in Folge', () => {
  const days = (...d: number[]) => d.map((x) => session({ date: local(2026, 12, x) }));

  it('zählt aufeinanderfolgende Tage bis heute', () => {
    expect(streakDays(days(1, 2, 3), new Date(2026, 11, 3, 20))).toBe(3);
  });

  it('heute noch nicht geübt: Serie ab gestern', () => {
    expect(streakDays(days(1, 2), new Date(2026, 11, 3, 8))).toBe(2);
  });

  it('Lücke beendet die Serie', () => {
    expect(streakDays(days(1, 3), new Date(2026, 11, 3))).toBe(1);
    expect(streakDays(days(1), new Date(2026, 11, 5))).toBe(0);
  });

  it('mehrere Übungen am selben Tag zählen einmal', () => {
    expect(streakDays(days(3, 3, 3), new Date(2026, 11, 3))).toBe(1);
  });
});

describe('stats – Tasten und Wörter', () => {
  const s1 = session({
    keyStats: {
      a: { hits: 10, errors: 1, timeTotal: 1500, timeCount: 9 },
      A: { hits: 2, errors: 1, timeTotal: 300, timeCount: 1 },
      ö: { hits: 6, errors: 3, timeTotal: 1200, timeCount: 3 },
      e: { hits: 20, errors: 0, timeTotal: 3000, timeCount: 20 },
      ' ': { hits: 20, errors: 4, timeTotal: 2000, timeCount: 16 },
    },
    errorWords: ['öl', 'haus'],
  });
  const s2 = session({ errorWords: ['öl'] });

  it('fasst Zeichen pro Taste zusammen', () => {
    const byCode = aggregateByKeyCode(aggregateCharStats([s1, s2]), deQwertz);
    expect(byCode['KeyA']).toEqual({ hits: 12, errors: 2, timeTotal: 1800, timeCount: 10 });
    expect(byCode['Semicolon']?.errors).toBe(3);
  });

  it('Kennzahlen pro Taste', () => {
    const metrics = keyMetrics(aggregateByKeyCode(s1.keyStats, deQwertz), deQwertz);
    const a = metrics.find((m) => m.code === 'KeyA');
    expect(a?.errorRate).toBeCloseTo(2 / 12, 5);
    expect(a?.avgTime).toBeCloseTo(180, 5);
    expect(a?.label).toBe('A');
  });

  it('Problemtasten nach Fehlerquote, ohne Leertaste', () => {
    const metrics = keyMetrics(aggregateByKeyCode(s1.keyStats, deQwertz), deQwertz);
    const problems = problemKeys(metrics, { minHits: 5 });
    expect(problems.map((p) => p.code)).toEqual(['Semicolon', 'KeyA']);
  });

  it('schwache Zeichen für den Übungsgenerator', () => {
    expect(weakChars([s1], deQwertz)).toEqual(['ö', 'a']);
  });

  it('Problemwörter nach Häufigkeit', () => {
    expect(problemWords([s1, s2])).toEqual([
      { word: 'öl', count: 2 },
      { word: 'haus', count: 1 },
    ]);
  });
});

describe('stats – Datensatz', () => {
  it('buildSessionRecord übernimmt Kennzahlen der Engine', () => {
    let s = createEngine('ab cd');
    let t = 0;
    for (const ch of 'ab xcd') {
      s = inputChar(s, ch, t).state;
      t += 200;
    }
    const rec = buildSessionRecord(
      s,
      {
        id: 'x',
        date: new Date('2026-12-13T10:00:00Z'),
        source: 'custom',
        textId: 't1',
        title: 'T',
        layoutId: 'de-qwertz',
      },
      t,
    );
    expect(rec).toMatchObject({
      id: 'x',
      chars: 5,
      keystrokes: 6,
      errors: 1,
      durationMs: 1000,
      cpm: 300,
      wpm: 60,
      accuracy: 83.3,
      finishReason: 'completed',
      errorWords: ['cd'],
    });
  });
});

describe('stats – Schwelle für Problemtasten', () => {
  it('ignoriert Tasten mit sehr niedriger Fehlerquote', () => {
    const metrics = [
      { code: 'KeyO', label: 'O', hits: 500, errors: 1, errorRate: 0.002, avgTime: 180 },
      { code: 'KeyY', label: 'Y', hits: 50, errors: 5, errorRate: 0.1, avgTime: 190 },
    ];
    expect(problemKeys(metrics).map((m) => m.code)).toEqual(['KeyY']);
  });

  it('nimmt deutlich langsamere Tasten auch ohne Fehler auf', () => {
    const metrics = [
      { code: 'KeyA', label: 'A', hits: 50, errors: 0, errorRate: 0, avgTime: 150 },
      { code: 'KeyS', label: 'S', hits: 50, errors: 0, errorRate: 0, avgTime: 150 },
      { code: 'KeyQ', label: 'Q', hits: 50, errors: 0, errorRate: 0, avgTime: 400 },
    ];
    expect(problemKeys(metrics).map((m) => m.code)).toEqual(['KeyQ']);
  });
});
