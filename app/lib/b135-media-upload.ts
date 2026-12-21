// B135A: optimize only new browser image uploads. No Storage/DB access here.
// Keep existing file on unsupported formats, conversion errors or small savings.
type MediaRole = 'perfil' | 'profissional' | 'destaque' | 'card' | 'catalogo' | 'album' | 'video' | 'evento' | 'capa'
const limits: Record<MediaRole, number> = {
  perfil: 800, profissional: 1000, destaque: 1920, card: 1920,
  catalogo: 1920, album: 2048, video: 1600, evento: 1920, capa: 1920,
}
const mimeExtensions: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
}

// APNG declares acTL before its first IDAT. Reject ambiguous/broken PNGs too.
async function staticPng(file: Blob): Promise<boolean> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const signature = [137, 80, 78, 71, 13, 10, 26, 10]
  if (bytes.length < 33 || !signature.every((n, i) => bytes[i] === n)) return false
  const view = new DataView(bytes.buffer)
  let offset = 8
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset)
    if (length > bytes.length - offset - 12) return false
    const kind = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8))
    if (kind === 'acTL' || kind === 'fcTL' || kind === 'fdAT') return false
    if (offset === 8 && (kind !== 'IHDR' || length !== 13)) return false
    if (kind === 'IDAT') return true
    if (kind === 'IEND') return false
    offset += length + 12
  }
  return false
}

async function decodeImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('IMAGE_DECODE'))
      image.src = url
    })
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}

// For profile pictures, keep the existing JPEG-compatible OG/WhatsApp approach.
// Never flatten transparent pixels. Leave such avatars in their original format.
export async function otimizarImagemNova<T extends Blob>(original: T, role: MediaRole): Promise<T | File> {
  let canvas: HTMLCanvasElement | undefined
  try {
    if (typeof document === 'undefined' || typeof File === 'undefined') return original
    if (original.size < 32 * 1024 || original.size > 8 * 1024 * 1024) return original
    if (!['image/png', 'image/jpeg', 'image/jpg'].includes(original.type)) return original
    if (original.type === 'image/png' && !(await staticPng(original))) return original

    const img = await decodeImage(original)
    const width = img.naturalWidth, height = img.naturalHeight
    if (!width || !height || width * height > 40_000_000) return original
    const limit = limits[role]
    if (!limit) return original
    const scale = Math.min(1, limit / Math.max(width, height))
    canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) return original
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const jpeg = role === 'perfil'
    if (jpeg && original.type === 'image/png') {
      const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      for (let i = 3; i < rgba.length; i += 4) if (rgba[i] !== 255) return original
    }
    const mime = jpeg ? 'image/jpeg' : 'image/webp'
    const blob = await new Promise<Blob | null>(resolve => canvas!.toBlob(resolve, mime, jpeg ? 0.88 : 0.90))
    if (!blob || blob.type !== mime || !blob.size || blob.size >= original.size * 0.92) return original
    const extension = mimeExtensions[mime]
    const name = original instanceof File ? original.name : 'imagem'
    return new File([blob], name.replace(/\.[^.]+$/, '') + '.' + extension, { type: mime })
  } catch {
    return original
  } finally {
    if (canvas) { canvas.width = 0; canvas.height = 0 }
  }
}
