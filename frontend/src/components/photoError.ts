export const photoTypes = ['image/jpeg', 'image/png', 'image/webp']
const maxBytes = 3 * 1024 * 1024

export function photoError(file: File | null) {
  if (file && (!photoTypes.includes(file.type) || file.size === 0 || file.size > maxBytes)) {
    return 'Photo must be a JPEG, PNG or WebP image up to 3 MB'
  }
  return ''
}
