import { TextRenderer } from './text-renderer'
import { Meteor } from './creature'

export class Engine {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private rafId = 0
  private mouseX = 0
  private mouseY = 0
  private textRenderer: TextRenderer
  private meteor: Meteor
  private ro: ResizeObserver

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
    this.textRenderer = new TextRenderer()

    this.resize()
    const rect = this.canvas.getBoundingClientRect()
    this.meteor = new Meteor(rect.width / 2, rect.height / 2)

    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(canvas)

    canvas.addEventListener('mousemove', this.onMouseMove)
  }

  private resize() {
    const dpr = window.devicePixelRatio || 1
    const rect = this.canvas.getBoundingClientRect()
    this.canvas.width = rect.width * dpr
    this.canvas.height = rect.height * dpr
    this.ctx.scale(dpr, dpr)
  }

  private onMouseMove = (e: MouseEvent) => {
    const rect = this.canvas.getBoundingClientRect()
    this.mouseX = e.clientX - rect.left
    this.mouseY = e.clientY - rect.top
  }

  private frame = () => {
    const { width, height } = this.canvas.getBoundingClientRect()

    // 1. Advance physics (once per frame)
    this.meteor.update(this.mouseX, this.mouseY)

    // 2. Draw background + text repelled by the trail
    this.textRenderer.draw(this.ctx, width, height, this.meteor.getSegments())

    // 3. Draw meteor on top
    this.meteor.render(this.ctx)

    this.rafId = requestAnimationFrame(this.frame)
  }

  start() {
    this.rafId = requestAnimationFrame(this.frame)
  }

  destroy() {
    cancelAnimationFrame(this.rafId)
    this.ro.disconnect()
    this.canvas.removeEventListener('mousemove', this.onMouseMove)
  }
}
