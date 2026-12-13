import { useEffect, useState } from 'react';
import type { Settings } from '../core/types';

function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
  );
}

/** Wendet Farbschema und Schrift-Einstellungen auf <html> an. Liefert das aktive Schema. */
export function useApplySettings(settings: Settings): 'light' | 'dark' {
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolved = settings.theme === 'system' ? (systemDark ? 'dark' : 'light') : settings.theme;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.style.setProperty('--practice-size', `${settings.fontSize}px`);
    root.style.setProperty(
      '--font-practice',
      settings.fontFamily === 'mono' ? 'var(--font-mono)' : 'var(--font-ui)',
    );
  }, [resolved, settings.fontSize, settings.fontFamily]);

  return resolved;
}

/** Liest CSS-Variablen (z. B. für Diagrammfarben); neu bei Themenwechsel. */
export function useCssVars<T extends string>(
  names: readonly T[],
  theme: string,
): Record<T, string> {
  const [values, setValues] = useState<Record<T, string>>(() => read(names));
  useEffect(() => {
    // Kind-Effekte laufen vor dem Effekt, der data-theme setzt – daher einen Frame warten
    const id = requestAnimationFrame(() => setValues(read(names)));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);
  return values;
}

function read<T extends string>(names: readonly T[]): Record<T, string> {
  const style = getComputedStyle(document.documentElement);
  const out = {} as Record<T, string>;
  for (const n of names) out[n] = style.getPropertyValue(n).trim();
  return out;
}
