const { onCall, HttpsError } = require('firebase-functions/v2/https')
const { initializeApp } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')
const { getStorage } = require('firebase-admin/storage')
const { getAuth } = require('firebase-admin/auth')
const { readStatementHandler } = require('./readStatement')

initializeApp()

async function deletePrefix(bucket, prefix) {
  const [files] = await bucket.getFiles({ prefix })
  await Promise.all(files.map((file) => file.delete().catch(() => undefined)))
}

exports.deleteAccount = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  const uid = request.auth.uid
  const db = getFirestore()
  const orders = await db.collection('orders').where('uid', '==', uid).get()
  let batch = db.batch()
  let count = 0
  for (const item of orders.docs) {
    batch.delete(item.ref)
    count += 1
    if (count === 400) {
      await batch.commit()
      batch = db.batch()
      count = 0
    }
  }
  batch.delete(db.collection('users').doc(uid))
  batch.delete(db.collection('statementReadLimits').doc(uid))
  await batch.commit()
  const bucket = getStorage().bucket()
  await deletePrefix(bucket, `orders/${uid}/`)
  await deletePrefix(bucket, `users/${uid}/`)
  await getAuth().deleteUser(uid)
  return { deleted: true }
})

exports.readStatement = onCall(
  {
    timeoutSeconds: 120,
    memory: '512MiB',
  },
  readStatementHandler,
)
