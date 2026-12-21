import { useId } from 'react';
import { cx } from '../../utils/cx.ts';
import styles from './Logo.module.css';

/*
 * The "citron troué" (holed lemon), "Volume" version. Exact construction, in a 100-unit box
 * centred on 0: a lemon drawn with two circle arcs, tilted 28°, two tips, and a smaller
 * lemon-shaped hole on the same axis. The hole is really cut out (even-odd fill), so the mark
 * sits on any background; its inner wall is a crescent, clipped to the hole.
 * Colours come from the CSS Module (tokens), so the mark follows the theme.
 */
const TIPS =
  'M 38.2 -3.8 Q 46.8 0 38.2 3.8 Z M -38.2 -3.8 Q -46.8 0 -38.2 3.8 Z';
const OUTER = 'M -40 0 A 42.09 42.09 0 0 1 40 0 A 42.09 42.09 0 0 1 -40 0 Z';
const HOLE =
  'M -16.5 0 A 22.51 22.51 0 0 1 16.5 0 A 22.51 22.51 0 0 1 -16.5 0 Z';
/* The hole's box minus the same hole shifted down: what is left is the wall seen inside. */
const WALL =
  'M -20 -10 H 20 V 10 H -20 Z M -16.83 4.2 A 23.27 23.27 0 0 1 16.83 4.2 A 23.27 23.27 0 0 1 -16.83 4.2 Z';

/**
 * The lemon, alone: favicon-sized mark. Decorative next to the wordmark. `holed` (default) is
 * the "citron troué"; `solid` the same lemon without its hole (the header's logo).
 */
export function LemonMark({
  size = 22,
  variant = 'holed',
}: {
  size?: number;
  variant?: 'holed' | 'solid';
}) {
  // One clip path per instance: two marks on a page must not share an id.
  const clipId = `lemon-hole-${useId().replace(/[^\w-]/g, '')}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="-50 -50 100 100"
      aria-hidden="true"
      className={styles.mark}
    >
      {variant === 'solid' ? (
        <g transform="rotate(-28)">
          <path d={`${TIPS} ${OUTER}`} className={styles.peel} />
          <path d={`${TIPS} ${OUTER}`} className={styles.outline} />
        </g>
      ) : (
        <>
          <defs>
            <clipPath id={clipId}>
              <path d={HOLE} />
            </clipPath>
          </defs>
          <g transform="rotate(-28)">
            <path d={TIPS} className={styles.peel} />
            <path
              d={`${OUTER} ${HOLE}`}
              fillRule="evenodd"
              className={styles.peel}
            />
            <path
              d={WALL}
              fillRule="evenodd"
              clipPath={`url(#${clipId})`}
              className={styles.wall}
            />
            <path d={`${TIPS} ${OUTER} ${HOLE}`} className={styles.outline} />
          </g>
        </>
      )}
    </svg>
  );
}

export type LogoProps = {
  size?: 'md' | 'lg';
  /**
   * `always` (default) shows the word; `wide` keeps only the lemon on a phone (under 544 px),
   * to make room in a crowded header. The word is then visually hidden, still read aloud.
   */
  wordmark?: 'always' | 'wide';
  className?: string;
};

/** The solid lemon and the wordmark, in the serif. */
export function Logo({
  size = 'md',
  wordmark = 'always',
  className,
}: LogoProps) {
  return (
    <span className={cx(styles.logo, styles[size], className)}>
      <LemonMark size={size === 'lg' ? 28 : 22} variant="solid" />
      <span className={styles.wordmarkWide}>Accueil</span>
    </span>
  );
}
