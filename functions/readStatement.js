const { HttpsError } = require('firebase-functions/v2/https')
const { getFirestore } = require('firebase-admin/firestore')
const { getStorage } = require('firebase-admin/storage')
const vision = require('@google-cloud/vision')
const pdfParse = require('pdf-parse')

const { parseStatementText } = require('./parseStatement')

const MAX_STATEMENT_BYTES = 10 * 1024 * 1024
const DAILY_READ_LIMIT = 5
const LIMIT_MESSAGE = "You've used today's limit. You can still type your marks."
const LIMIT_COLLECTION = 'statementReadLimits'

function isPdf(contentType, path) {
  return String(contentType || '').includes('pdf') || String(path || '').toLowerCase().endsWith('.pdf')
}

function isImage(contentType, path) {
  const type = String(contentType || '').toLowerCase()
  if (type.startsWith('image/')) return true
  return /\.(jpe?g|png|webp|gif|bmp|tiff?)$/i.test(path || '')
}

function isAllowedStatement(contentType, path) {
  return isPdf(contentType, path) || isImage(contentType, path)
}

function statementSizeBytes(meta, buffer) {
  const fromMeta = Number(meta?.size)
  const fromBuffer = buffer ? buffer.length : 0
  if (Number.isFinite(fromMeta) && fromMeta >= 0) return Math.max(fromMeta, fromBuffer)
  return fromBuffer
}

function johannesburgDay(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Johannesburg',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/**
 * Count one statement read for this user on the Johannesburg calendar day.
 * The counter lives at statementReadLimits/{uid}, which clients cannot write.
 *
 * @param {FirebaseFirestore.Firestore} db
 * @param {string} uid
 * @param {Date} [now]
 */
async function consumeDailyRead(db, uid, now = new Date()) {
  const ref = db.collection(LIMIT_COLLECTION).doc(uid)
  const day = johannesburgDay(now)
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    const data = snap.exists ? snap.data() || {} : {}
    const count = data.day === day ? Number(data.count) || 0 : 0
    if (count >= DAILY_READ_LIMIT) {
      const error = new Error(LIMIT_MESSAGE)
      error.code = 'resource-exhausted'
      throw error
    }
    tx.set(ref, { day, count: count + 1 })
  })
}

async function textFromImage(buffer) {
  const client = new vision.ImageAnnotatorClient()
  const [result] = await client.documentTextDetection({ image: { content: buffer } })
  return result.fullTextAnnotation?.text || result.textAnnotations?.[0]?.description || ''
}

async function textFromPdfBuffer(buffer) {
  try {
    const data = await pdfParse(buffer)
    const text = String(data.text || '').trim()
    if (text.length >= 40) return text
  } catch {
    // Fall through to Vision for scanned PDFs.
  }
  return ''
}

async function textFromPdfViaVision(bucket, storagePath, uid) {
  const client = new vision.ImageAnnotatorClient()
  const gcsSourceUri = `gs://${bucket.name}/${storagePath}`
  const outPrefix = `users/${uid}/ocr-tmp/${Date.now()}/`
  const request = {
    requests: [
      {
        inputConfig: {
          mimeType: 'application/pdf',
          gcsSource: { uri: gcsSourceUri },
        },
        features: [{ type: 'DOCUMENT_TEXT_DETECTION' }],
        outputConfig: {
          gcsDestination: { uri: `gs://${bucket.name}/${outPrefix}` },
          batchSize: 5,
        },
      },
    ],
  }
  const [operation] = await client.asyncBatchAnnotateFiles(request)
  const [filesResponse] = await operation.promise()
  const responses = filesResponse.responses || []
  const destination = responses[0]?.outputConfig?.gcsDestination?.uri || `gs://${bucket.name}/${outPrefix}`
  const prefix = destination.replace(`gs://${bucket.name}/`, '')
  const [files] = await bucket.getFiles({ prefix })
  let text = ''
  for (const file of files) {
    if (!file.name.endsWith('.json')) continue
    const [body] = await file.download()
    const json = JSON.parse(body.toString('utf8'))
    const pages = json.responses || []
    for (const page of pages) {
      text += `${page.fullTextAnnotation?.text || ''}\n`
    }
  }
  await Promise.all(files.map((file) => file.delete().catch(() => undefined)))
  return text
}

/**
 * @param {{ auth?: { uid: string }, data?: { path?: string } }} request
 */
async function readStatementHandler(request) {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  const uid = request.auth.uid
  const storagePath = typeof request.data?.path === 'string' ? request.data.path.trim() : ''
  const allowed = `users/${uid}/statements/`
  if (!storagePath.startsWith(allowed) || storagePath.includes('..')) {
    throw new HttpsError('invalid-argument', 'That file is not available for reading.')
  }

  const bucket = getStorage().bucket()
  const file = bucket.file(storagePath)
  const [exists] = await file.exists()
  if (!exists) throw new HttpsError('not-found', 'Upload the statement first, then try again.')

  const [meta] = await file.getMetadata()
  const contentType = meta.contentType || ''
  if (statementSizeBytes(meta) > MAX_STATEMENT_BYTES) {
    throw new HttpsError('invalid-argument', 'That file is larger than 10 MB. You can still type your marks.')
  }
  if (!isAllowedStatement(contentType, storagePath)) {
    throw new HttpsError('invalid-argument', 'Use a PDF or a photo of your statement.')
  }

  const [buffer] = await file.download()
  if (statementSizeBytes(meta, buffer) > MAX_STATEMENT_BYTES) {
    throw new HttpsError('invalid-argument', 'That file is larger than 10 MB. You can still type your marks.')
  }

  try {
    await consumeDailyRead(getFirestore(), uid)
  } catch (error) {
    if (error && error.code === 'resource-exhausted') {
      throw new HttpsError('resource-exhausted', LIMIT_MESSAGE)
    }
    throw error
  }

  let text = ''
  try {
    if (isPdf(contentType, storagePath)) {
      text = await textFromPdfBuffer(buffer)
      if (!text.trim()) text = await textFromPdfViaVision(bucket, storagePath, uid)
    } else if (isImage(contentType, storagePath)) {
      text = await textFromImage(buffer)
    } else {
      throw new HttpsError('invalid-argument', 'Use a PDF or a photo of your statement.')
    }
  } catch (error) {
    if (error instanceof HttpsError) throw error
    console.error('readStatement extract failed', error)
    const detail = String(error?.message || error || '')
    if (/PERMISSION_DENIED|Vision API has not been used|vision\.googleapis\.com/i.test(detail)) {
      throw new HttpsError(
        'failed-precondition',
        'Document reading is not switched on for this project yet. You can still type your marks.',
      )
    }
    throw new HttpsError('internal', 'We could not read that file. You can still type your marks.')
  }

  if (!String(text).trim()) {
    throw new HttpsError('failed-precondition', 'No text was found. Try a clearer photo, or type your marks.')
  }

  return parseStatementText(text)
}

module.exports = {
  readStatementHandler,
  consumeDailyRead,
  isAllowedStatement,
  statementSizeBytes,
  johannesburgDay,
  MAX_STATEMENT_BYTES,
  DAILY_READ_LIMIT,
  LIMIT_MESSAGE,
  LIMIT_COLLECTION,
}
