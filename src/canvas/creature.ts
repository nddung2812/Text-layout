const N = 34          // segments (head + trail)
const SPACING = 12    // px between segments
const HEAD_LERP = 0.14

type Pt = { x: number; y: number }

export class Meteor {
  private segs: Pt[]

  constructor(x: number, y: number) {
    this.segs = Array.from({ length: N }, () => ({ x, y }))
  }

  /** Expose all segment positions for text repulsion */
  getSegments(): readonly Pt[] { return this.segs }

  /** Advance chain physics — call once per frame before rendering */
  update(tx: number, ty: number) {
    const h = this.segs[0]
    h.x += (tx - h.x) * HEAD_LERP
    h.y += (ty - h.y) * HEAD_LERP

    for (let i = 1; i < N; i++) {
      const p = this.segs[i - 1], c = this.segs[i]
      const dx = c.x - p.x, dy = c.y - p.y
      const d = Math.hypot(dx, dy) || 0.001
      if (d > SPACING) { c.x -= dx * (d - SPACING) / d; c.y -= dy * (d - SPACING) / d }
    }
  }

  /** Draw onto canvas — call after update() */
  render(ctx: CanvasRenderingContext2D) {
    ctx.save()

    // ── Trail (drawn tail→head so the bright head is always on top) ──
    for (let i = N - 1; i >= 1; i--) {
      const t = i / (N - 1)                          // 0 = near-head, 1 = tail tip
      const { x, y } = this.segs[i]

      // Perpendicular flicker — adds organic fire movement
      const nx = this.segs[Math.min(i + 1, N - 1)].x
      const ny = this.segs[Math.min(i + 1, N - 1)].y
      const perpAngle = Math.atan2(y - ny, x - nx) + Math.PI / 2
      const flicker = Math.sin(Date.now() * 0.009 + i * 1.3) * (1 - t) * 5
      const fx = Math.cos(perpAngle) * flicker
      const fy = Math.sin(perpAngle) * flicker

      const r = Math.max(1.5, 14 * Math.pow(1 - t, 0.5))
      const hue = 50 * (1 - t)                       // yellow → red
      const lit = Math.max(6, 68 - t * 62)
      const alpha = Math.max(0.04, 1 - t * 0.94)

      ctx.beginPath()
      ctx.arc(x + fx, y + fy, r, 0, Math.PI * 2)
      ctx.fillStyle = `hsla(${hue}, 100%, ${lit}%, ${alpha})`
      ctx.fill()
    }

    // ── Fireball head ──
    const { x, y } = this.segs[0]

    // Ambient glow halo
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 52)
    glow.addColorStop(0,   'rgba(255, 200, 50,  0.55)')
    glow.addColorStop(0.4, 'rgba(255, 85,  10,  0.28)')
    glow.addColorStop(1,   'rgba(200, 20,  0,   0)')
    ctx.beginPath()
    ctx.arc(x, y, 52, 0, Math.PI * 2)
    ctx.fillStyle = glow
    ctx.fill()

    // Inner fireball core
    const core = ctx.createRadialGradient(x - 5, y - 5, 1, x, y, 18)
    core.addColorStop(0,    '#ffffff')
    core.addColorStop(0.15, '#fff3a0')
    core.addColorStop(0.5,  '#ff8800')
    core.addColorStop(1,    '#cc2200')
    ctx.beginPath()
    ctx.arc(x, y, 18, 0, Math.PI * 2)
    ctx.fillStyle = core
    ctx.fill()

    // Rocky surface patches
    ctx.save()
    ctx.globalAlpha = 0.22
    ctx.fillStyle = '#2a0800'
    for (const [ox, oy, r] of [[-5, 3, 4.5], [6, -5, 3.5], [-1, -7, 3], [7, 5, 2.5]]) {
      ctx.beginPath()
      ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()

    ctx.restore()
  }
}
