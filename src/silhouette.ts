export interface Mask {
  pixels: Uint8ClampedArray
  size: number
  hasAlpha: boolean  // false = fall back to full bounding box
}

export async function loadMask(src: string, size: number): Promise<Mask> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = reject
    el.src = src
  })

  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  ctx.drawImage(img, 0, 0, size, size)

  let pixels = new Uint8ClampedArray(size * size * 4)
  let hasAlpha = false

  try {
    pixels = ctx.getImageData(0, 0, size, size).data
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] > 32 && pixels[i] < 240) { hasAlpha = true; break }
    }
  } catch {
    // cross-origin or security — fall back to bounding box
  }

  return { pixels, size, hasAlpha }
}

export function isInside(mask: Mask, x: number, y: number): boolean {
  const px = Math.round(x)
  const py = Math.round(y)
  if (px < 0 || py < 0 || px >= mask.size || py >= mask.size) return false
  if (!mask.hasAlpha) return true   // no transparency data: treat whole box as solid
  return mask.pixels[(py * mask.size + px) * 4 + 3] > 80
}
