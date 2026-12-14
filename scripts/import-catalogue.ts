import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

import { readCatalogue } from '../journey/catalogue/sheet'

const catalogue = readCatalogue()

const missing = catalogue.programmes.filter((item) => {
  if (!item.sourceUrl || !item.verifiedOn) return true
  if (item.scoringMethod === 'unchecked' || item.scoringMethod === 'ncv' || item.scoringMethod === 'report191') return false
  return item.paths.length === 0
})
if (missing.length > 0) {
  console.error(missing.map((item) => item.id).join('\n'))
  process.exit(1)
}
const bareCareers = catalogue.careers.filter((item) => !item.sourceUrl || !item.verifiedOn)
if (bareCareers.length > 0) {
  console.error(bareCareers.map((item) => item.id).join('\n'))
  process.exit(1)
}

console.log(`${catalogue.institutions.length} institutions, ${catalogue.programmes.length} programmes, ${catalogue.careers.length} careers, ${catalogue.bursaries.length} bursaries.`)

if (!process.argv.includes('--import')) {
  console.log('Checked only. Run with --import after you review the sheets.')
  process.exit(0)
}

const projectId = JSON.parse(readFileSync(new URL('../.firebaserc', import.meta.url), 'utf8')).projects.default as string

function firestoreValue(value: unknown): Record<string, unknown> {
  if (value == null) return { nullValue: null }
  if (typeof value === 'string') return { stringValue: value }
  if (typeof value === 'boolean') return { booleanValue: value }
  if (typeof value === 'number') return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value }
  if (Array.isArray(value)) return { arrayValue: { values: value.map((item) => firestoreValue(item)) } }
  if (typeof value === 'object') {
    const fields: Record<string, unknown> = {}
    for (const [key, entry] of Object.entries(value)) fields[key] = firestoreValue(entry)
    return { mapValue: { fields } }
  }
  throw new Error('Cannot store this catalogue value.')
}

function documentFields(value: object) {
  const encoded = firestoreValue(value)
  return (encoded.mapValue as { fields: Record<string, unknown> }).fields
}

async function publishWithCli() {
  const configPath = join(homedir(), '.config', 'configstore', 'firebase-tools.json')
  const stored = JSON.parse(readFileSync(configPath, 'utf8')) as { tokens?: { access_token?: string; expires_at?: number } }
  const token = stored.tokens?.access_token
  if (!token || (stored.tokens?.expires_at ?? 0) < Date.now()) {
    console.error('The Firebase sign-in has expired. Run firebase login, then import again.')
    process.exit(1)
  }
  const writes = [
    ...catalogue.institutions.map((item) => ({ collection: 'institutions', id: item.id, data: item })),
    ...catalogue.programmes.map((item) => ({ collection: 'programmes', id: item.id, data: item })),
    ...catalogue.bursaries.map((item) => ({ collection: 'bursaries', id: item.id, data: item })),
    ...catalogue.careers.map((item) => ({ collection: 'careers', id: item.id, data: item })),
  ]
  for (let index = 0; index < writes.length; index += 400) {
    const batch = writes.slice(index, index + 400)
    const response = await fetch(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:commit`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        writes: batch.map((item) => ({
          update: {
            name: `projects/${projectId}/databases/(default)/documents/${item.collection}/${item.id}`,
            fields: documentFields(item.data),
          },
        })),
      }),
    })
    if (!response.ok) {
      console.error(`Import failed (${response.status}).`)
      process.exit(1)
    }
  }
  console.log('Imported.')
}

try {
  const admin = await import('firebase-admin')
  if (!admin.apps.length) admin.initializeApp()
  const db = admin.firestore()
  for (const institution of catalogue.institutions) await db.collection('institutions').doc(institution.id).set(institution)
  for (const programme of catalogue.programmes) await db.collection('programmes').doc(programme.id).set(programme)
  for (const bursary of catalogue.bursaries) await db.collection('bursaries').doc(bursary.id).set(bursary)
  for (const career of catalogue.careers) await db.collection('careers').doc(career.id).set(career)
  console.log('Imported.')
} catch {
  await publishWithCli()
}
