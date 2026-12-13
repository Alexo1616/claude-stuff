/**
 * Auswertungen über gespeicherte Übungen. Reine Funktionen ohne Seiteneffekte.
 */
import { keyDisplayName, primaryKeyCode, type LayoutDef } from './keyboardLayout';
import type { SessionRecord } from './types';
import { computeMetrics, wordsWithErrors, type EngineState, type KeyStat } from './typingEngine';

const DAY_MS = 24 * 60 * 60 * 1000;

export function emptyKeyStat(): KeyStat {
  return { hits: 0, errors: 0, timeTotal: 0, timeCount: 0 };
}

export function mergeKeyStats(
  target: Record<string, KeyStat>,
  source: Record<string, KeyStat>,
  mapKey: (k: string) => string | null = (k) => k,
): Record<string, KeyStat> {
  const result: Record<string, KeyStat> = { ...target };
  for (const [k, s] of Object.entries(source)) {
    const key = mapKey(k);
    if (key === null) continue;
    const prev = result[key] ?? emptyKeyStat();
    result[key] = {
      hits: prev.hits + s.hits,
      errors: prev.errors + s.errors,
      timeTotal: prev.timeTotal + s.timeTotal,
      timeCount: prev.timeCount + s.timeCount,
    };
  }
  return result;
}

export interface SessionMeta {
  id: string;
  date: Date;
  source: SessionRecord['source'];
  textId: string | null;
  title: string;
  layoutId: string;
}

