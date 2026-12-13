/**
 * Datenmodell für Tastaturlayouts.
 *
 * Ein Layout beschreibt die physischen Tasten (über `KeyboardEvent.code`),
 * welcher Finger sie bedient und welche Zeichen sie in den Ebenen
 * Grundstellung / Shift / AltGr erzeugen. Daraus wird eine Zuordnung
 * Zeichen → Tastenfolge abgeleitet, die die virtuelle Tastatur, die Heatmap
 * und der Schwächen-Generator verwenden. Die Tipp-Engine selbst ist
 * layoutunabhängig, sie vergleicht nur Zeichen.
 */

export type Hand = 'left' | 'right';
export type FingerName = 'pinky' | 'ring' | 'middle' | 'index' | 'thumb';
/** `thumbs` = Taste wird mit einem beliebigen Daumen bedient (Leertaste). */
export type Finger = `${Hand}-${FingerName}` | 'thumbs';

export type KeyRole =
  'char' | 'shift' | 'altgr' | 'space' | 'enter' | 'backspace' | 'tab' | 'caps' | 'control';

export interface KeyDef {
  /** `KeyboardEvent.code`, z. B. `KeyA`. Mehrere Einträge dürfen dieselbe Taste darstellen (ISO-Enter). */
  code: string;
  role: KeyRole;
  finger: Finger;
  /** Breite in Tasteneinheiten, Standard 1. */
  width?: number;
  /** Beschriftung für Nicht-Zeichen-Tasten. */
  label?: string;
  base?: string;
  shift?: string;
  altGr?: string;
  /** Grund- bzw. Shift-Ebene ist eine tote Taste (Akzent wird mit nächster Taste kombiniert). */
  deadBase?: boolean;
  deadShift?: boolean;
  /** Nur Darstellung: zweiter Teil einer mehrzeiligen Taste. */
  continuation?: boolean;
  /** Tastenmarkierung für die Grundstellung (F, J). */
  homing?: boolean;
}

export interface LayoutDef {
  id: string;
  name: string;
  rows: KeyDef[][];
  /** Tasten der Grundreihe (für Erklärungen und spätere Lektionen). */
  homeRow: string[];
  /**
   * Zusammengesetzte Zeichen über tote Tasten, z. B. `é` = `´` gefolgt von `e`.
   * Schlüssel: Ergebniszeichen, Wert: [totes Zeichen, Grundzeichen].
   */
  compositions?: Record<string, [string, string]>;
}

export interface KeyStroke {
  code: string;
  shift: boolean;
  altGr: boolean;
}

/** Eine Anleitung, wie ein Zeichen getippt wird. */
export interface CharHint {
  char: string;
  /** Folge von Anschlägen (meist 1, bei toten Tasten 2). */
  strokes: KeyStroke[];
}

export interface FingerInfo {
  hand: Hand | 'both';
  name: FingerName;
}

export function fingerInfo(finger: Finger): FingerInfo {
  if (finger === 'thumbs') return { hand: 'both', name: 'thumb' };
  const [hand, name] = finger.split('-') as [Hand, FingerName];
  return { hand, name };
}

export function fingerHand(finger: Finger): Hand | 'both' {
  return fingerInfo(finger).hand;
}

export function allKeys(layout: LayoutDef): KeyDef[] {
  return layout.rows.flat();
}

/** Liefert die erste (nicht fortgesetzte) Taste mit dem gegebenen Code. */
export function findKey(layout: LayoutDef, code: string): KeyDef | undefined {
  return allKeys(layout).find((k) => k.code === code && !k.continuation);
}

const charMapCache = new WeakMap<LayoutDef, Map<string, KeyStroke[]>>();

/**
 * Erzeugt die Zuordnung Zeichen → Tastenfolge. Direkt erzeugbare Zeichen haben
 * Vorrang vor zusammengesetzten (dead key) Varianten, die Grundebene hat Vorrang
 * vor Shift und AltGr.
 */
