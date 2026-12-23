import { getPackage } from '../data/packages'
import type { CartLine } from './types'

export function lineNeedsFiles(line: CartLine) {
  const pkg = getPackage(line.packageId)
  return pkg.uploads.some((upload) => upload.required && !line.files.some((file) => file.uploadId === upload.id))
}
