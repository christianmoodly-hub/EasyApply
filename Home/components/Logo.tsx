import React from 'react'

/** Navy rounded square, amber document with three navy lines, navy check badge. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="ApplyReady logo">
      <rect width="64" height="64" rx="14" fill="#102A43" />
      <path d="M17 11h22l8 8v31a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2V13a2 2 0 0 1 2-2z" fill="#FFB703" />
      <rect x="21" y="22" width="18" height="3.5" fill="#102A43" />
      <rect x="21" y="30" width="20" height="3.5" fill="#102A43" />
      <rect x="21" y="38" width="12" height="3.5" fill="#102A43" />
      <circle cx="45" cy="47" r="10" fill="#102A43" stroke="#FFB703" strokeWidth="2.5" />
      <path d="M40.5 47.2l3.2 3.2 6-6.4" fill="none" stroke="#FFB703" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export const logoSvgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#102A43"/><path d="M17 11h22l8 8v31a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2V13a2 2 0 0 1 2-2z" fill="#FFB703"/><rect x="21" y="22" width="18" height="3.5" fill="#102A43"/><rect x="21" y="30" width="20" height="3.5" fill="#102A43"/><rect x="21" y="38" width="12" height="3.5" fill="#102A43"/><circle cx="45" cy="47" r="10" fill="#102A43" stroke="#FFB703" stroke-width="2.5"/><path d="M40.5 47.2l3.2 3.2 6-6.4" fill="none" stroke="#FFB703" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`
