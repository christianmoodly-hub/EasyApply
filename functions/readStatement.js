const { HttpsError } = require('firebase-functions/v2/https')
const { getStorage } = require('firebase-admin/storage')
const vision = require('@google-cloud/vision')
const pdfParse = require('pdf-parse')

const { parseStatementText } = require('./parseStatement')

function isPdf(contentType, path) {
  return String(contentType || '').includes('pdf') || String(path || '').toLowerCase().endsWith('.pdf')
}

function isImage(contentType, path) {
  const type = String(contentType || '').toLowerCase()
  if (type.startsWith('image/')) return true
  return /\.(jpe?g|png|webp|gif|bmp|tiff?)$/i.test(path || '')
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
  const [buffer] = await file.download()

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

module.exports = { readStatementHandler }
