import React from 'react'

/**
 * Flat tilted CV page with an offset solid "shadow" block (no blur).
 * shadow="navy" for amber backgrounds, "raised" for navy backgrounds.
 */
export function CvIllustration({ shadow = 'navy', className = '' }: { shadow?: 'navy' | 'raised'; className?: string }) {
  const shadowFill = shadow === 'navy' ? 'var(--color-navy)' : 'var(--color-navy-raised)'
  return (
    <svg viewBox="0 0 320 380" className={className} role="img" aria-label="Illustration of a finished, approved CV">
      <g transform="rotate(-6 160 190)">
        {/* offset shadow block */}
        <rect x="58" y="44" width="220" height="296" fill={shadowFill} />
        {/* page */}
        <rect x="40" y="26" width="220" height="296" fill="var(--color-paper)" />
        {/* photo + name */}
        <circle cx="82" cy="72" r="22" fill="var(--color-navy)" />
        <rect x="116" y="58" width="116" height="14" fill="var(--color-navy)" />
        <rect x="116" y="80" width="76" height="8" fill="var(--color-line)" />
        {/* body lines */}
        <rect x="62" y="122" width="70" height="9" fill="var(--color-navy)" />
        <rect x="62" y="140" width="176" height="7" fill="var(--color-line)" />
        <rect x="62" y="154" width="160" height="7" fill="var(--color-line)" />
        <rect x="62" y="168" width="170" height="7" fill="var(--color-line)" />
        <rect x="62" y="196" width="84" height="9" fill="var(--color-navy)" />
        <rect x="62" y="214" width="176" height="7" fill="var(--color-line)" />
        <rect x="62" y="228" width="140" height="7" fill="var(--color-line)" />
        <rect x="62" y="242" width="164" height="7" fill="var(--color-line)" />
        <rect x="62" y="256" width="110" height="7" fill="var(--color-line)" />
        {/* approval badge */}
        <circle cx="256" cy="316" r="34" fill="var(--color-navy)" />
        <path
          d="M240 316l11 11 21-22"
          fill="none"
          stroke="var(--color-amber)"
          strokeWidth="8"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      </g>
    </svg>
  )
}
