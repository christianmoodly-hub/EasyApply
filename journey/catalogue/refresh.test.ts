import { describe, expect, it } from 'vitest'

import { findClosingDates, guessField, pageTitle } from './refresh'

describe('catalogue refresh drafts', () => {
  it('reads a closing date and a field without publishing a score', () => {
    const html = '<title>NSFAS applications</title><p>Applications close on 31 October 2026 for students in accounting.</p>'
    expect(pageTitle(html)).toBe('NSFAS applications')
    expect(findClosingDates(html)).toEqual(['2026-10-31'])
    expect(guessField(html)).toBe('business')
  })
})
