import { memo, useMemo } from 'react';
import {
  fingerInfo,
  type KeyDef,
  type LayoutDef,
  type PressedKey,
} from '../../core/keyboardLayout';
import { t } from '../../i18n';
import styles from './Keyboard.module.css';

const U = 60; // Einheit in SVG-Koordinaten
const GAP = 6;
const ROW_H = U;

export interface HeatValue {
  /** 0 (gut) bis 1 (schwach); null = keine Daten. */
  value: number | null;
  /** Text für Tooltip/Screenreader. */
  label: string;
  /** Kurzer Wert, der auf der Taste angezeigt wird. */
  short: string;
}

interface KeyboardProps {
  layout: LayoutDef;
  /** Hervorzuhebende Tasten (Übungsmodus). */
  highlights?: readonly PressedKey[];
  /** Heatmap-Werte pro Taste (Statistikmodus). */
  heat?: Readonly<Record<string, HeatValue>>;
  /** Barrierefreie Beschreibung, z. B. die nächste Taste. */
  ariaLabel: string;
  compact?: boolean;
}

interface PlacedKey {
  key: KeyDef;
  x: number;
  y: number;
  w: number;
  /** Für ISO-Enter: Polygonpunkte statt Rechteck. */
  path?: string;
}

function placeKeys(layout: LayoutDef): PlacedKey[] {
  const placed: PlacedKey[] = [];
  layout.rows.forEach((row, r) => {
    let x = 0;
    row.forEach((key) => {
      const w = key.width ?? 1;
      if (!key.continuation) {
        placed.push({ key, x: x * U, y: r * ROW_H, w: w * U - GAP });
      }
      x += w;
    });
  });

  // ISO-Enter über zwei Zeilen als Polygon zeichnen
  layout.rows.forEach((row, r) => {
    let x = 0;
    row.forEach((key) => {
      const w = key.width ?? 1;
      if (key.continuation) {
        const top = placed.find((p) => p.key.code === key.code && p.y === (r - 1) * ROW_H);
        if (top) {
          const lx = x * U;
          const right = top.x + top.w;
          const bottom = r * ROW_H + ROW_H - GAP;
          const topBottom = top.y + ROW_H - GAP;
          top.path = [
            `M${top.x},${top.y}`,
            `H${right}`,
            `V${bottom}`,
            `H${lx}`,
            `V${topBottom}`,
            `H${top.x}`,
            'Z',
          ].join(' ');
        }
      }
      x += w;
    });
  });
  return placed;
}

function fingerClass(key: KeyDef): string {
  const colored: KeyDef['role'][] = ['char', 'space', 'shift', 'altgr', 'enter'];
  if (!colored.includes(key.role)) return styles.neutral ?? '';
  const name = fingerInfo(key.finger).name;
  return styles[name] ?? '';
}

function KeyboardImpl({ layout, highlights = [], heat, ariaLabel, compact }: KeyboardProps) {
  const placed = useMemo(() => placeKeys(layout), [layout]);
  const width = 15 * U - GAP;
  const height = layout.rows.length * ROW_H - GAP;

  const highlightMap = new Map<string, PressedKey>();
  for (const h of highlights) {
    const prev = highlightMap.get(h.code);
    if (!prev || h.step < prev.step) highlightMap.set(h.code, h);
  }

  return (
    <figure className={`${styles.wrap} ${compact ? styles.compact : ''}`}>
      <svg
        viewBox={`-2 -2 ${width + 4} ${height + 4}`}
        className={styles.svg}
        role="img"
        aria-label={ariaLabel}
      >
        {placed.map(({ key, x, y, w, path }) => {
          const hl = highlightMap.get(key.code);
          const heatVal = heat?.[key.code];
          const isHeat = heat !== undefined;
          const classes = [
            styles.key,
            isHeat ? styles.heat : fingerClass(key),
            isHeat && heatVal?.value == null ? styles.noData : '',
            hl ? (hl.step === 0 ? styles.active : styles.activeLater) : '',
            hl?.modifier ? styles.modifier : '',
          ]
            .filter(Boolean)
            .join(' ');
          const style =
            isHeat && heatVal?.value != null
              ? ({ '--v': heatVal.value.toFixed(3) } as React.CSSProperties)
              : undefined;
          const h = ROW_H - GAP;
          return (
            <g key={`${key.code}-${y}`} className={classes} style={style}>
              {heatVal && <title>{heatVal.label}</title>}
              {path ? (
                <path d={path} className={styles.cap} />
              ) : (
                <rect x={x} y={y} width={w} height={h} rx={8} className={styles.cap} />
              )}
              <KeyLabels k={key} x={x} y={y} w={w} h={h} heat={isHeat ? heatVal : undefined} />
              {key.homing && (
                <line
                  x1={x + w / 2 - 8}
                  x2={x + w / 2 + 8}
                  y1={y + h - 8}
                  y2={y + h - 8}
                  className={styles.homing}
                />
              )}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

function KeyLabels({
  k,
  x,
  y,
  w,
  h,
  heat,
}: {
  k: KeyDef;
  x: number;
  y: number;
  w: number;
  h: number;
  heat?: HeatValue;
}) {
  if (k.role !== 'char') {
    return (
      <text x={x + w / 2} y={y + h / 2 + 6} className={styles.labelSpecial} textAnchor="middle">
        {k.label}
      </text>
    );
  }
  const isLetter =
    k.base !== undefined &&
    k.shift !== undefined &&
    k.base !== k.shift &&
    k.shift === k.base.toLocaleUpperCase('de-DE');
  if (isLetter) {
    return (
      <>
        <text
          x={x + w / 2}
          y={y + h / 2 + (heat ? 2 : 8)}
          className={styles.labelMain}
          textAnchor="middle"
        >
          {k.shift}
        </text>
        {heat && heat.value != null && (
          <text x={x + w / 2} y={y + h - 7} className={styles.labelHeat} textAnchor="middle">
            {heat.short}
          </text>
        )}
        {k.altGr && !heat && (
          <text x={x + w - 8} y={y + h - 8} className={styles.labelAlt} textAnchor="end">
            {k.altGr}
          </text>
        )}
      </>
    );
  }
  return (
    <>
      <text x={x + 9} y={y + 20} className={styles.labelSmall}>
        {k.shift}
      </text>
      <text x={x + 9} y={y + h - 10} className={styles.labelSmall}>
        {k.base}
      </text>
      {k.altGr && !heat && (
        <text x={x + w - 8} y={y + h - 8} className={styles.labelAlt} textAnchor="end">
          {k.altGr}
        </text>
      )}
      {heat && heat.value != null && (
        <text x={x + w - 6} y={y + 18} className={styles.labelHeat} textAnchor="end">
          {heat.short}
        </text>
      )}
    </>
  );
}

export const Keyboard = memo(KeyboardImpl);

export function FingerLegend() {
  const items = [
    { cls: styles.pinky, label: t.fingers.pinky, n: 5 },
    { cls: styles.ring, label: t.fingers.ring, n: 4 },
    { cls: styles.middle, label: t.fingers.middle, n: 3 },
    { cls: styles.index, label: t.fingers.index, n: 2 },
    { cls: styles.thumb, label: t.fingers.thumb, n: 1 },
  ];
  return (
    <div className={styles.legend}>
      <span className={styles.legendTitle}>{t.fingers.legendTitle}:</span>
      <ul>
        {items.map((it) => (
          <li key={it.label}>
            <span className={`${styles.swatch} ${it.cls}`} aria-hidden="true">
              {it.n}
            </span>
            {it.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
