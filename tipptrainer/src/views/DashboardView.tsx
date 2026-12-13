import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  aggregateByKeyCode,
  aggregateCharStats,
  averageOfLast,
  bestValues,
  filterByPeriod,
  keyMetrics,
  problemKeys,
  problemWords,
  progressSeries,
  sortByDate,
  streakDays,
  totalPracticeMs,
  type ProgressPoint,
} from '../core/stats';
import { getLayout } from '../core/layouts';
import {
  formatClock,
  formatDateTime,
  formatDuration,
  formatInt,
  formatPercent,
} from '../core/format';
import { useAppData } from '../state/useAppData';
import { useUi } from '../state/UiContext';
import { useCssVars } from '../hooks/useTheme';
import { Keyboard, type HeatValue } from '../components/keyboard/Keyboard';
import { t } from '../i18n';
import styles from './DashboardView.module.css';

type Period = 7 | 30 | 90 | 'all';
type HeatMode = 'errors' | 'time';

const CHART_VARS = [
  '--chart-1',
  '--chart-2',
  '--chart-grid',
  '--text-muted',
  '--surface',
  '--border',
] as const;

export function DashboardView({ theme }: { theme: string }) {
  const { data, requestPractice } = useAppData();
  const { navigate } = useUi();
  const [period, setPeriod] = useState<Period>(30);
  const [heatMode, setHeatMode] = useState<HeatMode>('errors');
  const layout = getLayout(data.settings.layoutId);
  const colors = useCssVars(CHART_VARS, theme);

  const all = data.sessions;
  const filtered = useMemo(
    () => filterByPeriod(all, period === 'all' ? null : period, new Date()),
    [all, period],
  );
  const series = useMemo(() => progressSeries(filtered), [filtered]);
  const metrics = useMemo(
    () => keyMetrics(aggregateByKeyCode(aggregateCharStats(filtered), layout), layout),
    [filtered, layout],
  );
  const problems = useMemo(() => problemKeys(metrics, { minHits: 5, limit: 8 }), [metrics]);
  const words = useMemo(() => problemWords(filtered, 12), [filtered]);

  const heat = useMemo(() => buildHeat(metrics, heatMode), [metrics, heatMode]);

  if (all.length === 0) {
    return (
      <section aria-labelledby="stats-title">
        <h1 id="stats-title">{t.stats.title}</h1>
        <p className="muted">{t.stats.empty}</p>
        <button type="button" className="btn btn-primary" onClick={() => navigate('practice')}>
          {t.setup.start}
        </button>
      </section>
    );
  }

  const best = bestValues(all);
  const avg = averageOfLast(all, 10);
  const total = formatDuration(totalPracticeMs(all));
  const streak = streakDays(all, new Date());
  const recent = sortByDate(all).slice(-15).reverse();

  const kpis = [
    { label: `${t.stats.best} WPM`, value: best ? formatInt(best.wpm) : '–' },
    { label: `${t.stats.avgLast10} WPM`, value: avg ? formatInt(avg.wpm) : '–' },
    {
      label: `${t.stats.avgLast10} ${t.metrics.accuracy}`,
      value: avg ? formatPercent(avg.accuracy) : '–',
    },
    {
      label: `${t.stats.best} ${t.metrics.accuracy}`,
      value: best ? formatPercent(best.accuracy) : '–',
    },
    {
      label: t.stats.totalTime,
      value:
        total.hours > 0
          ? t.common.hoursMinutes(total.hours, total.minutes)
          : total.minutes > 0
            ? t.common.minutes(total.minutes)
            : t.common.lessThanMinute,
    },
    { label: t.stats.streak, value: t.common.days(streak) },
    { label: t.stats.sessionsCount, value: formatInt(all.length) },
  ];

  return (
    <section className={styles.view} aria-labelledby="stats-title">
      <div className={styles.head}>
        <h1 id="stats-title">{t.stats.title}</h1>
        <fieldset className={styles.period}>
          <legend className="sr-only">{t.stats.period}</legend>
          <div className="segmented">
            {([7, 30, 90, 'all'] as Period[]).map((p) => (
              <label key={p}>
                <input
                  type="radio"
                  name="period"
                  checked={period === p}
                  onChange={() => setPeriod(p)}
                />
                <span>{t.stats.periods[p]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <dl className={styles.kpis}>
        {kpis.map((k) => (
          <div key={k.label} className={styles.kpi}>
            <dt>{k.label}</dt>
            <dd>{k.value}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.charts}>
        <ChartCard
          title={t.stats.speedChart}
          data={series}
          dataKey="wpm"
          unit="WPM"
          color={colors['--chart-1']}
          colors={colors}
        />
        <ChartCard
          title={t.stats.accuracyChart}
          data={series}
          dataKey="accuracy"
          unit="%"
          color={colors['--chart-2']}
          colors={colors}
          domain={[(min: number) => Math.max(0, Math.floor(min - 2)), 100]}
        />
      </div>

      <div className="card">
        <div className={styles.cardHead}>
          <h2>{t.stats.heatmap}</h2>
          <div className="segmented">
            {(['errors', 'time'] as HeatMode[]).map((m) => (
              <label key={m}>
                <input
                  type="radio"
                  name="heatmode"
                  checked={heatMode === m}
                  onChange={() => setHeatMode(m)}
                />
                <span>{m === 'errors' ? t.stats.heatmapErrors : t.stats.heatmapTime}</span>
              </label>
            ))}
          </div>
        </div>
        <Keyboard
          layout={layout}
          heat={heat}
          compact
          ariaLabel={`${t.stats.heatmap}, ${heatMode === 'errors' ? t.stats.heatmapErrors : t.stats.heatmapTime}`}
        />
        <div className={styles.heatLegend} aria-hidden="true">
          <span>{t.stats.heatmapLegendLow}</span>
          <span className={styles.heatScale} />
          <span>{t.stats.heatmapLegendHigh}</span>
          <span className={styles.noDataSwatch} /> <span>{t.stats.heatmapNoData}</span>
        </div>
        {/* Textalternative zur Heatmap */}
        <table className="sr-only">
          <caption>{t.stats.heatmap}</caption>
          <tbody>
            {metrics.map((m) => (
              <tr key={m.code}>
                <th scope="row">{m.label}</th>
                <td>{formatPercent(m.errorRate * 100)}</td>
                <td>{m.avgTime !== null ? t.stats.avgTime(Math.round(m.avgTime)) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.columns}>
        <div className="card">
          <h2>{t.stats.problemKeys}</h2>
          {problems.length === 0 ? (
            <p className="muted">{t.stats.problemKeysEmpty}</p>
          ) : (
            <>
              <ul className={styles.problemList}>
                {problems.map((p) => (
                  <li key={p.code}>
                    <kbd>{p.label}</kbd>
                    <span className={styles.bar} aria-hidden="true">
                      <span style={{ width: `${Math.min(100, p.errorRate * 400)}%` }} />
                    </span>
                    <span className={styles.problemValue}>
                      {formatPercent(p.errorRate * 100)}
                      {p.avgTime !== null && (
                        <span className="muted"> · {t.stats.avgTime(Math.round(p.avgTime))}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn btn-small"
                onClick={() => {
                  requestPractice({
                    kind: 'weakness',
                    textId: null,
                    length: { type: 'words', count: 50 },
                    sectionIndex: 0,
                  });
                  navigate('practice');
                }}
              >
                {t.stats.practiceWeakness}
              </button>
            </>
          )}
        </div>
        <div className="card">
          <h2>{t.stats.problemWords}</h2>
          {words.length === 0 ? (
            <p className="muted">{t.stats.problemWordsEmpty}</p>
          ) : (
            <ul className={styles.wordList}>
              {words.map((w) => (
                <li key={w.word}>
                  <span className={styles.word}>{w.word}</span>
                  <span className="muted">{t.stats.times(w.count)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card">
        <h2>{t.stats.recent}</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">{t.stats.colDate}</th>
                <th scope="col">{t.stats.colText}</th>
                <th scope="col" className={styles.num}>
                  {t.stats.colDuration}
                </th>
                <th scope="col" className={styles.num}>
                  {t.stats.colWpm}
                </th>
                <th scope="col" className={styles.num}>
                  {t.stats.colCpm}
                </th>
                <th scope="col" className={styles.num}>
                  {t.stats.colAccuracy}
                </th>
                <th scope="col" className={styles.num}>
                  {t.stats.colErrors}
                </th>
              </tr>
            </thead>
            <tbody>
              {recent.map((s) => (
                <tr key={s.id}>
                  <td>{formatDateTime(s.date)}</td>
                  <td className={styles.titleCell}>{s.title}</td>
                  <td className={styles.num}>{formatClock(s.durationMs)}</td>
                  <td className={styles.num}>{formatInt(s.wpm)}</td>
                  <td className={styles.num}>{formatInt(s.cpm)}</td>
                  <td className={styles.num}>{formatPercent(s.accuracy)}</td>
                  <td className={styles.num}>{s.errors}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function buildHeat(
  metrics: ReturnType<typeof keyMetrics>,
  mode: HeatMode,
): Record<string, HeatValue> {
  const result: Record<string, HeatValue> = {};
  const eligible = metrics.filter((m) => m.hits >= 3);
  if (mode === 'errors') {
    const max = Math.max(0.05, ...eligible.map((m) => m.errorRate));
    for (const m of eligible) {
      const pct = formatPercent(m.errorRate * 100);
      result[m.code] = {
        value: m.errorRate / max,
        label: t.stats.heatmapKey(m.label, `${pct} (${m.errors}/${m.hits})`),
        short: `${Math.round(m.errorRate * 100)}%`,
      };
    }
  } else {
    const timed = eligible.filter((m) => m.avgTime !== null);
    const times = timed.map((m) => m.avgTime ?? 0);
    const min = Math.min(...times);
    const max = Math.max(...times);
    for (const m of timed) {
      const v = max > min ? ((m.avgTime ?? 0) - min) / (max - min) : 0;
      result[m.code] = {
        value: v,
        label: t.stats.heatmapKey(m.label, t.stats.avgTime(Math.round(m.avgTime ?? 0))),
        short: `${Math.round(m.avgTime ?? 0)}`,
      };
    }
  }
  return result;
}

interface ChartCardProps {
  title: string;
  data: ProgressPoint[];
  dataKey: 'wpm' | 'accuracy';
  unit: string;
  color: string;
  colors: Record<(typeof CHART_VARS)[number], string>;
  domain?: [number | ((min: number) => number), number | 'auto'];
}

function ChartCard({ title, data, dataKey, unit, color, colors, domain }: ChartCardProps) {
  const first = data[0]?.[dataKey];
  const last = data.at(-1)?.[dataKey];
  const summary =
    first !== undefined && last !== undefined
      ? t.stats.chartSummary(data.length, Math.round(first), Math.round(last), unit)
      : t.stats.chartEmpty;
  return (
    <figure className={`card ${styles.chartCard}`}>
      <figcaption>
        <h2>{title}</h2>
        <p className="sr-only">{summary}</p>
      </figcaption>
      {data.length === 0 ? (
        <p className="muted">{t.stats.chartEmpty}</p>
      ) : (
        <div className={styles.chart} aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
              <CartesianGrid stroke={colors['--chart-grid']} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: colors['--text-muted'], fontSize: 12 }}
                stroke={colors['--border']}
                tickMargin={6}
                minTickGap={24}
              />
              <YAxis
                tick={{ fill: colors['--text-muted'], fontSize: 12 }}
                stroke={colors['--border']}
                domain={domain ?? [0, 'auto']}
                allowDecimals={false}
                width={44}
              />
              <Tooltip
                contentStyle={{
                  background: colors['--surface'],
                  border: `1px solid ${colors['--border']}`,
                  borderRadius: 8,
                }}
                formatter={(v: number) => [`${v} ${unit}`, title.split(' (')[0]]}
                labelFormatter={(l: string) => l}
              />
              <Line
                type="monotone"
                dataKey={dataKey}
                stroke={color}
                strokeWidth={2.5}
                dot={{ r: 3, fill: color }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </figure>
  );
}
