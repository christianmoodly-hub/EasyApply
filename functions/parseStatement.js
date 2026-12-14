const { byCode, matchCandidates } = require('./subjects')

function normalize(text) {
  return String(text || '')
    .replace(/\r/g, '\n')
    .replace(/[|•·]/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
}

/**
 * Find a percentage near a subject name match.
 * Prefer a whole number 0–100 after the name on the same line, or on the next short span.
 */
function percentNear(haystack, index, labelLength) {
  const start = index + labelLength
  const window = haystack.slice(start, start + 48)
  const sameLine = window.split('\n')[0] || ''
  const patterns = [
    /(?:^|[\s:])(\d{1,3})\s*%/,
    /(?:^|[\s:])(\d{1,3})(?:\s|$)/,
  ]
  for (const pattern of patterns) {
    const match = sameLine.match(pattern)
    if (!match) continue
    const value = Number(match[1])
    if (Number.isInteger(value) && value >= 0 && value <= 100) return value
  }
  const next = haystack.slice(start, start + 80).match(/(?:^|[\s:])(\d{1,3})\s*%/)
  if (next) {
    const value = Number(next[1])
    if (Number.isInteger(value) && value >= 0 && value <= 100) return value
  }
  return null
}

/**
 * @param {string} text
 * @returns {{ subjects: { code: string, name: string, percent: number }[], unmatched: string[], note: string }}
 */
function parseStatementText(text) {
  const raw = normalize(text)
  const lower = raw.toLowerCase()
  const found = []
  const usedRanges = []
  const unmatched = []

  function overlaps(start, end) {
    return usedRanges.some((range) => start < range.end && end > range.start)
  }

  for (const candidate of matchCandidates()) {
    let from = 0
    while (from < lower.length) {
      const at = lower.indexOf(candidate.label, from)
      if (at < 0) break
      const end = at + candidate.label.length
      from = end
      if (overlaps(at, end)) continue
      // Avoid matching inside a longer word (e.g. "cat" in "application")
      const before = at === 0 ? ' ' : lower[at - 1]
      const after = end >= lower.length ? ' ' : lower[end]
      if (/[a-z0-9]/.test(before) || /[a-z]/.test(after)) continue

      const percent = percentNear(raw, at, candidate.label.length)
      const code = candidate.codes.find((item) => !found.some((row) => row.code === item)) || candidate.codes[0]
      if (found.some((row) => row.code === code)) continue
      usedRanges.push({ start: at, end })
      if (percent === null) {
        unmatched.push(byCode(code)?.name || candidate.label)
        continue
      }
      const subject = byCode(code)
      found.push({ code, name: subject?.name || candidate.label, percent })
      break
    }
  }

  found.sort((a, b) => a.name.localeCompare(b.name))

  let note = ''
  if (found.length === 0 && unmatched.length === 0) {
    note = 'We could not find subject marks in that file. Please type them.'
  } else if (found.length === 0 && unmatched.length > 0) {
    note = 'We found subject names but not clear percentages. Please type the marks.'
  } else if (unmatched.length > 0) {
    note = `Check every mark. We could not read a percentage for: ${unmatched.slice(0, 6).join(', ')}.`
  } else {
    note = 'Check every subject and mark below. Change anything that is wrong, then save.'
  }

  return { subjects: found, unmatched, note }
}

module.exports = { parseStatementText, normalize }
