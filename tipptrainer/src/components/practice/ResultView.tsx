import { useEffect, useRef } from 'react';
import type { LayoutDef } from '../../core/keyboardLayout';
import type { SessionRecord } from '../../core/types';
import { aggregateByKeyCode, compareSessions, keyMetrics } from '../../core/stats';
import {
  formatClock,
  formatDecimal,
  formatInt,
  formatPercent,
  formatSigned,
} from '../../core/format';
import { t } from '../../i18n';
import styles from './ResultView.module.css';

interface Props {
  record: SessionRecord;
  previous: SessionRecord | null;
  layout: LayoutDef;
  hasNextSection: boolean;
  onAgain: () => void;
  onNextSection: () => void;
  onNew: () => void;
  onWeakness: () => void;
  onStats: () => void;
}

function Delta({ value, unit, decimals = 1 }: { value: number; unit: string; decimals?: number }) {
  const dir = value > 0 ? 'up' : value < 0 ? 'down' : 'same';
  const word = dir === 'up' ? t.results.better : dir === 'down' ? t.results.worse : t.results.same;
  const arrow = dir === 'up' ? '▲' : dir === 'down' ? '▼' : '＝';
  return (
    <span className={`${styles.delta} ${styles[dir]}`}>
      <span aria-hidden="true">{arrow}</span> {formatSigned(value, decimals)} {unit}{' '}
      <span className="sr-only">({word})</span>
    </span>
  );
}

export function ResultView({
  record,
  previous,
  layout,
  hasNextSection,
  onAgain,
  onNextSection,
  onNew,
  onWeakness,
  onStats,
}: Props) {
  const primaryRef = useRef<HTMLButtonElement>(null);
  useEffect(() => primaryRef.current?.focus({ preventScroll: true }), []);

  const cmp = compareSessions(record, previous);
  const metrics = keyMetrics(aggregateByKeyCode(record.keyStats, layout), layout);
  const weak = metrics
    .filter((m) => m.errors > 0)
    .sort((a, b) => b.errorRate - a.errorRate || b.errors - a.errors)
    .slice(0, 5);
  const slow = metrics
    .filter((m) => m.avgTime !== null && m.hits >= 2 && m.code !== 'Space')
    .sort((a, b) => (b.avgTime ?? 0) - (a.avgTime ?? 0))
    .slice(0, 5);

  const kpis = [
    {
      label: t.metrics.wpmLong,
      value: formatInt(record.wpm),
      delta: cmp?.wpm,
      unit: 'WPM',
      decimals: 0,
    },
    {
      label: t.metrics.cpm,
      value: formatInt(record.cpm),
      delta: cmp?.cpm,
      unit: 'A/min',
      decimals: 0,
    },
    {
      label: t.metrics.accuracy,
      value: formatPercent(record.accuracy),
      delta: cmp?.accuracy,
      unit: 'Pp.',
      decimals: 1,
    },
    { label: t.metrics.time, value: formatClock(record.durationMs) },
    { label: t.metrics.errors, value: formatInt(record.errors) },
    { label: t.metrics.keystrokes, value: formatInt(record.keystrokes) },
  ];

  return (
    <section className={styles.result} aria-labelledby="result-title">
      <header>
        <h1 id="result-title">{t.results.title}</h1>
        <p className="muted">
          {record.title} ·{' '}
          {record.finishReason === 'timeout' ? t.results.timeout : t.results.completed}
        </p>
      </header>

      <dl className={styles.kpis}>
        {kpis.map((k) => (
          <div key={k.label} className={styles.kpi}>
            <dt>{k.label}</dt>
            <dd>
              <span className={styles.kpiValue}>{k.value}</span>
              {k.delta !== undefined && (
                <Delta value={k.delta} unit={k.unit ?? ''} decimals={k.decimals} />
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="muted">{cmp ? t.results.comparison : t.results.noComparison}</p>

      <div className={styles.columns}>
        <div className="card">
          <h2>{t.results.weakKeys}</h2>
          {weak.length === 0 ? (
            <p className="muted">{t.results.weakKeysNone}</p>
          ) : (
            <ul className={styles.keyList}>
              {weak.map((m) => (
                <li key={m.code}>
                  <kbd>{m.label}</kbd>
                  <span>
                    {t.results.errorRate(formatPercent(m.errorRate * 100), m.errors, m.hits)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="card">
          <h2>{t.results.slowKeys}</h2>
          <ul className={styles.keyList}>
            {slow.map((m) => (
              <li key={m.code}>
                <kbd>{m.label}</kbd>
                <span>{t.stats.avgTime(Math.round(m.avgTime ?? 0))}</span>
              </li>
            ))}
          </ul>
          {record.errorWords.length > 0 && (
            <>
              <h3 className={styles.subhead}>{t.results.errorWords}</h3>
              <p className={styles.words}>{Array.from(new Set(record.errorWords)).join(', ')}</p>
            </>
          )}
        </div>
      </div>

      <div className={styles.actions}>
        {hasNextSection ? (
          <>
            <button
              ref={primaryRef}
              type="button"
              className="btn btn-primary"
              onClick={onNextSection}
            >
              {t.results.nextSection}
            </button>
            <button type="button" className="btn" onClick={onAgain}>
              {t.results.again}
            </button>
          </>
        ) : (
          <button ref={primaryRef} type="button" className="btn btn-primary" onClick={onAgain}>
            {t.results.again}
          </button>
        )}
        <button type="button" className="btn" onClick={onNew}>
          {t.results.newPractice}
        </button>
        <button type="button" className="btn" onClick={onWeakness}>
          {t.results.practiceWeakness}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onStats}>
          {t.results.toStats}
        </button>
      </div>
      <p className="sr-only" role="status">
        {t.results.saved} {formatDecimal(record.wpm)} WPM.
      </p>
    </section>
  );
}
