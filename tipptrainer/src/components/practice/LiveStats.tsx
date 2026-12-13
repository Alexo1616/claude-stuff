import type { Metrics } from '../../core/typingEngine';
import { formatClock, formatInt, formatPercent } from '../../core/format';
import { t } from '../../i18n';
import styles from './LiveStats.module.css';

interface Props {
  metrics: Metrics;
  started: boolean;
  timeLimitMs: number | null;
}

/** Kompakte Live-Anzeige. Werte erst nach 2 Sekunden, um Ausreißer am Anfang zu vermeiden. */
export function LiveStats({ metrics, started, timeLimitMs }: Props) {
  const ready = started && metrics.elapsedMs >= 2000;
  const dash = '–';
  const time =
    timeLimitMs !== null
      ? formatClock(Math.max(0, timeLimitMs - metrics.elapsedMs))
      : formatClock(metrics.elapsedMs);
  const items = [
    { label: t.metrics.cpm, value: ready ? formatInt(metrics.cpm) : dash },
    { label: t.metrics.wpm, value: ready ? formatInt(metrics.wpm) : dash },
    { label: t.metrics.accuracy, value: started ? formatPercent(metrics.accuracy) : dash },
    { label: timeLimitMs !== null ? t.session.timeLeft : t.metrics.time, value: time },
  ];
  return (
    <dl className={styles.stats}>
      {items.map((it) => (
        <div key={it.label} className={styles.item}>
          <dt>{it.label}</dt>
          <dd>{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}
