/**
 * Tipp-Engine: reiner, unveränderlicher Zustand plus Übergangsfunktionen.
 *
 * Alle Funktionen sind frei von Seiteneffekten und bekommen die aktuelle Zeit
 * (`performance.now()`) als Parameter. Dadurch ist die Engine vollständig
 * testbar und unabhängig von React und vom DOM.
 *
 * Zeitmessung: Die Uhr startet mit dem ersten Anschlag. Pausen zwischen zwei
 * Anschlägen zählen höchstens bis `idleMs`, danach gilt die Übung als
 * pausiert. Bei Fokusverlust wird explizit pausiert; die Lücke bis zum
 * nächsten Anschlag zählt dann nicht.
 */

export type ErrorMode = 'correct' | 'continue';

export interface EngineConfig {
  /** `correct`: falsches Zeichen muss wiederholt werden. `continue`: weiterlaufen. */
  errorMode: ErrorMode;
  /** Ab dieser Lücke zwischen Anschlägen gilt die Übung als pausiert. */
  idleMs: number;
  /** Optionales Zeitlimit für die aktive Tippzeit. */
  timeLimitMs: number | null;
}

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  errorMode: 'correct',
  idleMs: 4000,
  timeLimitMs: null,
};

export type CharStatus = 'pending' | 'correct' | 'corrected' | 'wrong';

export interface KeyStat {
  /** Wie oft dieses Zeichen erwartet und ein Anschlag dafür gemacht wurde. */
  hits: number;
  errors: number;
  /** Summe der Anschlagzeiten in ms (nur fehlerfreie Erstversuche). */
  timeTotal: number;
  timeCount: number;
}

export type FinishReason = 'completed' | 'timeout';

export interface EngineState {
  readonly config: EngineConfig;
  readonly chars: readonly string[];
  readonly statuses: readonly CharStatus[];
  /** Im Weiterlaufen-Modus: tatsächlich getipptes falsches Zeichen. */
  readonly typed: readonly (string | null)[];
  /** An dieser Position wurde mindestens ein Fehler gemacht. */
  readonly errorAt: readonly boolean[];
  readonly position: number;
  /** Korrigieren-Modus: letzter Versuch an der aktuellen Position war falsch. */
  readonly currentError: boolean;
  readonly lastWrongChar: string | null;
  readonly keystrokes: number;
  readonly errors: number;
  readonly correctChars: number;
  readonly keyStats: Readonly<Record<string, KeyStat>>;
  readonly startedAt: number | null;
  readonly lastInputAt: number | null;
  readonly activeMs: number;
  readonly paused: boolean;
  readonly finished: boolean;
  readonly finishReason: FinishReason | null;
}

export interface InputResult {
  state: EngineState;
  /** Ergebnis des Anschlags für Rückmeldung (z. B. Ton). */
  outcome: 'correct' | 'error' | 'ignored';
}

/** Zerlegt einen Text in Zeichen (Unicode-sicher). */
export function splitChars(text: string): string[] {
  return Array.from(text);
}

export function createEngine(text: string, config: Partial<EngineConfig> = {}): EngineState {
  const chars = splitChars(text);
  return {
    config: { ...DEFAULT_ENGINE_CONFIG, ...config },
    chars,
    statuses: chars.map(() => 'pending'),
    typed: chars.map(() => null),
    errorAt: chars.map(() => false),
    position: 0,
    currentError: false,
    lastWrongChar: null,
    keystrokes: 0,
    errors: 0,
    correctChars: 0,
    keyStats: {},
    startedAt: null,
    lastInputAt: null,
    activeMs: 0,
    paused: false,
    finished: chars.length === 0,
    finishReason: chars.length === 0 ? 'completed' : null,
  };
}

/** Aktive Zeit bis `now`, inklusive der laufenden Lücke (gedeckelt auf idleMs). */
export function elapsedMs(state: EngineState, now: number): number {
  if (state.startedAt === null || state.lastInputAt === null) return state.activeMs;
  if (state.paused || state.finished) return state.activeMs;
  const gap = Math.max(0, now - state.lastInputAt);
  return state.activeMs + Math.min(gap, state.config.idleMs);
}

