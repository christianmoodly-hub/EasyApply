import { readFileSync } from 'node:fs'

import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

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

const useEmulator = process.argv.includes('--emulator') || Boolean(process.env.FIRESTORE_EMULATOR_HOST)
if (useEmulator && !process.env.FIRESTORE_EMULATOR_HOST) {
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
}
const projectId = useEmulator
  ? 'demo-easyapply'
  : (JSON.parse(readFileSync(new URL('../.firebaserc', import.meta.url), 'utf8')).projects.default as string)

async function publishCatalogue() {
  if (!getApps().length) {
    initializeApp(useEmulator ? { projectId } : { credential: applicationDefault(), projectId })
  }

  const db = getFirestore()
  const writes = [
    ...catalogue.institutions.map((item) => ({ collection: 'institutions', id: item.id, data: item })),
    ...catalogue.programmes.map((item) => ({ collection: 'programmes', id: item.id, data: item })),
    ...catalogue.bursaries.map((item) => ({ collection: 'bursaries', id: item.id, data: item })),
    ...catalogue.careers.map((item) => ({ collection: 'careers', id: item.id, data: item })),
  ]

  for (let index = 0; index < writes.length; index += 400) {
    const batch = db.batch()
    for (const item of writes.slice(index, index + 400)) {
      batch.set(db.collection(item.collection).doc(item.id), item.data)
    }
    await batch.commit()
  }
  console.log('Imported.')
}

try {
  await publishCatalogue()
} catch (error) {
  console.error(
    useEmulator
      ? 'Import failed. Start the Firestore emulator, then run the emulator catalogue import again.'
      : 'Import failed. Sign in with gcloud auth application-default login, or set GOOGLE_APPLICATION_CREDENTIALS to a service-account JSON path.',
  )
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
