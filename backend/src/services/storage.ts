import { supabaseAdmin } from '../config/supabase'
import { ApiError } from '../utils/http'

export const PRODUCT_IMAGES_BUCKET = 'product-images'

const IMAGE_TYPES = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
} as const

type AllowedImageMime = keyof typeof IMAGE_TYPES

/** Reads the leading bytes to confirm the file really matches its declared type. */
function matchesImageSignature(buffer: Buffer, mime: AllowedImageMime): boolean {
  if (buffer.length < 12) return false

  if (mime === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    )
  }

  if (mime === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }

  return (
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  )
}

/**
 * Validates the declared MIME type and the file signature.
 * Returns the MIME type and a safe extension derived from it.
 */
export function resolveImageType(file: Express.Multer.File): {
  mime: AllowedImageMime
  extension: string
} {
  const mime = (file.mimetype ?? '').toLowerCase() as AllowedImageMime

  if (!(mime in IMAGE_TYPES)) {
    throw new ApiError(
      415,
      'El formato de la imagen no es compatible. Usa PNG, JPG o WebP',
    )
  }

  if (!file.buffer || file.buffer.length === 0) {
    throw new ApiError(400, 'El archivo de imagen está vacío')
  }

  if (!matchesImageSignature(file.buffer, mime)) {
    throw new ApiError(
      400,
      'El contenido del archivo no corresponde a una imagen PNG, JPG o WebP válida',
    )
  }

  return { mime, extension: IMAGE_TYPES[mime] }
}

/**
 * Creates the public bucket used for product images if it does not exist.
 */
export async function ensureProductImagesBucket(): Promise<void> {
  const { data: buckets, error } = await supabaseAdmin.storage.listBuckets()
  if (error) {
    throw error
  }

  if (buckets.some((bucket) => bucket.name === PRODUCT_IMAGES_BUCKET)) {
    return
  }

  const { error: createError } = await supabaseAdmin.storage.createBucket(
    PRODUCT_IMAGES_BUCKET,
    {
      public: true,
      fileSizeLimit: '5MB',
      allowedMimeTypes: ['image/png', 'image/jpeg', 'image/webp'],
    },
  )

  if (createError) {
    throw createError
  }
}

/**
 * Uploads an image to the product-images bucket and returns its public URL.
 */
export async function uploadProductImage(file: Express.Multer.File): Promise<string> {
  await ensureProductImagesBucket()

  const { mime, extension } = resolveImageType(file)
  const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`

  const { error } = await supabaseAdmin.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(path, file.buffer, {
      contentType: mime,
      upsert: false,
    })

  if (error) {
    throw error
  }

  const { data } = supabaseAdmin.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path)
  return data.publicUrl
}
