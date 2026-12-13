import { readCatalogue } from '../journey/catalogue/sheet'

const catalogue = readCatalogue()

const missing = catalogue.programmes.filter((item) => item.paths.length === 0 || !item.sourceUrl || !item.verifiedOn)
if (missing.length > 0) {
  console.error(missing.map((item) => item.id).join('\n'))
  process.exit(1)
}

console.log(`${catalogue.institutions.length} institutions, ${catalogue.programmes.length} programmes, ${catalogue.bursaries.length} bursaries.`)

if (!process.argv.includes('--import')) {
  console.log('Checked only. Run with --import after you review the sheets.')
  process.exit(0)
}

const admin = await import('firebase-admin')
if (!admin.apps.length) admin.initializeApp()
const db = admin.firestore()
for (const institution of catalogue.institutions) await db.collection('institutions').doc(institution.id).set(institution)
for (const programme of catalogue.programmes) await db.collection('programmes').doc(programme.id).set(programme)
for (const bursary of catalogue.bursaries) await db.collection('bursaries').doc(bursary.id).set(bursary)
console.log('Imported.')
