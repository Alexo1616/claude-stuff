import { memo } from 'react';
import { fingerInfo, type Finger, type FingerName, type Hand } from '../../core/keyboardLayout';
import { t } from '../../i18n';
import { fingerLabel } from './describe';
import styles from './Hands.module.css';

interface FingerShape {
  name: FingerName;
  x: number;
  top: number;
  w: number;
}

const FINGERS: FingerShape[] = [
  { name: 'pinky', x: 14, top: 50, w: 26 },
  { name: 'ring', x: 44, top: 24, w: 29 },
  { name: 'middle', x: 77, top: 12, w: 30 },
  { name: 'index', x: 111, top: 28, w: 29 },
];

function HandShape({ hand, active }: { hand: Hand; active: ReadonlySet<FingerName> }) {
  const cls = (name: FingerName) =>
    `${styles.finger} ${styles[name] ?? ''} ${active.has(name) ? styles.active : ''}`;
  return (
    <g transform={hand === 'right' ? 'translate(460 0) scale(-1 1)' : undefined}>
      {FINGERS.map((f) => (
        <rect
          key={f.name}
          x={f.x}
          y={f.top}
          width={f.w}
          height={124 - f.top}
          rx={f.w / 2}
          className={cls(f.name)}
        />
      ))}
      <rect
        x={114}
        y={92}
        width={28}
        height={60}
        rx={14}
        transform="rotate(55 128 150)"
        className={cls('thumb')}
      />
      <path
        d="M12 116 Q12 100 30 100 H128 Q146 100 146 118 V140 Q146 168 118 168 H42 Q12 168 12 140 Z"
        className={styles.palm}
      />
    </g>
  );
}

function HandsImpl({ fingers }: { fingers: readonly Finger[] }) {
  const left = new Set<FingerName>();
  const right = new Set<FingerName>();
  for (const f of fingers) {
    const info = fingerInfo(f);
    if (info.hand === 'left' || info.hand === 'both') left.add(info.name);
    if (info.hand === 'right' || info.hand === 'both') right.add(info.name);
  }
  const label = fingers.length
    ? Array.from(new Set(fingers.map(fingerLabel))).join(', ')
    : t.keyboard.noKey;

  return (
    <figure className={styles.wrap}>
      <svg
        viewBox="0 0 460 172"
        className={styles.svg}
        role="img"
        aria-label={`${t.keyboard.handsLabel}: ${label}`}
      >
        <HandShape hand="left" active={left} />
        <HandShape hand="right" active={right} />
      </svg>
      <figcaption className={styles.caption} aria-hidden="true">
        {label}
      </figcaption>
    </figure>
  );
}

export const Hands = memo(HandsImpl);
