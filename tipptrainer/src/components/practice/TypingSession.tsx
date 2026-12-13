import { useMemo } from 'react';
import { computeMetrics, isIdle, type EngineState } from '../../core/typingEngine';
import { keysForChar, type LayoutDef } from '../../core/keyboardLayout';
import type { PreparedPractice } from '../../core/practice';
import type { Settings } from '../../core/types';
import { useTypingSession } from '../../hooks/useTypingSession';
import { t } from '../../i18n';
import { Keyboard, FingerLegend } from '../keyboard/Keyboard';
import { Hands } from '../keyboard/Hands';
import { describeChar, visibleChar } from '../keyboard/describe';
import { LiveStats } from './LiveStats';
import { TextDisplay } from './TextDisplay';
import styles from './TypingSession.module.css';

interface Props {
  practice: PreparedPractice;
  settings: Settings;
  layout: LayoutDef;
  onFinish: (state: EngineState, now: number) => void;
  onAbort: () => void;
}

export function TypingSession({ practice, settings, layout, onFinish, onAbort }: Props) {
  const config = useMemo(
    () => ({ errorMode: settings.errorMode, timeLimitMs: practice.timeLimitMs }),
    [settings.errorMode, practice.timeLimitMs],
  );
  const session = useTypingSession({
    text: practice.text,
    config,
    sound: settings.sound,
    onFinish,
    onAbort,
  });
  const { state, now, focused, capsLock, inputRef, handlers, focus, restart } = session;

  const metrics = computeMetrics(state, now);
  const started = state.startedAt !== null;
  const idle = isIdle(state, now);
  const expected = state.finished ? undefined : state.chars[state.position];
  const pressed = useMemo(
    () => (expected !== undefined ? keysForChar(layout, expected) : []),
    [layout, expected],
  );
  const fingers = useMemo(
    () => pressed.filter((p) => p.step === 0).map((p) => p.finger),
    [pressed],
  );
  const nextDesc = expected !== undefined ? describeChar(layout, expected) : '';
  const isDeadSequence = pressed.some((p) => p.step > 0);

  const sectionInfo =
    practice.sections.length > 1
      ? t.setup.sectionOf(practice.request.sectionIndex + 1, practice.sections.length)
      : null;

  let status: string = '';
  if (!started && focused) status = t.session.startHint;
  else if (started && !focused) status = t.session.paused;
  else if (idle) status = t.session.idle;

  return (
    <section className={styles.session} aria-labelledby="session-title">
      <header className={styles.top}>
        <div className={styles.titleBlock}>
          <h1 id="session-title" className={styles.title}>
            {practice.title}
          </h1>
          {sectionInfo && <span className="muted">{sectionInfo}</span>}
        </div>
        <LiveStats metrics={metrics} started={started} timeLimitMs={practice.timeLimitMs} />
      </header>

      <div
        className={styles.progress}
        role="progressbar"
        aria-label={t.session.progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(
          practice.timeLimitMs
            ? (metrics.elapsedMs / practice.timeLimitMs) * 100
            : metrics.progress * 100,
        )}
      >
        <div
          className={styles.progressBar}
          style={{
            width: `${Math.min(
              100,
              practice.timeLimitMs
                ? (metrics.elapsedMs / practice.timeLimitMs) * 100
                : metrics.progress * 100,
            )}%`,
          }}
        />
      </div>

      <div className={styles.textArea}>
        <textarea
          ref={inputRef}
          className={styles.hiddenInput}
          aria-label={t.session.inputLabel}
          aria-describedby="session-status next-key"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          autoFocus
          rows={1}
          {...handlers}
        />
        <TextDisplay state={state} onClick={focus} />
        {!focused && (
          <button type="button" className={styles.overlay} onClick={focus}>
            <strong>{started ? t.session.paused : t.app.name}</strong>
            <span>{started ? t.session.pausedHint : t.session.focusHint}</span>
          </button>
        )}
      </div>

      <div className={styles.statusRow}>
        <p id="session-status" className={styles.status} role="status" aria-live="polite">
          {status}
          {capsLock && <span className={styles.warn}>{t.session.capsLock}</span>}
          {state.currentError && state.lastWrongChar && expected !== undefined && (
            <span className={styles.wrong}>
              {t.session.wrongKey(visibleChar(expected), visibleChar(state.lastWrongChar))}
            </span>
          )}
        </p>
        <div className={styles.actions}>
          <span className={`${styles.hotkeys} muted`}>{t.session.hotkeys}</span>
          <button type="button" className="btn btn-small btn-ghost" onClick={() => restart()}>
            {t.session.restart}
          </button>
          <button type="button" className="btn btn-small" onClick={onAbort}>
            {t.session.abort}
          </button>
        </div>
      </div>

      {(settings.showKeyboard || settings.showHands) && (
        <div className={styles.guide}>
          <p id="next-key" className={styles.nextKey}>
            {expected !== undefined && (
              <>
                <kbd className={styles.kbdChar}>{visibleChar(expected)}</kbd> {nextDesc}
              </>
            )}
          </p>
          {isDeadSequence && <p className={`${styles.deadHint} muted`}>{t.keyboard.deadKeyHint}</p>}
          {settings.showKeyboard && (
            <Keyboard
              layout={layout}
              highlights={pressed}
              ariaLabel={expected !== undefined ? t.keyboard.nextKey(nextDesc) : t.keyboard.noKey}
            />
          )}
          {settings.showHands && <Hands fingers={fingers} />}
          {settings.showKeyboard && <FingerLegend />}
        </div>
      )}
    </section>
  );
}
