import { prepareWithSegments, layoutWithLines } from '@chenglou/pretext'
import type { PreparedTextWithSegments } from '@chenglou/pretext'

const FONT = '20px "Geist Variable", Geist, sans-serif'
const LINE_HEIGHT = 32
const PADDING = 80
const BG = '#f4eee0'
const TEXT_COLOR = '#3a2e1e'
const MAX_DISP = 90   // cap displacement so characters don't fly off entirely

const BODY_TEXT = `In the age before memory, when rivers still spoke and stones kept secrets, there lived a chronicler whose ink was brewed from moonlight and sorrow. Each page turned beneath fingers that had traced the spines of a thousand forgotten volumes, each word a small door into worlds that shimmered at the edge of waking.

The manuscript arrived without herald — no footstep on the stair, no shadow at the threshold. It simply appeared one morning on the writing desk, its cover the deep burgundy of old wine, its clasp fashioned from a metal that caught no reflection. To open it was to feel the air change: a coolness, a faint scent of cedar and rain, and the unmistakable sense that something was paying attention.

Words arranged themselves in columns that breathed. Glyphs shifted when read by firelight versus dawn. Margins filled with annotations in hands that could not belong to any single century, as though generations of readers had pressed their thoughts into the vellum itself, leaving impressions the way water leaves its mark on stone.

The meteor was the first omen — a streak across the sky above the scriptorium, bright enough to cast shadows on the page. It was, the chronicler would later write, less a portent than a punctuation mark. Move the eye quickly and the text seemed to scatter. Hold the gaze long enough and the characters appeared, faintly, to breathe.

What the manuscript said, in the end, was less important than what it asked. Every illuminated border was a question posed in geometry. Every decorated initial held a riddle in its serifs. To read it was to be read in return — measured, considered, filed away in whatever archive such a creature keeps.

The chronicler never finished transcribing it. Some texts are not meant to be completed. They are meant to be accompanied.`

type Pt = { x: number; y: number }

export class TextRenderer {
  private prepared: PreparedTextWithSegments

  constructor() {
    this.prepared = prepareWithSegments(BODY_TEXT, FONT)
  }

  draw(ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number, trail: readonly Pt[]) {
    ctx.fillStyle = BG
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)

    const maxLineWidth = canvasWidth - PADDING * 2
    if (maxLineWidth <= 0) return

    const { lines } = layoutWithLines(this.prepared, maxLineWidth, LINE_HEIGHT)

    ctx.font = FONT
    ctx.textBaseline = 'top'

    let y = PADDING
    for (const line of lines) {
      if (y > canvasHeight) break

      let charX = PADDING
      // Split line into word/space tokens — repulsion applied per word, not per character
      const tokens = line.text.split(/(\s+)/)
      for (const token of tokens) {
        const w = ctx.measureText(token).width

        if (token.trim() === '') {
          // Spaces just advance x — no displacement
          charX += w
          continue
        }

        // Whole word: repulsion based on its center
        const cx = charX + w / 2
        const cy = y + LINE_HEIGHT / 2

        let ox = 0
        let oy = 0

        for (let si = 0; si < trail.length; si += 2) {
          const t = si / (trail.length - 1)
          const radius   = 135 * (1 - t * 0.76)
          const strength = 58  * (1 - t * 0.72)

          const dx = cx - trail[si].x
          const dy = cy - trail[si].y
          const dist = Math.hypot(dx, dy)

          if (dist < radius && dist > 0.5) {
            const force = (1 - dist / radius) * strength
            ox += (dx / dist) * force
            oy += (dy / dist) * force
          }
        }

        ox = Math.max(-MAX_DISP, Math.min(MAX_DISP, ox))
        oy = Math.max(-MAX_DISP, Math.min(MAX_DISP, oy))

        ctx.fillStyle = TEXT_COLOR
        ctx.fillText(token, charX + ox, y + oy)
        charX += w
      }

      y += LINE_HEIGHT
    }
  }
}