/** Erzeugt den speicherbaren Datensatz einer beendeten Übung. */
export function buildSessionRecord(
  state: EngineState,
  meta: SessionMeta,
  now: number,
): SessionRecord {
  const m = computeMetrics(state, now);
  return {
    id: meta.id,
    date: meta.date.toISOString(),
    durationMs: Math.round(m.elapsedMs),
    source: meta.source,
    textId: meta.textId,
    title: meta.title,
    layoutId: meta.layoutId,
    errorMode: state.config.errorMode,
    finishReason: state.finishReason ?? 'completed',
    chars: state.position,
    keystrokes: m.keystrokes,
    errors: m.errors,
    cpm: round1(m.cpm),
    wpm: round1(m.wpm),
    accuracy: round1(m.accuracy),
    keyStats: state.keyStats as Record<string, KeyStat>,
    errorWords: wordsWithErrors(state),
  };
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function sortByDate(sessions: SessionRecord[]): SessionRecord[] {
  return sessions.slice().sort((a, b) => a.date.localeCompare(b.date));
}

/** Übungen der letzten `days` Tage (null = alle). */
export function filterByPeriod(
  sessions: SessionRecord[],
  days: number | null,
  now: Date,
): SessionRecord[] {
  if (days === null) return sessions;
  const from = startOfDay(now).getTime() - (days - 1) * DAY_MS;
  return sessions.filter((s) => new Date(s.date).getTime() >= from);
}

export interface Bests {
  wpm: number;
  cpm: number;
  accuracy: number;
}

export function bestValues(sessions: SessionRecord[]): Bests | null {
  if (sessions.length === 0) return null;
  return {
    wpm: Math.max(...sessions.map((s) => s.wpm)),
    cpm: Math.max(...sessions.map((s) => s.cpm)),
    accuracy: Math.max(...sessions.map((s) => s.accuracy)),
  };
}

export interface Averages {
  wpm: number;
  cpm: number;
  accuracy: number;
  count: number;
}

/** Durchschnitt der letzten `n` Übungen (nach Datum). */
export function averageOfLast(sessions: SessionRecord[], n: number): Averages | null {
  const last = sortByDate(sessions).slice(-n);
  if (last.length === 0) return null;
  const avg = (f: (s: SessionRecord) => number) =>
    round1(last.reduce((sum, s) => sum + f(s), 0) / last.length);
  return {
    wpm: avg((s) => s.wpm),
    cpm: avg((s) => s.cpm),
    accuracy: avg((s) => s.accuracy),
    count: last.length,
  };
}

export function totalPracticeMs(sessions: SessionRecord[]): number {
  return sessions.reduce((sum, s) => sum + s.durationMs, 0);
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Lokaler Tagesschlüssel YYYY-MM-DD. */
export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Tage in Folge mit mindestens einer Übung. Zählt ab heute; wurde heute noch
 * nicht geübt, ab gestern (die Serie ist dann noch nicht gerissen).
 */
export function streakDays(sessions: SessionRecord[], today: Date): number {
  const days = new Set(sessions.map((s) => dayKey(new Date(s.date))));
  const cursor = startOfDay(today);
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export interface ProgressPoint {
  day: string;
  label: string;
  wpm: number;
  cpm: number;
  accuracy: number;
  sessions: number;
}

/** Tagesdurchschnitte für das Verlaufsdiagramm. */
export function progressSeries(sessions: SessionRecord[]): ProgressPoint[] {
  const groups = new Map<string, SessionRecord[]>();
  for (const s of sortByDate(sessions)) {
    const key = dayKey(new Date(s.date));
    const list = groups.get(key) ?? [];
    list.push(s);
    groups.set(key, list);
  }
  return Array.from(groups.entries()).map(([day, list]) => {
    const avg = (f: (s: SessionRecord) => number) =>
      round1(list.reduce((sum, s) => sum + f(s), 0) / list.length);
    const [y, m, d] = day.split('-');
    return {
      day,
      label: `${d}.${m}.${y?.slice(2)}`,
      wpm: avg((s) => s.wpm),
      cpm: avg((s) => s.cpm),
      accuracy: avg((s) => s.accuracy),
      sessions: list.length,
    };
  });
}

/** Summiert die Zeichenstatistik über mehrere Übungen. */
export function aggregateCharStats(sessions: SessionRecord[]): Record<string, KeyStat> {
  return sessions.reduce<Record<string, KeyStat>>((acc, s) => mergeKeyStats(acc, s.keyStats), {});
}

/** Fasst Zeichenstatistik pro physischer Taste zusammen (a und A → KeyA). */
export function aggregateByKeyCode(
  charStats: Record<string, KeyStat>,
  layout: LayoutDef,
): Record<string, KeyStat> {
  return mergeKeyStats({}, charStats, (ch) => primaryKeyCode(layout, ch));
}

export interface KeyMetric {
  code: string;
  label: string;
  hits: number;
  errors: number;
  errorRate: number;
  /** Durchschnittliche Anschlagzeit in ms oder null. */
  avgTime: number | null;
}

export function keyMetrics(byCode: Record<string, KeyStat>, layout: LayoutDef): KeyMetric[] {
  return Object.entries(byCode).map(([code, s]) => ({
    code,
    label: keyDisplayName(layout, code),
    hits: s.hits,
    errors: s.errors,
    errorRate: s.hits > 0 ? s.errors / s.hits : 0,
    avgTime: s.timeCount > 0 ? s.timeTotal / s.timeCount : null,
  }));
}

/**
 * Problemtasten: Tasten mit genügend Anschlägen und mindestens `minErrorRate`
 * Fehlerquote (oder deutlich langsamer als der Schnitt), sortiert nach einem Wert aus
 * Fehlerquote und relativer Langsamkeit (eine doppelt so langsame Taste
 * zählt wie 10 % Fehlerquote).
 */
export function problemKeys(
  metrics: KeyMetric[],
  {
    minHits = 5,
    limit = 8,
    minErrorRate = 0.03,
  }: { minHits?: number; limit?: number; minErrorRate?: number } = {},
): KeyMetric[] {
  const eligible = metrics.filter((m) => m.hits >= minHits && m.code !== 'Space');
  const times = eligible.map((m) => m.avgTime).filter((t): t is number => t !== null);
  const meanTime = times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0;
  const score = (m: KeyMetric) => {
    const slowness = meanTime > 0 && m.avgTime !== null ? m.avgTime / meanTime - 1 : 0;
    return m.errorRate + 0.1 * Math.max(0, slowness);
  };
  return eligible
    .filter(
      (m) => m.errorRate >= minErrorRate || (meanTime > 0 && (m.avgTime ?? 0) > meanTime * 1.25),
    )
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit);
}

export interface WordCount {
  word: string;
  count: number;
}

export function problemWords(sessions: SessionRecord[], limit = 10): WordCount[] {
  const counts = new Map<string, number>();
  for (const s of sessions) {
    for (const w of s.errorWords) counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word, 'de'))
    .slice(0, limit);
}

export interface Comparison {
  wpm: number;
  cpm: number;
  accuracy: number;
}

/** Differenz der aktuellen zur vorherigen Übung. */
export function compareSessions(
  current: SessionRecord,
  previous: SessionRecord | null | undefined,
): Comparison | null {
  if (!previous) return null;
  return {
    wpm: round1(current.wpm - previous.wpm),
    cpm: round1(current.cpm - previous.cpm),
    accuracy: round1(current.accuracy - previous.accuracy),
  };
}

/** Basiszeichen der Problemtasten, z. B. für den Modus „Schwächen üben". */
export function weakChars(sessions: SessionRecord[], layout: LayoutDef, limit = 6): string[] {
  const byCode = aggregateByKeyCode(aggregateCharStats(sessions), layout);
  const keys = problemKeys(keyMetrics(byCode, layout), { minHits: 3, limit });
  const result: string[] = [];
  for (const k of keys) {
    const def = layout.rows.flat().find((d) => d.code === k.code);
    if (def?.base && /\p{L}/u.test(def.base)) result.push(def.base);
  }
  return result;
}
