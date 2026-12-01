import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import multer from 'multer'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const UPLOADS_ROOT = path.resolve(__dirname, '..', 'uploads')

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
  'application/pdf',
])

export function createUploader(subFolder, { imagesOnly = false } = {}) {
  const targetDir = path.join(UPLOADS_ROOT, subFolder)
  fs.mkdirSync(targetDir, { recursive: true })

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, targetDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase()
      const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`
      cb(null, safeName)
    },
  })

  return multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (imagesOnly && !file.mimetype.startsWith('image/')) {
        return cb(new Error('Only image files are allowed'))
      }
      if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        return cb(new Error('Unsupported file type. Allowed: JPG, PNG, WEBP, SVG, PDF'))
      }
      return cb(null, true)
    },
  })
}
