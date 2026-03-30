import { prepareWithSegments, layoutWithLines, clearCache } from '@chenglou/pretext'
import type { PreparedTextWithSegments } from '@chenglou/pretext'
import { loadMask, isInside, type Mask } from './silhouette'

const FONT = '16px "Geist Variable", Geist, sans-serif'
const LINE_H = 27
const PAD_Y = 28
const BG = '#f4eee0'
const FG = '#3a2e1e'
const IMG = 200
const DUR = 720

type Token = {
  text: string
  x: number
  y: number
  w: number
  dx: number
  dy: number
}

const easeInOut = (t: number) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t

export class AnimalRenderer {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private text: string
  private imgSrc: string
  private prepared: PreparedTextWithSegments | null = null
  private tokens: Token[] = []
  private mask: Mask | null = null
  private imgEl: HTMLImageElement | null = null
  private cw = 0
  private ch = 0
  private imgX = 0
  private imgY = 0
  private t = 0
  private dir = 0
  private raf = 0
  private lastTs = 0
  private ro: ResizeObserver

  constructor(canvas: HTMLCanvasElement, text: string, imgSrc: string) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
    this.text = text
    this.imgSrc = imgSrc
    this.ro = new ResizeObserver(() => {
      if (this.prepared) this.setup()
    })
    this.ro.observe(canvas)
  }

  async init() {
    // Wait for fonts so measureText returns accurate widths
    await document.fonts.ready
    clearCache()
    this.prepared = prepareWithSegments(this.text, FONT)
    this.setup()
  }

  private setup() {
    const dpr = devicePixelRatio || 1
    const rect = this.canvas.getBoundingClientRect()
    this.cw = rect.width || this.canvas.offsetWidth || 660

    const { lines } = layoutWithLines(this.prepared!, this.cw, LINE_H)
    const textH = lines.length * LINE_H + PAD_Y * 2
    this.ch = Math.max(textH, IMG + PAD_Y * 2)

    this.imgX = Math.round((this.cw - IMG) / 2)
    this.imgY = Math.round((this.ch - IMG) / 2)

    // Resize canvas buffer
    this.ctx.setTransform(1, 0, 0, 1, 0, 0)
    this.canvas.width = Math.round(this.cw * dpr)
    this.canvas.height = Math.round(this.ch * dpr)
    this.canvas.style.height = `${this.ch}px`
    this.ctx.scale(dpr, dpr)

    // Build token list
    this.ctx.font = FONT
    this.tokens = []
    let y = PAD_Y
    for (const line of lines) {
      let x = 0
      for (const tok of line.text.split(/(\s+)/)) {
        const w = this.ctx.measureText(tok).width
        this.tokens.push({ text: tok, x, y, w, dx: 0, dy: 0 })
        x += w
      }
      y += LINE_H
    }

    if (this.mask) this.computeOffsets()
    this.draw(this.t)
  }

  private computeOffsets() {
    const mask = this.mask!
    const cx = this.imgX + IMG / 2
    const cy = this.imgY + IMG / 2

    for (const tok of this.tokens) {
      tok.dx = 0
      tok.dy = 0
      if (!tok.text.trim()) continue

      const tx = tok.x + tok.w / 2
      const ty = tok.y + LINE_H / 2
      const mx = tx - this.imgX
      const my = ty - this.imgY

      if (!isInside(mask, mx, my)) continue

      const angle = Math.atan2(ty - cy, tx - cx)
      let d = 0
      while (d < IMG + 40) {
        d += 3
        if (!isInside(mask, mx + Math.cos(angle) * d, my + Math.sin(angle) * d)) break
      }
      d += 16
      tok.dx = Math.cos(angle) * d
      tok.dy = Math.sin(angle) * d
    }
  }

  private async loadResources() {
    if (this.mask) return
    const [mask, imgEl] = await Promise.all([
      loadMask(this.imgSrc, IMG),
      new Promise<HTMLImageElement>((res, rej) => {
        const el = new Image()
        el.onload = () => res(el)
        el.onerror = rej
        el.src = this.imgSrc
      }),
    ])
    this.mask = mask
    this.imgEl = imgEl
    this.computeOffsets()
  }

  async open() {
    await this.loadResources()
    this.dir = 1
    this.lastTs = 0
    if (!this.raf) this.raf = requestAnimationFrame(this.loop)
  }

  close() {
    this.dir = -1
    this.lastTs = 0
    if (!this.raf) this.raf = requestAnimationFrame(this.loop)
  }

  private loop = (ts: number) => {
    if (!this.lastTs) this.lastTs = ts
    this.t = Math.max(0, Math.min(1, this.t + this.dir * (ts - this.lastTs) / DUR))
    this.lastTs = ts
    this.draw(this.t)
    if (this.t > 0 && this.t < 1) {
      this.raf = requestAnimationFrame(this.loop)
    } else {
      this.raf = 0
    }
  }

  private draw(t: number) {
    const e = easeInOut(t)
    const ctx = this.ctx

    ctx.fillStyle = BG
    ctx.fillRect(0, 0, this.cw, this.ch)

    if (this.imgEl && t > 0) {
      ctx.globalAlpha = e
      ctx.drawImage(this.imgEl, this.imgX, this.imgY, IMG, IMG)
      ctx.globalAlpha = 1
    }

    ctx.font = FONT
    ctx.textBaseline = 'top'
    ctx.fillStyle = FG

    for (const tok of this.tokens) {
      ctx.fillText(tok.text, tok.x + tok.dx * e, tok.y + tok.dy * e)
    }
  }

  destroy() {
    if (this.raf) cancelAnimationFrame(this.raf)
    this.ro.disconnect()
  }
}
