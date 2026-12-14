const MONTHS: Record<string, string> = {
  january: '01',
  february: '02',
  march: '03',
  april: '04',
  may: '05',
  june: '06',
  july: '07',
  august: '08',
  september: '09',
  october: '10',
  november: '11',
  december: '12',
}

export function draftMonth(date = new Date()) {
  return date.toISOString().slice(0, 7)
}

export function pageTitle(html: string) {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i)
  return (match?.[1] ?? '').replace(/\s+/g, ' ').trim()
}

export function guessField(text: string) {
  const rules: [RegExp, string][] = [
    [/engineer|science|math/i, 'stem'],
    [/teach|education|funza/i, 'education'],
    [/account|commerce|business|finance/i, 'business'],
    [/computer|information technology|software/i, 'digital'],
    [/nurs|health|medic/i, 'health'],
    [/law|legal/i, 'law_security'],
    [/art|design/i, 'creative'],
    [/agricultur/i, 'agriculture'],
    [/hotel|tourism|hospitality/i, 'services'],
    [/artisan|trade|tvet|college/i, 'trades'],
  ]
  for (const [pattern, field] of rules) if (pattern.test(text)) return field
  return 'all'
}

export function findClosingDates(text: string) {
  const found = new Set<string>()
  for (const match of text.matchAll(/\b(20\d{2})-(\d{2})-(\d{2})\b/g)) found.add(`${match[1]}-${match[2]}-${match[3]}`)
  for (const match of text.matchAll(/\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})\b/gi)) {
    const month = MONTHS[match[2].toLowerCase()]
    const day = match[1].padStart(2, '0')
    found.add(`${match[3]}-${month}-${day}`)
  }
  return [...found].sort()
}

export function csvCell(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`
  return value
}
