import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CharStatus, EngineState } from '../../core/typingEngine';
import { t } from '../../i18n';
import styles from './TextDisplay.module.css';

interface Chunk {
  start: number;
  end: number;
}

/** Teilt den Text in Wörter inklusive folgendem Leerraum (für memoisiertes Rendern). */
function chunkText(chars: readonly string[]): Chunk[] {
  const chunks: Chunk[] = [];
  let start = 0;
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (c === ' ' || c === '\n') {
      chunks.push({ start, end: i + 1 });
      start = i + 1;
    }
  }
  if (start < chars.length) chunks.push({ start, end: chars.length });
  return chunks;
}

const STATUS_CODE: Record<CharStatus, string> = {
  pending: 'p',
  correct: 'c',
  corrected: 'k',
  wrong: 'w',
};

interface ChunkProps {
  chars: readonly string[];
  start: number;
  /** Kodierte Status der Zeichen (ein Buchstabe je Zeichen) – günstiger Vergleich für memo. */
  statusKey: string;
  typed: readonly (string | null)[];
  cursor: number;
  currentError: boolean;
}

const ChunkView = memo(function ChunkView({
  chars,
  start,
  statusKey,
  typed,
  cursor,
  currentError,
}: ChunkProps) {
  return (
    <span className={styles.word}>
      {Array.from(statusKey).map((code, i) => {
        const idx = start + i;
        const ch = chars[idx] ?? '';
        const isCursor = idx === cursor;
        const cls = [
          styles.char,
          code === 'c' ? styles.correct : '',
          code === 'k' ? styles.corrected : '',
          code === 'w' ? styles.wrong : '',
          isCursor ? styles.cursor : '',
          isCursor && currentError ? styles.cursorError : '',
          ch === ' ' ? styles.space : '',
        ]
          .filter(Boolean)
          .join(' ');
        const wrongTyped = code === 'w' ? typed[idx] : null;
        if (ch === '\n') {
          return (
            <span key={idx} data-idx={idx}>
              <span className={`${cls} ${styles.newline}`} aria-hidden="true">
                ↵
              </span>
              <br />
            </span>
          );
        }
        return (
          <span
            key={idx}
            data-idx={idx}
            className={cls}
            title={wrongTyped ? `${t.session.wrongKey(ch, wrongTyped)}` : undefined}
          >
            {ch === ' ' && (code === 'w' || (isCursor && currentError)) ? '·' : ch}
          </span>
        );
      })}
    </span>
  );
});

interface TextDisplayProps {
  state: EngineState;
  onClick: () => void;
  lines?: number;
}

/**
 * Zeigt den Übungstext in einem Fenster von wenigen Zeilen. Die aktuelle
 * Zeile bleibt in der zweiten Zeile, der Rest scrollt weich nach oben.
 */
export function TextDisplay({ state, onClick, lines = 3 }: TextDisplayProps) {
  const chunks = useMemo(() => chunkText(state.chars), [state.chars]);
  const innerRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);

  useLayoutEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const target =
      inner.querySelector<HTMLElement>(`[data-idx="${state.position}"]`) ??
      inner.querySelector<HTMLElement>(`[data-idx="${state.chars.length - 1}"]`);
    if (!target) return;
    const lineHeight = parseFloat(getComputedStyle(inner).lineHeight) || 40;
    const top = target.offsetTop;
    const line = Math.round(top / lineHeight);
    setOffset(Math.max(0, line - 1) * lineHeight);
  }, [state.position, state.chars.length]);

  return (
    <div
      className={styles.viewport}
      style={{ '--lines': lines } as React.CSSProperties}
      onMouseDown={(e) => {
        e.preventDefault();
        onClick();
      }}
      aria-hidden="true"
    >
      <div
        ref={innerRef}
        className={styles.inner}
        style={{ transform: `translateY(${-offset}px)` }}
      >
        {chunks.map((c) => {
          let key = '';
          for (let i = c.start; i < c.end; i++) key += STATUS_CODE[state.statuses[i] ?? 'pending'];
          const hasCursor = state.position >= c.start && state.position < c.end;
          return (
            <ChunkView
              key={c.start}
              chars={state.chars}
              start={c.start}
              statusKey={key}
              typed={state.typed}
              cursor={hasCursor ? state.position : -1}
              currentError={hasCursor && state.currentError}
            />
          );
        })}
      </div>
    </div>
  );
}
