import { describe, expect, it } from 'vitest';
import {
  computeMetrics,
  createEngine,
  elapsedMs,
  inputBackspace,
  inputChar,
  isIdle,
  pause,
  tick,
  wordsWithErrors,
  type EngineState,
} from './typingEngine';

/** Tippt eine Zeichenfolge im festen Abstand von `step` ms. */
function typeAll(state: EngineState, text: string, start = 0, step = 100): EngineState {
  let s = state;
  let t = start;
  for (const ch of Array.from(text)) {
    s = inputChar(s, ch, t).state;
    t += step;
  }
  return s;
}

describe('typingEngine – Grundverhalten', () => {
  it('startet beim ersten Anschlag und beendet am Textende', () => {
    let s = createEngine('abc');
    expect(s.startedAt).toBeNull();
    s = inputChar(s, 'a', 1000).state;
    expect(s.startedAt).toBe(1000);
    s = inputChar(s, 'b', 1200).state;
    s = inputChar(s, 'c', 1400).state;
    expect(s.finished).toBe(true);
    expect(s.finishReason).toBe('completed');
    expect(s.statuses).toEqual(['correct', 'correct', 'correct']);
  });

  it('ignoriert Eingaben nach dem Ende', () => {
    const s = typeAll(createEngine('a'), 'a');
    const r = inputChar(s, 'x', 5000);
    expect(r.outcome).toBe('ignored');
    expect(r.state).toBe(s);
  });

  it('leerer Text ist sofort beendet', () => {
    expect(createEngine('').finished).toBe(true);
  });
});

describe('typingEngine – Fehlerzählung', () => {
  it('Korrigieren-Modus: Fehler bleibt stehen, bis richtig getippt wird', () => {
    let s = createEngine('ab', { errorMode: 'correct' });
    let r = inputChar(s, 'x', 0);
    expect(r.outcome).toBe('error');
    s = r.state;
    expect(s.position).toBe(0);
    expect(s.currentError).toBe(true);
    expect(s.errors).toBe(1);
    s = inputChar(s, 'y', 100).state;
    expect(s.errors).toBe(2);
    r = inputChar(s, 'a', 200);
    expect(r.outcome).toBe('correct');
    s = r.state;
    expect(s.position).toBe(1);
    expect(s.statuses[0]).toBe('corrected');
    expect(s.currentError).toBe(false);
    s = inputChar(s, 'b', 300).state;
    expect(s.finished).toBe(true);
    expect(s.keystrokes).toBe(4);
    expect(s.correctChars).toBe(2);
    expect(s.keyStats['a']).toMatchObject({ hits: 3, errors: 2 });
  });

  it('Weiterlaufen-Modus: Fehler rückt vor und wird markiert', () => {
    let s = createEngine('abc', { errorMode: 'continue' });
    s = inputChar(s, 'a', 0).state;
    s = inputChar(s, 'x', 100).state;
    expect(s.position).toBe(2);
    expect(s.statuses[1]).toBe('wrong');
    expect(s.typed[1]).toBe('x');
    s = inputChar(s, 'c', 200).state;
    expect(s.finished).toBe(true);
    expect(s.errors).toBe(1);
    expect(s.correctChars).toBe(2);
  });

  it('Rücktaste funktioniert nur im Weiterlaufen-Modus, Fehler bleiben gezählt', () => {
    let s = createEngine('ab', { errorMode: 'continue' });
    s = inputChar(s, 'x', 0).state;
    s = inputBackspace(s, 100);
    expect(s.position).toBe(0);
    expect(s.statuses[0]).toBe('pending');
    expect(s.errors).toBe(1);
    s = inputChar(s, 'a', 200).state;
    expect(s.statuses[0]).toBe('corrected');

    let c = createEngine('ab', { errorMode: 'correct' });
    c = inputChar(c, 'a', 0).state;
    expect(inputBackspace(c, 100)).toBe(c);
  });

  it('Rücktaste über ein korrektes Zeichen verringert die korrekten Zeichen', () => {
    let s = createEngine('abc', { errorMode: 'continue' });
    s = inputChar(s, 'a', 0).state;
    s = inputChar(s, 'b', 100).state;
    expect(s.correctChars).toBe(2);
    s = inputBackspace(s, 200);
    expect(s.correctChars).toBe(1);
  });
});

describe('typingEngine – Kennzahlen', () => {
  it('berechnet Anschläge/min, WPM und Genauigkeit', () => {
    // 11 Zeichen, 100 ms Abstand → 10 Lücken = 1000 ms aktive Zeit
    const s = typeAll(createEngine('hallo welt!'), 'hallo welt!');
    const m = computeMetrics(s, 99999);
    expect(m.elapsedMs).toBe(1000);
    expect(m.cpm).toBeCloseTo(11 * 60, 5);
    expect(m.wpm).toBeCloseTo((11 * 60) / 5, 5);
    expect(m.accuracy).toBe(100);
  });

  it('Genauigkeit = fehlerfreie Anschläge / alle Anschläge', () => {
    let s = createEngine('aaaa');
    s = inputChar(s, 'a', 0).state;
    s = inputChar(s, 'b', 100).state; // Fehler
    s = inputChar(s, 'a', 200).state;
    s = inputChar(s, 'a', 300).state;
    s = inputChar(s, 'a', 400).state;
    const m = computeMetrics(s, 400);
    expect(m.keystrokes).toBe(5);
    expect(m.errors).toBe(1);
    expect(m.accuracy).toBeCloseTo(80, 5);
  });

  it('ohne Anschläge ist die Genauigkeit 100 und das Tempo 0', () => {
    const m = computeMetrics(createEngine('abc'), 1000);
    expect(m.accuracy).toBe(100);
    expect(m.cpm).toBe(0);
  });

  it('misst Anschlagzeit pro Zeichen nur für fehlerfreie Erstversuche', () => {
    let s = createEngine('ab');
    s = inputChar(s, 'a', 0).state; // erster Anschlag: keine Zeit
    s = inputChar(s, 'x', 300).state;
    s = inputChar(s, 'b', 500).state;
    expect(s.keyStats['a']).toMatchObject({ timeCount: 0 });
    expect(s.keyStats['b']).toMatchObject({ hits: 2, errors: 1, timeCount: 0 });

    let t = createEngine('ab');
    t = inputChar(t, 'a', 0).state;
    t = inputChar(t, 'b', 250).state;
    expect(t.keyStats['b']).toMatchObject({ timeTotal: 250, timeCount: 1 });
  });
});

