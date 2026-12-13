import { signInAnonymously } from 'firebase/auth'
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { ref, uploadBytes } from 'firebase/storage'

import { getPackage, MAX_UPLOAD_BYTES } from '../data/packages'
import type { CartLine } from '../cart/types'
import { getFirebase } from './firebase'

const ALLOWED_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
])

function contentTypeFor(file: File) {
  if (file.type && ALLOWED_TYPES.has(file.type)) return file.type
  const name = file.name.toLowerCase()
  if (name.endsWith('.pdf')) return 'application/pdf'
  if (name.endsWith('.doc')) return 'application/msword'
  if (name.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg'
  if (name.endsWith('.png')) return 'image/png'
  return ''
}

function safeName(name: string) {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/_+/g, '_')
  return cleaned.slice(-80) || 'document'
}

export function lineNeedsFiles(line: CartLine) {
  const pkg = getPackage(line.packageId)
  return pkg.uploads.some((upload) => upload.required && !line.files.some((file) => file.uploadId === upload.id))
}

export async function placeOrder(lines: CartLine[]) {
  if (lines.length === 0) throw new Error('Your cart is empty.')
  if (lines.some(lineNeedsFiles)) {
    throw new Error('A document is missing. Open the package and upload it again.')
  }

  for (const line of lines) {
    for (const item of line.files) {
      if (item.file.size > MAX_UPLOAD_BYTES) throw new Error(`${item.file.name} is larger than 10 MB.`)
      if (!contentTypeFor(item.file)) throw new Error(`${item.file.name} must be a PDF, Word file, or image.`)
    }
  }

  const { auth, db, storage } = getFirebase()
  const credential = auth.currentUser ? { user: auth.currentUser } : await signInAnonymously(auth)
  const uid = credential.user.uid
  const orderRef = doc(collection(db, 'orders'))
  const orderId = orderRef.id

  const files: { lineId: string; uploadId: string; name: string; path: string; contentType: string; size: number }[] = []

  for (const line of lines) {
    for (const item of line.files) {
      const contentType = contentTypeFor(item.file)
      const path = `orders/${uid}/${orderId}/${line.lineId}-${item.uploadId}-${safeName(item.file.name)}`
      await uploadBytes(ref(storage, path), item.file, { contentType })
      files.push({
        lineId: line.lineId,
        uploadId: item.uploadId,
        name: item.file.name,
        path,
        contentType,
        size: item.file.size,
      })
    }
  }

  const total = lines.reduce((sum, line) => sum + getPackage(line.packageId).price, 0)

  await setDoc(orderRef, {
    uid,
    status: 'received',
    total,
    createdAt: serverTimestamp(),
    items: lines.map((line) => {
      const pkg = getPackage(line.packageId)
      return {
        lineId: line.lineId,
        packageId: line.packageId,
        packageName: pkg.name,
        price: pkg.price,
        applicantName: line.applicantName.trim(),
        detail: line.detail.trim(),
        cvDetails: line.cvDetails ?? {},
      }
    }),
    files,
  })

  return orderId
}