export function buildCharMap(layout: LayoutDef): Map<string, KeyStroke[]> {
  const cached = charMapCache.get(layout);
  if (cached) return cached;

  const map = new Map<string, KeyStroke[]>();
  const deadStrokes = new Map<string, KeyStroke>();
  const add = (ch: string, strokes: KeyStroke[]) => {
    if (!map.has(ch)) map.set(ch, strokes);
  };

  const keys = allKeys(layout).filter((k) => !k.continuation);
  const levels: { prop: 'base' | 'shift' | 'altGr'; shift: boolean; altGr: boolean }[] = [
    { prop: 'base', shift: false, altGr: false },
    { prop: 'shift', shift: true, altGr: false },
    { prop: 'altGr', shift: false, altGr: true },
  ];

  for (const level of levels) {
    for (const key of keys) {
      const ch = key[level.prop];
      if (!ch) continue;
      const stroke: KeyStroke = { code: key.code, shift: level.shift, altGr: level.altGr };
      const isDead =
        (level.prop === 'base' && key.deadBase) || (level.prop === 'shift' && key.deadShift);
      if (isDead) {
        deadStrokes.set(ch, stroke);
      } else {
        add(ch, [stroke]);
      }
    }
  }

  const space = keys.find((k) => k.role === 'space');
  const enter = keys.find((k) => k.role === 'enter');
  if (space) add(' ', [{ code: space.code, shift: false, altGr: false }]);
  if (enter) add('\n', [{ code: enter.code, shift: false, altGr: false }]);

  // Tote Taste allein: Akzent + Leertaste
  if (space) {
    for (const [ch, stroke] of deadStrokes) {
      add(ch, [stroke, { code: space.code, shift: false, altGr: false }]);
    }
  }

  for (const [result, [dead, baseChar]] of Object.entries(layout.compositions ?? {})) {
    const deadStroke = deadStrokes.get(dead);
    const baseStrokes = map.get(baseChar);
    if (deadStroke && baseStrokes && baseStrokes.length === 1) {
      add(result, [deadStroke, ...baseStrokes]);
    }
  }

  charMapCache.set(layout, map);
  return map;
}

export function getCharHint(layout: LayoutDef, char: string): CharHint | null {
  const strokes = buildCharMap(layout).get(char);
  return strokes ? { char, strokes } : null;
}

export function canType(layout: LayoutDef, char: string): boolean {
  return buildCharMap(layout).has(char);
}

/** Shift-Taste der Gegenhand für eine Zeichentaste. */
export function shiftKeyFor(layout: LayoutDef, code: string): KeyDef | undefined {
  const key = findKey(layout, code);
  const shifts = allKeys(layout).filter((k) => k.role === 'shift' && !k.continuation);
  if (!key || shifts.length === 0) return shifts[0];
  const hand = fingerHand(key.finger);
  const wanted: Hand = hand === 'left' ? 'right' : 'left';
  return shifts.find((s) => fingerHand(s.finger) === wanted) ?? shifts[0];
}

export function altGrKey(layout: LayoutDef): KeyDef | undefined {
  return allKeys(layout).find((k) => k.role === 'altgr');
}

export interface PressedKey {
  code: string;
  finger: Finger;
  /** 0 = erster Anschlag, 1 = zweiter (bei toten Tasten). */
  step: number;
  modifier: boolean;
}

/**
 * Alle Tasten (inkl. Modifier), die für ein Zeichen gedrückt werden müssen,
 * in Anschlagsreihenfolge. Grundlage für die Hervorhebung.
 */
export function keysForChar(layout: LayoutDef, char: string): PressedKey[] {
  const hint = getCharHint(layout, char);
  if (!hint) return [];
  const result: PressedKey[] = [];
  hint.strokes.forEach((stroke, step) => {
    const key = findKey(layout, stroke.code);
    if (!key) return;
    if (stroke.shift) {
      const shift = shiftKeyFor(layout, stroke.code);
      if (shift) result.push({ code: shift.code, finger: shift.finger, step, modifier: true });
    }
    if (stroke.altGr) {
      const alt = altGrKey(layout);
      if (alt) result.push({ code: alt.code, finger: alt.finger, step, modifier: true });
    }
    result.push({ code: key.code, finger: key.finger, step, modifier: false });
  });
  return result;
}

/** Physische Taste (Hauptanschlag) für ein Zeichen, z. B. für die Heatmap. */
export function primaryKeyCode(layout: LayoutDef, char: string): string | null {
  const hint = getCharHint(layout, char);
  if (!hint) return null;
  const last = hint.strokes[hint.strokes.length - 1];
  return last ? last.code : null;
}

/** Anzeigename einer Taste (für Listen): Grundzeichen in Großschreibung oder Label. */
export function keyDisplayName(layout: LayoutDef, code: string): string {
  const key = findKey(layout, code);
  if (!key) return code;
  if (key.label) return key.label;
  const base = key.base ?? '';
  return base.toLocaleUpperCase('de-DE') === 'SS' ? base : base.toLocaleUpperCase('de-DE');
}
