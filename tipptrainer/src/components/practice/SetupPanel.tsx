import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildPractice,
  type PracticeLength,
  type PracticeRequest,
  type PreparedPractice,
} from '../../core/practice';
import { practiceContextFrom } from '../../core/practiceContext';
import type { SourceKind, TextOptions } from '../../core/types';
import { LIBRARY } from '../../data/library';
import { useAppData } from '../../state/useAppData';
import { useUi } from '../../state/UiContext';
import { t } from '../../i18n';
import styles from './SetupPanel.module.css';

type LengthId = 'section' | 'w25' | 'w50' | 'w100' | 't1' | 't2' | 't5';

const TEXT_LENGTHS: LengthId[] = ['section', 't1', 't2', 't5'];
const WORD_LENGTHS: LengthId[] = ['w25', 'w50', 'w100', 't1', 't2', 't5'];

function toLength(id: LengthId): PracticeLength {
  if (id === 'section') return { type: 'section' };
  const n = Number(id.slice(1));
  return id.startsWith('w') ? { type: 'words', count: n } : { type: 'time', minutes: n };
}

function fromLength(l: PracticeLength): LengthId {
  if (l.type === 'section') return 'section';
  return (l.type === 'words' ? `w${l.count}` : `t${l.minutes}`) as LengthId;
}

function lengthLabel(id: LengthId): string {
  if (id === 'section') return t.setup.lengthSection;
  const n = Number(id.slice(1));
  return id.startsWith('w') ? t.setup.lengthWords(n) : t.setup.lengthMinutes(n);
}

const isTextKind = (k: SourceKind) => k === 'library' || k === 'custom';

interface Props {
  onStart: (practice: PreparedPractice) => void;
}

