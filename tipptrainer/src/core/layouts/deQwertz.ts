import type { KeyDef, LayoutDef } from '../keyboardLayout';

/**
 * Deutsches QWERTZ-Layout (ISO, T1 nach DIN 2137).
 * Fingerzuordnung nach dem klassischen Zehnfingersystem.
 */

const k = (
  code: string,
  finger: KeyDef['finger'],
  base: string,
  shift?: string,
  altGr?: string,
  extra: Partial<KeyDef> = {},
): KeyDef => ({ code, role: 'char', finger, base, shift, altGr, ...extra });

const numberRow: KeyDef[] = [
  k('Backquote', 'left-pinky', '^', '°', undefined, { deadBase: true }),
  k('Digit1', 'left-pinky', '1', '!'),
  k('Digit2', 'left-ring', '2', '"', '²'),
  k('Digit3', 'left-middle', '3', '§', '³'),
  k('Digit4', 'left-index', '4', '$'),
  k('Digit5', 'left-index', '5', '%'),
  k('Digit6', 'left-index', '6', '&'),
  k('Digit7', 'right-index', '7', '/', '{'),
  k('Digit8', 'right-middle', '8', '(', '['),
  k('Digit9', 'right-ring', '9', ')', ']'),
  k('Digit0', 'right-pinky', '0', '=', '}'),
  k('Minus', 'right-pinky', 'ß', '?', '\\'),
  k('Equal', 'right-pinky', '´', '`', undefined, { deadBase: true, deadShift: true }),
  { code: 'Backspace', role: 'backspace', finger: 'right-pinky', width: 2, label: '⌫' },
];

const topRow: KeyDef[] = [
  { code: 'Tab', role: 'tab', finger: 'left-pinky', width: 1.5, label: 'Tab' },
  k('KeyQ', 'left-pinky', 'q', 'Q', '@'),
  k('KeyW', 'left-ring', 'w', 'W'),
  k('KeyE', 'left-middle', 'e', 'E', '€'),
  k('KeyR', 'left-index', 'r', 'R'),
  k('KeyT', 'left-index', 't', 'T'),
  k('KeyY', 'right-index', 'z', 'Z'),
  k('KeyU', 'right-index', 'u', 'U'),
  k('KeyI', 'right-middle', 'i', 'I'),
  k('KeyO', 'right-ring', 'o', 'O'),
  k('KeyP', 'right-pinky', 'p', 'P'),
  k('BracketLeft', 'right-pinky', 'ü', 'Ü'),
  k('BracketRight', 'right-pinky', '+', '*', '~'),
  { code: 'Enter', role: 'enter', finger: 'right-pinky', width: 1.5, label: '⏎' },
];

const homeRow: KeyDef[] = [
  { code: 'CapsLock', role: 'caps', finger: 'left-pinky', width: 1.75, label: '⇪' },
  k('KeyA', 'left-pinky', 'a', 'A'),
  k('KeyS', 'left-ring', 's', 'S'),
  k('KeyD', 'left-middle', 'd', 'D'),
  k('KeyF', 'left-index', 'f', 'F', undefined, { homing: true }),
  k('KeyG', 'left-index', 'g', 'G'),
  k('KeyH', 'right-index', 'h', 'H'),
  k('KeyJ', 'right-index', 'j', 'J', undefined, { homing: true }),
  k('KeyK', 'right-middle', 'k', 'K'),
  k('KeyL', 'right-ring', 'l', 'L'),
  k('Semicolon', 'right-pinky', 'ö', 'Ö'),
  k('Quote', 'right-pinky', 'ä', 'Ä'),
  k('Backslash', 'right-pinky', '#', "'"),
  {
    code: 'Enter',
    role: 'enter',
    finger: 'right-pinky',
    width: 1.25,
    label: '',
    continuation: true,
  },
];

const bottomRow: KeyDef[] = [
  { code: 'ShiftLeft', role: 'shift', finger: 'left-pinky', width: 1.25, label: '⇧' },
  k('IntlBackslash', 'left-pinky', '<', '>', '|'),
  k('KeyZ', 'left-pinky', 'y', 'Y'),
  k('KeyX', 'left-ring', 'x', 'X'),
  k('KeyC', 'left-middle', 'c', 'C'),
  k('KeyV', 'left-index', 'v', 'V'),
  k('KeyB', 'left-index', 'b', 'B'),
  k('KeyN', 'right-index', 'n', 'N'),
  k('KeyM', 'right-index', 'm', 'M', 'µ'),
  k('Comma', 'right-middle', ',', ';'),
  k('Period', 'right-ring', '.', ':'),
  k('Slash', 'right-pinky', '-', '_'),
  { code: 'ShiftRight', role: 'shift', finger: 'right-pinky', width: 2.75, label: '⇧' },
];

const spaceRow: KeyDef[] = [
  { code: 'ControlLeft', role: 'control', finger: 'left-pinky', width: 1.25, label: 'Strg' },
  { code: 'MetaLeft', role: 'control', finger: 'left-thumb', width: 1.25, label: '◆' },
  { code: 'AltLeft', role: 'control', finger: 'left-thumb', width: 1.25, label: 'Alt' },
  { code: 'Space', role: 'space', finger: 'thumbs', width: 6.25, label: '' },
  { code: 'AltRight', role: 'altgr', finger: 'right-thumb', width: 1.25, label: 'AltGr' },
  { code: 'MetaRight', role: 'control', finger: 'right-thumb', width: 1.25, label: '◆' },
  { code: 'ContextMenu', role: 'control', finger: 'right-pinky', width: 1.25, label: '☰' },
  { code: 'ControlRight', role: 'control', finger: 'right-pinky', width: 1.25, label: 'Strg' },
];

function buildCompositions(): Record<string, [string, string]> {
  const result: Record<string, [string, string]> = {};
  const table: [string, string, string][] = [
    // [totes Zeichen, Grundbuchstaben, Ergebnis]
    ['´', 'aeiouy', 'áéíóúý'],
    ['´', 'AEIOUY', 'ÁÉÍÓÚÝ'],
    ['`', 'aeiou', 'àèìòù'],
    ['`', 'AEIOU', 'ÀÈÌÒÙ'],
    ['^', 'aeiou', 'âêîôû'],
    ['^', 'AEIOU', 'ÂÊÎÔÛ'],
  ];
  for (const [dead, bases, results] of table) {
    Array.from(bases).forEach((b, i) => {
      const r = results[i];
      if (r) result[r] = [dead, b];
    });
  }
  return result;
}

export const deQwertz: LayoutDef = {
  id: 'de-qwertz',
  name: 'Deutsch (QWERTZ)',
  rows: [numberRow, topRow, homeRow, bottomRow, spaceRow],
  homeRow: ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'],
  compositions: buildCompositions(),
};
