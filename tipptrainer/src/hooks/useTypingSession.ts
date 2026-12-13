import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createEngine,
  inputBackspace,
  inputChar,
  pause,
  tick,
  type EngineConfig,
  type EngineState,
} from '../core/typingEngine';
import { playKeySound } from '../audio/keySound';

interface Options {
  text: string;
  config: Partial<EngineConfig>;
  sound: boolean;
  onFinish: (state: EngineState, now: number) => void;
  onAbort: () => void;
}

const TICK_MS = 250;

/**
 * Verbindet die reine Tipp-Engine mit Browser-Ereignissen.
 *
 * Eingabefallen, die hier behandelt werden:
 * - `event.key` statt `event.code`: verglichen wird das erzeugte Zeichen,
 *   damit funktioniert jedes Betriebssystem-Layout.
 * - Tote Tasten (`key === 'Dead'`) und IME-Komposition: Das fertige Zeichen
 *   kommt über `compositionend`/`input` des versteckten Textfelds.
 * - Autorepeat (`event.repeat`) wird ignoriert.
 * - AltGr meldet unter Windows Strg+Alt; das wird nicht als Shortcut gewertet.
 * - Fokusverlust pausiert die Übung.
 */
export function useTypingSession({ text, config, sound, onFinish, onAbort }: Options) {
  const [state, setState] = useState<EngineState>(() => createEngine(text, config));
  const [now, setNow] = useState(() => performance.now());
  const [focused, setFocused] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const stateRef = useRef(state);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const reported = useRef(false);
  const callbacks = useRef({ onFinish, onAbort, sound });
  callbacks.current = { onFinish, onAbort, sound };

  const commit = useCallback((next: EngineState) => {
    if (next === stateRef.current) return;
    stateRef.current = next;
    setState(next);
  }, []);

  const restart = useCallback(
    (newText?: string) => {
      reported.current = false;
      commit(createEngine(newText ?? text, config));
      setNow(performance.now());
      inputRef.current?.focus();
    },
    // config ist ein kleines Objekt; Neuanlage nur bei Textwechsel nötig
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [text, commit],
  );

  // Neuer Text → neue Engine
  useEffect(() => {
    reported.current = false;
    commit(createEngine(text, config));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const feedChar = useCallback(
    (ch: string) => {
      const t = performance.now();
      const { state: next, outcome } = inputChar(stateRef.current, ch, t);
      if (callbacks.current.sound && outcome !== 'ignored') playKeySound(outcome);
      commit(next);
      setNow(t);
    },
    [commit],
  );

  const flushTextarea = useCallback(() => {
    const el = inputRef.current;
    if (!el || !el.value) return;
    const value = el.value;
    el.value = '';
    for (const ch of Array.from(value)) feedChar(ch === '\r' ? '\n' : ch);
  }, [feedChar]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      const ne = e.nativeEvent;
      setCapsLock(ne.getModifierState?.('CapsLock') ?? false);
      if (ne.isComposing || ne.keyCode === 229) return;
      // Hotkeys behandelt der globale Listener
      if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) return;

      const produces = e.key === 'Enter' || e.key === 'Backspace' || Array.from(e.key).length === 1;
      if (e.repeat) {
        if (produces) e.preventDefault();
        return;
      }
      const altGraph = ne.getModifierState?.('AltGraph') || (e.ctrlKey && e.altKey);
      if ((e.ctrlKey || e.metaKey) && !altGraph) return; // Browser-Shortcuts nicht stören

      if (e.key === 'Enter') {
        e.preventDefault();
        feedChar('\n');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        commit(inputBackspace(stateRef.current, performance.now()));
      } else if (e.key === 'Dead') {
        // Komposition zulassen – Ergebnis kommt über input/compositionend
      } else if (Array.from(e.key).length === 1) {
        e.preventDefault();
        feedChar(e.key);
      }
    },
    [commit, feedChar],
  );

  const onInput = useCallback(
    (e: React.FormEvent<HTMLTextAreaElement>) => {
      if ((e.nativeEvent as InputEvent).isComposing) return;
      flushTextarea();
    },
    [flushTextarea],
  );

  const onCompositionEnd = useCallback(() => flushTextarea(), [flushTextarea]);

  const onBlur = useCallback(() => {
    setFocused(false);
    commit(pause(stateRef.current, performance.now()));
  }, [commit]);

  const onFocus = useCallback(() => setFocused(true), []);

  const focus = useCallback(() => inputRef.current?.focus(), []);

  // Takt: Anzeige aktualisieren und Zeitlimit prüfen
  useEffect(() => {
    const id = window.setInterval(() => {
      const t = performance.now();
      setNow(t);
      commit(tick(stateRef.current, t));
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [commit]);

  // Ende melden (genau einmal)
  useEffect(() => {
    if (state.finished && !reported.current && state.keystrokes > 0) {
      reported.current = true;
      callbacks.current.onFinish(state, performance.now());
    }
  }, [state]);

  // Globale Hotkeys und Wiederaufnahme bei Tastendruck ohne Fokus
  useEffect(() => {
    const onWindowKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        callbacks.current.onAbort();
        return;
      }
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        restart();
        return;
      }
      const active = document.activeElement;
      const idle = !active || active === document.body;
      if (idle && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
        if (Array.from(e.key).length === 1 || e.key === 'Enter') {
          e.preventDefault();
          inputRef.current?.focus();
          feedChar(e.key === 'Enter' ? '\n' : e.key);
        }
      }
    };
    window.addEventListener('keydown', onWindowKey);
    return () => window.removeEventListener('keydown', onWindowKey);
  }, [restart, feedChar]);

  return {
    state,
    now,
    focused,
    capsLock,
    inputRef,
    focus,
    restart,
    handlers: { onKeyDown, onInput, onCompositionEnd, onBlur, onFocus },
  };
}