export function SetupPanel({ onStart }: Props) {
  const { data, updateSettings } = useAppData();
  const { navigate } = useUi();
  const { settings, texts, sessions } = data;
  const last = settings.lastPractice;

  const [kind, setKind] = useState<SourceKind>(last?.kind ?? 'library');
  const [libraryId, setLibraryId] = useState<string>(
    last?.kind === 'library' && last.textId ? last.textId : (LIBRARY[0]?.id ?? ''),
  );
  const [customId, setCustomId] = useState<string>(
    last?.kind === 'custom' && last.textId ? last.textId : (texts[0]?.id ?? ''),
  );
  const [textLength, setTextLength] = useState<LengthId>(
    last && isTextKind(last.kind) ? fromLength(last.length) : 'section',
  );
  const [wordLength, setWordLength] = useState<LengthId>(
    last && !isTextKind(last.kind) ? fromLength(last.length) : 'w50',
  );
  const [sectionIndex, setSectionIndex] = useState(last?.sectionIndex ?? 0);
  const [seed, setSeed] = useState(0);
  const startRef = useRef<HTMLButtonElement>(null);

  useEffect(() => startRef.current?.focus({ preventScroll: true }), []);

  const textId = kind === 'library' ? libraryId : kind === 'custom' ? customId : null;
  const lengthId = isTextKind(kind) ? textLength : wordLength;

  const request: PracticeRequest = useMemo(
    () => ({ kind, textId, length: toLength(lengthId), sectionIndex }),
    [kind, textId, lengthId, sectionIndex],
  );

  const ctx = useMemo(
    () => practiceContextFrom(settings, texts, sessions),
    [settings, texts, sessions],
  );

  const result = useMemo(
    () => buildPractice(request, ctx),
    // seed: neue Zufallswörter auf Wunsch
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [request, ctx, seed],
  );

  const setOption = (patch: Partial<TextOptions>) =>
    updateSettings({ textOptions: { ...settings.textOptions, ...patch } });

  const selectKind = (k: SourceKind) => {
    setKind(k);
    setSectionIndex(0);
  };

  const sections = result.ok ? result.practice.sections : [];
  const practice = result.ok ? result.practice : null;
  const effectiveSection = practice?.request.sectionIndex ?? 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!practice) return;
    updateSettings({ lastPractice: practice.request });
    onStart(practice);
  };

  const errorText = !result.ok
    ? kind === 'custom' && texts.length === 0
      ? null
      : t.setup.errors[result.error]
    : null;

  return (
    <form className={styles.setup} onSubmit={submit} aria-labelledby="setup-title">
      <h1 id="setup-title">{t.setup.title}</h1>

      <fieldset className={styles.fieldset}>
        <legend className="field-label">{t.setup.sourceLabel}</legend>
        <div className="segmented">
          {(['library', 'custom', 'random', 'weakness'] as SourceKind[]).map((k) => (
            <label key={k}>
              <input
                type="radio"
                name="source"
                value={k}
                checked={kind === k}
                onChange={() => selectKind(k)}
              />
              <span>{t.setup.sources[k]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {kind === 'library' && (
        <fieldset className={styles.fieldset}>
          <legend className="sr-only">{t.setup.sources.library}</legend>
          <p className="muted">{t.setup.libraryHint}</p>
          <div className={styles.textGrid}>
            {LIBRARY.map((lt) => (
              <label key={lt.id} className={styles.textCard}>
                <input
                  type="radio"
                  name="library"
                  value={lt.id}
                  checked={libraryId === lt.id}
                  onChange={() => {
                    setLibraryId(lt.id);
                    setSectionIndex(0);
                  }}
                />
                <span className={styles.textTitle}>{lt.title}</span>
                <span className={styles.textMeta}>
                  {lt.author}, {lt.year}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {kind === 'custom' && (
        <fieldset className={styles.fieldset}>
          <legend className="sr-only">{t.setup.sources.custom}</legend>
          {texts.length === 0 ? (
            <div className={styles.empty}>
              <p className="muted">{t.setup.customEmpty}</p>
              <button type="button" className="btn" onClick={() => navigate('texts')}>
                {t.setup.customAdd}
              </button>
            </div>
          ) : (
            <>
              <div className={styles.textGrid}>
                {texts.map((ct) => (
                  <label key={ct.id} className={styles.textCard}>
                    <input
                      type="radio"
                      name="custom"
                      value={ct.id}
                      checked={customId === ct.id}
                      onChange={() => {
                        setCustomId(ct.id);
                        setSectionIndex(0);
                      }}
                    />
                    <span className={styles.textTitle}>{ct.title || t.texts.untitled}</span>
                    <span className={styles.textMeta}>{t.setup.chars(ct.content.length)}</span>
                  </label>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-small btn-ghost"
                onClick={() => navigate('texts')}
              >
                {t.setup.customManage}
              </button>
            </>
          )}
        </fieldset>
      )}

      {kind === 'random' && <p className="muted">{t.setup.randomHint}</p>}
      {kind === 'weakness' && (
        <p className={ctx.weakChars.length ? 'muted' : 'notice'}>
          {ctx.weakChars.length
            ? t.setup.weaknessHint(ctx.weakChars.join(' '))
            : t.setup.weaknessNoData}
        </p>
      )}

      <fieldset className={styles.fieldset}>
        <legend className="field-label">{t.setup.lengthLabel}</legend>
        <div className="segmented">
          {(isTextKind(kind) ? TEXT_LENGTHS : WORD_LENGTHS).map((id) => (
            <label key={id}>
              <input
                type="radio"
                name="length"
                value={id}
                checked={lengthId === id}
                onChange={() => (isTextKind(kind) ? setTextLength(id) : setWordLength(id))}
              />
              <span>{lengthLabel(id)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <details className={styles.details}>
        <summary>{t.setup.prepTitle}</summary>
        <div className={styles.options}>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={settings.textOptions.punctuation}
              onChange={(e) => setOption({ punctuation: e.target.checked })}
            />
            {t.setup.prepPunctuation}
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={settings.textOptions.numbers}
              onChange={(e) => setOption({ numbers: e.target.checked })}
            />
            {t.setup.prepNumbers}
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={settings.textOptions.lowercase}
              onChange={(e) => setOption({ lowercase: e.target.checked })}
            />
            {t.setup.prepLowercase}
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={settings.textOptions.splitSections}
              onChange={(e) => {
                setOption({ splitSections: e.target.checked });
                setSectionIndex(0);
              }}
            />
            {t.setup.prepSplit}
          </label>
          <div className="field">
            <label htmlFor="section-length">{t.setup.prepSectionLength}</label>
            <select
              id="section-length"
              className="input"
              value={settings.textOptions.sectionLength}
              disabled={!settings.textOptions.splitSections}
              onChange={(e) => {
                setOption({ sectionLength: Number(e.target.value) });
                setSectionIndex(0);
              }}
            >
              {[200, 300, 400, 600, 800].map((n) => (
                <option key={n} value={n}>
                  {t.setup.prepSectionChars(n)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </details>

      {practice && (
        <section className={styles.preview} aria-labelledby="preview-title">
          <div className={styles.previewHead}>
            <h2 id="preview-title">{t.setup.preview}</h2>
            {sections.length > 1 && isTextKind(kind) && textLength === 'section' && (
              <div className={styles.sectionNav}>
                <button
                  type="button"
                  className="btn btn-small"
                  aria-label={t.setup.prevSection}
                  disabled={effectiveSection === 0}
                  onClick={() => setSectionIndex(Math.max(0, effectiveSection - 1))}
                >
                  ‹
                </button>
                <span aria-live="polite">
                  {t.setup.sectionOf(effectiveSection + 1, sections.length)}
                </span>
                <button
                  type="button"
                  className="btn btn-small"
                  aria-label={t.setup.nextSection}
                  disabled={effectiveSection >= sections.length - 1}
                  onClick={() =>
                    setSectionIndex(Math.min(sections.length - 1, effectiveSection + 1))
                  }
                >
                  ›
                </button>
              </div>
            )}
            {!isTextKind(kind) && (
              <button
                type="button"
                className="btn btn-small btn-ghost"
                onClick={() => setSeed((s) => s + 1)}
              >
                ↻<span className="sr-only">Neue Wörter</span>
              </button>
            )}
          </div>
          <p className={styles.previewText}>
            {practice.text.length > 320 ? `${practice.text.slice(0, 320)} …` : practice.text}
          </p>
          <p className="muted">{t.setup.chars(Array.from(practice.text).length)}</p>
        </section>
      )}

      {errorText && (
        <p className="error-msg" role="alert">
          {errorText}
        </p>
      )}

      <div>
        <button ref={startRef} type="submit" className="btn btn-primary" disabled={!practice}>
          {t.setup.start}
        </button>
      </div>
    </form>
  );
}
