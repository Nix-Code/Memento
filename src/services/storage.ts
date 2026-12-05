import { requireSupabase, STORAGE_BUCKET } from '@/lib/supabase'

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
])

export async function getSignedPhotoUrl(path: string | null | undefined): Promise<string | null> {
  if (!path) return null
  if (/^https?:\/\//i.test(path)) return path

  const client = requireSupabase()
  const { data, error } = await client.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(path, 60 * 60)

  if (error) {
    throw error
  }
  return data.signedUrl
}

export async function uploadPrivatePhoto(params: {
  ownerId: string
  folder: 'people' | 'memories' | 'avatar'
  file: File
  onProgress?: (percent: number) => void
}): Promise<string> {
  const { ownerId, folder, file, onProgress } = params

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP, or GIF image.')
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image size must be 5 MB or smaller.')
  }

  const client = requireSupabase()
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const safeExt = ext.replace(/[^a-z0-9]/g, '') || 'jpg'
  const uniqueName = `${crypto.randomUUID()}.${safeExt}`
  const storagePath = `${ownerId}/${folder}/${uniqueName}`

  onProgress?.(15)

  // Use XMLHttpRequest with Supabase Storage REST endpoint when session token is available
  // so the UI receives real byte-level upload progress.
  const {
    data: { session },
  } = await client.auth.getSession()

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
  const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string

  if (session?.access_token && supabaseUrl && supabaseKey) {
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      const endpoint = `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/${STORAGE_BUCKET}/${storagePath}`

      xhr.open('POST', endpoint, true)
      xhr.setRequestHeader('Authorization', `Bearer ${session.access_token}`)
      xhr.setRequestHeader('apikey', supabaseKey)
      xhr.setRequestHeader('x-upsert', 'false')

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          const pct = Math.min(95, Math.max(15, Math.round((event.loaded / event.total) * 100)))
          onProgress?.(pct)
        }
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100)
          resolve()
        } else {
          let message = 'Upload failed.'
          try {
            const parsed = JSON.parse(xhr.responseText) as { message?: string; error?: string }
            message = parsed.message || parsed.error || message
          } catch {
            // ignore JSON parse failure
          }
          reject(new Error(message))
        }
      }

      xhr.onerror = () => reject(new Error('Network error while uploading image.'))
      xhr.send(file)
    })

    return storagePath
  }

  const { error } = await client.storage.from(STORAGE_BUCKET).upload(storagePath, file, {
    contentType: file.type,
    upsert: false,
  })
  if (error) throw error
  onProgress?.(100)
  return storagePath
}

export async function deletePrivatePhoto(path: string | null | undefined): Promise<void> {
  if (!path || /^https?:\/\//i.test(path)) return
  const client = requireSupabase()
  const { error } = await client.storage.from(STORAGE_BUCKET).remove([path])
  if (error) throw error
}
