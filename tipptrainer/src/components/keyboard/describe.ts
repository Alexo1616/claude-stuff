import {
  fingerInfo,
  findKey,
  keysForChar,
  type Finger,
  type KeyDef,
  type LayoutDef,
} from '../../core/keyboardLayout';
import { t } from '../../i18n';

export function fingerLabel(finger: Finger): string {
  const info = fingerInfo(finger);
  const name = t.fingers[info.name];
  if (info.hand === 'both') return name;
  return t.fingers.fingerLabel(name, info.hand === 'left' ? t.fingers.left : t.fingers.right);
}

export function keyLabel(key: KeyDef): string {
  switch (key.role) {
    case 'space':
      return t.keys.space;
    case 'enter':
      return t.keys.enter;
    case 'shift':
      return key.code === 'ShiftLeft' ? t.keys.shiftLeft : t.keys.shiftRight;
    case 'altgr':
      return t.keys.altGr;
    case 'backspace':
      return t.keys.backspace;
    case 'tab':
      return t.keys.tab;
    case 'caps':
      return t.keys.caps;
    default:
      if (key.deadBase) return `${t.keys.deadKey} ${key.base ?? ''}`;
      return key.label ?? (key.base ?? key.code).toLocaleUpperCase('de-DE');
  }
}

/** Gut lesbare Beschreibung, z. B. „Umschalt rechts + A (Kleiner Finger links)". */
export function describeChar(layout: LayoutDef, char: string): string {
  const keys = keysForChar(layout, char);
  if (keys.length === 0) return t.keyboard.noKey;
  const steps: string[] = [];
  const maxStep = Math.max(...keys.map((k) => k.step));
  for (let step = 0; step <= maxStep; step++) {
    const parts = keys
      .filter((k) => k.step === step)
      .map((k) => {
        const def = findKey(layout, k.code);
        const label = def ? keyLabel(def) : k.code;
        return `${label} (${fingerLabel(k.finger)})`;
      });
    steps.push(parts.join(' + '));
  }
  return steps.join(`, ${t.keys.then} `);
}

/** Anzeige eines Zeichens im Text (Leerzeichen und Umbruch sichtbar). */
export function visibleChar(char: string): string {
  if (char === ' ') return '␣';
  if (char === '\n') return '↵';
  return char;
}
