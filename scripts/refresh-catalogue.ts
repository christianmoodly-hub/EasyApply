import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { catalogueDir, readCatalogue } from '../journey/catalogue/sheet'
import { csvCell, draftMonth, findClosingDates, guessField, pageTitle } from '../journey/catalogue/refresh'

/**
 * Monthly catalogue refresh. Run once a month:
 *   npm run catalogue:refresh
 * Writes data/catalogue/drafts/ only. It does not publish to Firestore.
 * Review the drafts, copy the rows you have checked into the sheets, set verifiedOn, then:
 *   npm run catalogue:check
 *   npx vite-node scripts/import-catalogue.ts --import
 *
 * Pass --dates to also read each institution's application page for closing dates.
 */

const allowlistPath = fileURLToPath(new URL('../data/catalogue/crawl-allowlist.txt', import.meta.url))
const draftDir = fileURLToPath(new URL('../data/catalogue/drafts/', import.meta.url))

function allowlist() {
  return readFileSync(allowlistPath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
}

async function fetchText(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000), headers: { 'user-agent': 'ApplyReady catalogue refresh' } })
  if (!response.ok) throw new Error(`${response.status}`)
  return response.text()
}

const month = draftMonth()
mkdirSync(draftDir, { recursive: true })

const bursaryRows = ['title,sponsor,closingDate,url,field,notes']
for (const url of allowlist()) {
  try {
    const html = await fetchText(url)
    const title = pageTitle(html) || url
    const dates = findClosingDates(html)
    bursaryRows.push([csvCell(title), '', dates[0] ?? '', csvCell(url), guessField(`${title} ${html.slice(0, 4000)}`), 'Draft only. Check the page before publishing.'].join(','))
  } catch (error) {
    bursaryRows.push(['', '', '', csvCell(url), '', csvCell(`Could not read this page: ${error instanceof Error ? error.message : 'unknown'}`)].join(','))
  }
}
writeFileSync(`${draftDir}/bursaries-${month}.csv`, `${bursaryRows.join('\n')}\n`)

if (process.argv.includes('--dates')) {
  const dateRows = ['id,url,closingDate']
  const catalogue = readCatalogue(catalogueDir())
  for (const institution of catalogue.institutions) {
    try {
      const html = await fetchText(institution.applicationUrl)
      const dates = findClosingDates(html)
      if (dates.length === 0) dateRows.push([institution.id, csvCell(institution.applicationUrl), ''].join(','))
      for (const date of dates) dateRows.push([institution.id, csvCell(institution.applicationUrl), date].join(','))
    } catch (error) {
      dateRows.push([institution.id, csvCell(institution.applicationUrl), csvCell(error instanceof Error ? error.message : 'unread')].join(','))
    }
  }
  writeFileSync(`${draftDir}/dates-${month}.csv`, `${dateRows.join('\n')}\n`)
}

console.log(`Drafts written in data/catalogue/drafts for ${month}. They are not published.`)