describe('typingEngine – Zeit und Pausen', () => {
  it('Lücken über idleMs zählen nur bis idleMs', () => {
    let s = createEngine('abc', { idleMs: 1000 });
    s = inputChar(s, 'a', 0).state;
    s = inputChar(s, 'b', 10000).state;
    expect(s.activeMs).toBe(1000);
    expect(s.keyStats['b']?.timeCount).toBe(0);
  });

  it('erkennt Inaktivität und friert die Anzeige ein', () => {
    let s = createEngine('abc', { idleMs: 1000 });
    s = inputChar(s, 'a', 0).state;
    expect(isIdle(s, 500)).toBe(false);
    expect(isIdle(s, 1500)).toBe(true);
    expect(elapsedMs(s, 500)).toBe(500);
    expect(elapsedMs(s, 5000)).toBe(1000);
  });

  it('nach explizitem Pausieren zählt die Lücke bis zum nächsten Anschlag nicht', () => {
    let s = createEngine('abc', { idleMs: 5000 });
    s = inputChar(s, 'a', 0).state;
    s = pause(s, 300);
    expect(s.paused).toBe(true);
    expect(s.activeMs).toBe(300);
    expect(elapsedMs(s, 60000)).toBe(300);
    s = inputChar(s, 'b', 60000).state;
    expect(s.paused).toBe(false);
    expect(s.activeMs).toBe(300);
    s = inputChar(s, 'c', 60200).state;
    expect(s.activeMs).toBe(500);
  });

  it('Pausieren vor dem Start hat keine Wirkung', () => {
    const s = createEngine('abc');
    expect(pause(s, 100)).toBe(s);
  });

  it('beendet die Übung bei Erreichen des Zeitlimits', () => {
    let s = createEngine('abcdefgh', { timeLimitMs: 1000, idleMs: 5000 });
    s = inputChar(s, 'a', 0).state;
    s = inputChar(s, 'b', 600).state;
    expect(tick(s, 900).finished).toBe(false);
    const done = tick(s, 1200);
    expect(done.finished).toBe(true);
    expect(done.finishReason).toBe('timeout');
    expect(done.activeMs).toBe(1000);
    // Anschlag nach Ablauf wird nicht mehr gewertet
    const r = inputChar(s, 'c', 1300);
    expect(r.outcome).toBe('ignored');
    expect(r.state.finished).toBe(true);
    expect(r.state.position).toBe(2);
  });
});

describe('typingEngine – Sonderzeichen', () => {
  it('erkennt Umlaute, ß, Großbuchstaben und Satzzeichen', () => {
    const text = 'Äpfel, Öl & Übermaß: "süß?"';
    const s = typeAll(createEngine(text), text);
    expect(s.finished).toBe(true);
    expect(s.errors).toBe(0);
    expect(s.correctChars).toBe(Array.from(text).length);
  });

  it('unterscheidet Groß- und Kleinschreibung sowie ß/ss', () => {
    let s = createEngine('Aß');
    expect(inputChar(s, 'a', 0).outcome).toBe('error');
    s = inputChar(s, 'A', 0).state;
    expect(inputChar(s, 's', 100).outcome).toBe('error');
  });

  it('Zeilenumbruch wird als \\n erwartet', () => {
    let s = createEngine('a\nb');
    s = inputChar(s, 'a', 0).state;
    expect(inputChar(s, ' ', 100).outcome).toBe('error');
    s = inputChar(s, '\n', 100).state;
    s = inputChar(s, 'b', 200).state;
    expect(s.finished).toBe(true);
  });

  it('zählt zusammengesetzte Zeichen (é, AltGr-Zeichen) als ein Zeichen', () => {
    const text = 'Café @ 5 €';
    const s = typeAll(createEngine(text), text);
    expect(s.chars.length).toBe(10);
    expect(s.finished).toBe(true);
  });
});

describe('wordsWithErrors', () => {
  it('liefert normalisierte Wörter mit Fehlern', () => {
    let s = createEngine('Der Bär, der lief.');
    s = typeAll(s, 'Der B');
    s = inputChar(s, 'x', 1000).state; // Fehler bei ä
    s = typeAll(s, 'är, der li', 1100);
    s = inputChar(s, 'x', 3000).state; // Fehler bei e
    s = typeAll(s, 'ef.', 3100);
    expect(s.finished).toBe(true);
    expect(wordsWithErrors(s)).toEqual(['bär', 'lief']);
  });
});