/** Ist die Übung gerade (durch Inaktivität oder explizit) pausiert? */
export function isIdle(state: EngineState, now: number): boolean {
  if (state.startedAt === null || state.finished) return false;
  if (state.paused) return true;
  return state.lastInputAt !== null && now - state.lastInputAt > state.config.idleMs;
}

function timeLimitReached(state: EngineState, now: number): boolean {
  const limit = state.config.timeLimitMs;
  return limit !== null && state.startedAt !== null && elapsedMs(state, now) >= limit;
}

function finishByTimeout(state: EngineState, now: number): EngineState {
  const limit = state.config.timeLimitMs ?? elapsedMs(state, now);
  return {
    ...state,
    activeMs: Math.min(elapsedMs(state, now), limit),
    lastInputAt: now,
    finished: true,
    finishReason: 'timeout',
  };
}

function bumpKeyStat(
  stats: Readonly<Record<string, KeyStat>>,
  char: string,
  error: boolean,
  time: number | null,
): Record<string, KeyStat> {
  const prev = stats[char] ?? { hits: 0, errors: 0, timeTotal: 0, timeCount: 0 };
  return {
    ...stats,
    [char]: {
      hits: prev.hits + 1,
      errors: prev.errors + (error ? 1 : 0),
      timeTotal: prev.timeTotal + (time ?? 0),
      timeCount: prev.timeCount + (time !== null ? 1 : 0),
    },
  };
}

function replaceAt<T>(arr: readonly T[], index: number, value: T): T[] {
  const copy = arr.slice();
  copy[index] = value;
  return copy;
}

/**
 * Verarbeitet ein getipptes Zeichen. Zeilenumbruch wird als `\n` übergeben.
 */
export function inputChar(state: EngineState, char: string, now: number): InputResult {
  if (state.finished) return { state, outcome: 'ignored' };
  if (timeLimitReached(state, now))
    return { state: finishByTimeout(state, now), outcome: 'ignored' };

  const expected = state.chars[state.position];
  if (expected === undefined) return { state, outcome: 'ignored' };

  // Zeitbuchhaltung
  const isFirst = state.startedAt === null;
  let gap: number | null = null;
  let activeMs = state.activeMs;
  if (!isFirst && state.lastInputAt !== null && !state.paused) {
    const raw = Math.max(0, now - state.lastInputAt);
    activeMs += Math.min(raw, state.config.idleMs);
    gap = raw <= state.config.idleMs ? raw : null;
  }

  const correct = char === expected;
  const firstAttempt = !state.currentError && !state.errorAt[state.position];
  // Anschlagzeit nur für fehlerfreie Erstversuche ohne Pause messen
  const keyTime = correct && firstAttempt ? gap : null;

  let next: EngineState = {
    ...state,
    startedAt: isFirst ? now : state.startedAt,
    lastInputAt: now,
    activeMs,
    paused: false,
    keystrokes: state.keystrokes + 1,
    keyStats: bumpKeyStat(state.keyStats, expected, !correct, keyTime),
  };

  if (correct) {
    const status: CharStatus = state.errorAt[state.position] ? 'corrected' : 'correct';
    next = {
      ...next,
      statuses: replaceAt(state.statuses, state.position, status),
      position: state.position + 1,
      currentError: false,
      lastWrongChar: null,
      correctChars: state.correctChars + 1,
    };
  } else if (state.config.errorMode === 'correct') {
    next = {
      ...next,
      errors: state.errors + 1,
      errorAt: replaceAt(state.errorAt, state.position, true),
      currentError: true,
      lastWrongChar: char,
    };
  } else {
    next = {
      ...next,
      errors: state.errors + 1,
      errorAt: replaceAt(state.errorAt, state.position, true),
      statuses: replaceAt(state.statuses, state.position, 'wrong'),
      typed: replaceAt(state.typed, state.position, char),
      position: state.position + 1,
      currentError: false,
      lastWrongChar: char,
    };
  }

  if (next.position >= next.chars.length) {
    next = { ...next, finished: true, finishReason: 'completed' };
  }
  return { state: next, outcome: correct ? 'correct' : 'error' };
}

