import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const candidates = [
  path.join(os.homedir(), '.config', 'configstore', 'firebase-tools.json'),
  path.join(process.env.APPDATA || '', 'configstore', 'firebase-tools.json'),
  path.join(process.env.APPDATA || '', 'firebase', 'firebase-tools.json'),
]

const configPath = candidates.find((candidate) => candidate && fs.existsSync(candidate))
if (!configPath) {
  console.error('missing-cli-credentials')
  process.exit(1)
}

const config = JSON.parse(fs.readFileSync(configPath, 'utf8'))
let accessToken = config.tokens?.access_token
const refreshToken = config.tokens?.refresh_token
const expiresAt = config.tokens?.expires_at || 0

if (!accessToken || Date.now() > expiresAt - 60_000) {
  if (!refreshToken) {
    console.error('missing-refresh-token')
    process.exit(1)
  }
  const body = new URLSearchParams({
    client_id: '563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com',
    client_secret: 'j9iVZfS8kkCEFUPaAeJV0sAi',
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  })
  const refreshed = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  const refreshedJson = await refreshed.json()
  if (!refreshed.ok) {
    console.error('refresh-failed', refreshed.status, refreshedJson.error || 'unknown')
    process.exit(1)
  }
  accessToken = refreshedJson.access_token
}

async function call(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  const text = await response.text()
  let body = text
  try {
    body = JSON.parse(text)
  } catch {
    body = text.slice(0, 500)
  }
  return { status: response.status, body }
}

const projectId = 'easyapply-8d69f'
const projectNumber = '446977742616'

const billing = await call(`https://cloudbilling.googleapis.com/v1/projects/${projectId}/billingInfo`)
console.log('billing-info', billing.status, billing.body?.billingAccountName || billing.body?.error?.message || billing.body?.billingEnabled)

const accounts = await call('https://cloudbilling.googleapis.com/v1/billingAccounts')
const names = Array.isArray(accounts.body?.billingAccounts)
  ? accounts.body.billingAccounts.map((account) => `${account.name} ${account.displayName} ${account.open}`).join(' | ')
  : accounts.body?.error?.message
console.log('billing-accounts', accounts.status, names || 'none')

const enableCloudStorage = await call(
  `https://serviceusage.googleapis.com/v1/projects/${projectId}/services/storage.googleapis.com:enable`,
  { method: 'POST' },
)
console.log(
  'enable-cloud-storage',
  enableCloudStorage.status,
  typeof enableCloudStorage.body === 'object' ? enableCloudStorage.body.error?.message || 'ok' : enableCloudStorage.body,
)

const locations = await call(`https://firebase.googleapis.com/v1beta1/projects/${projectId}/availableLocations`)
const locationIds = Array.isArray(locations.body?.locations) ? locations.body.locations.map((item) => item.locationId).join(',') : ''
console.log('available-locations', locations.status, locationIds || (locations.body?.error?.message ?? 'none'))

const project = await call(`https://firebase.googleapis.com/v1beta1/projects/${projectId}`)
console.log('project-resources', project.status, project.body?.resources ? JSON.stringify(project.body.resources) : project.body?.error?.message)

const defaultLocation = await call(`https://firebase.googleapis.com/v1beta1/projects/${projectId}/defaultLocation:finalize`, {
  method: 'POST',
  body: JSON.stringify({ locationId: 'africa-south1' }),
})
console.log(
  'default-location',
  defaultLocation.status,
  typeof defaultLocation.body === 'object' ? defaultLocation.body.error?.message || defaultLocation.body.name || 'ok' : defaultLocation.body,
)

const lookup = await call(`https://firebasestorage.googleapis.com/v1alpha/projects/${projectId}/defaultBucket`)
console.log('lookup-bucket', lookup.status, typeof lookup.body === 'object' ? lookup.body.error?.message || lookup.body.bucket?.name || 'ok' : lookup.body)

const bucket = await call(`https://firebasestorage.googleapis.com/v1alpha/projects/${projectId}/defaultBucket`, {
  method: 'POST',
  body: JSON.stringify({ location: 'us-central1' }),
})
console.log('create-default-bucket', bucket.status, typeof bucket.body === 'object' ? bucket.body.error?.message || bucket.body.name || bucket.body.bucket?.name || 'ok' : bucket.body)

const cloudBucket = await call(`https://storage.googleapis.com/storage/v1/b?project=${projectId}`, {
  method: 'POST',
  body: JSON.stringify({
    name: 'easyapply-8d69f.firebasestorage.app',
    location: 'africa-south1',
  }),
})
console.log(
  'create-gcs-bucket',
  cloudBucket.status,
  typeof cloudBucket.body === 'object' ? cloudBucket.body.error?.message || cloudBucket.body.name || 'ok' : cloudBucket.body,
)

const auth = await call(
  `https://identitytoolkit.googleapis.com/admin/v2/projects/${projectId}/config?updateMask=signIn.anonymous.enabled`,
  {
    method: 'PATCH',
    body: JSON.stringify({ signIn: { anonymous: { enabled: true } } }),
  },
)
console.log('anonymous-auth', auth.status, typeof auth.body === 'object' ? auth.body.error?.message || auth.body.signIn?.anonymous?.enabled : auth.body)