/**
 * Rücktaste: Nur im Weiterlaufen-Modus erlaubt. Bereits gezählte Fehler
 * bleiben bestehen, die Position wird zurückgesetzt.
 */
export function inputBackspace(state: EngineState, now: number): EngineState {
  if (state.finished || state.config.errorMode !== 'continue' || state.position === 0) {
    return state;
  }
  const pos = state.position - 1;
  const prevStatus = state.statuses[pos];
  const wasCorrect = prevStatus === 'correct' || prevStatus === 'corrected';
  let activeMs = state.activeMs;
  if (state.lastInputAt !== null && !state.paused) {
    activeMs += Math.min(Math.max(0, now - state.lastInputAt), state.config.idleMs);
  }
  return {
    ...state,
    activeMs,
    lastInputAt: now,
    paused: false,
    position: pos,
    statuses: replaceAt(state.statuses, pos, 'pending'),
    typed: replaceAt(state.typed, pos, null),
    correctChars: state.correctChars - (wasCorrect ? 1 : 0),
    currentError: false,
  };
}

/** Explizites Pausieren (z. B. bei Fokusverlust). */
export function pause(state: EngineState, now: number): EngineState {
  if (state.paused || state.finished || state.startedAt === null) return state;
  return { ...state, activeMs: elapsedMs(state, now), paused: true, lastInputAt: now };
}

/** Regelmäßig aufrufen: beendet die Übung, wenn das Zeitlimit erreicht ist. */
export function tick(state: EngineState, now: number): EngineState {
  if (state.finished || state.paused) return state;
  return timeLimitReached(state, now) ? finishByTimeout(state, now) : state;
}

export interface Metrics {
  elapsedMs: number;
  /** Korrekte Anschläge pro Minute (netto). */
  cpm: number;
  /** Wörter pro Minute, 5 Zeichen = 1 Wort. */
  wpm: number;
  /** Anteil fehlerfreier Anschläge in Prozent. */
  accuracy: number;
  keystrokes: number;
  errors: number;
  correctChars: number;
  progress: number;
}

export function computeMetrics(state: EngineState, now: number): Metrics {
  const elapsed = elapsedMs(state, now);
  const minutes = elapsed / 60000;
  const cpm = minutes > 0 ? state.correctChars / minutes : 0;
  const accuracy =
    state.keystrokes > 0 ? ((state.keystrokes - state.errors) / state.keystrokes) * 100 : 100;
  return {
    elapsedMs: elapsed,
    cpm,
    wpm: cpm / 5,
    accuracy,
    keystrokes: state.keystrokes,
    errors: state.errors,
    correctChars: state.correctChars,
    progress: state.chars.length > 0 ? state.position / state.chars.length : 1,
  };
}

/** Normalisiert ein Wort für die Problemwort-Statistik. */
export function normalizeWord(word: string): string {
  return word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').toLocaleLowerCase('de-DE');
}

/** Wörter (normalisiert), in denen mindestens ein Fehler passiert ist. */
export function wordsWithErrors(state: EngineState): string[] {
  const result: string[] = [];
  let start = 0;
  const flush = (end: number) => {
    if (end <= start) return;
    let hadError = false;
    for (let i = start; i < end; i++) if (state.errorAt[i]) hadError = true;
    if (hadError) {
      const w = normalizeWord(state.chars.slice(start, end).join(''));
      if (w.length > 1) result.push(w);
    }
  };
  state.chars.forEach((c, i) => {
    if (/\s/.test(c)) {
      flush(i);
      start = i + 1;
    }
  });
  flush(state.chars.length);
  return result;
}
