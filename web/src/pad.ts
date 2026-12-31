// The drawing area: records strokes and paints them.
import { LINE_FRACTION, type Point, type Stroke } from './raster';

/** Strokes are stored in a square of this side, whatever the canvas size on screen. */
export const PAD_SIDE = 256;

export class Pad {
  private strokes: Point[][] = [];
  private pointer: number | null = null;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly onChange: (strokes: readonly Stroke[]) => void) {
    canvas.addEventListener('pointerdown', (e) => {
      if (this.pointer !== null || e.button !== 0) return;
      this.pointer = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
      this.strokes.push([this.locate(e)]);
      this.changed();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointer) return;
      const events = e.getCoalescedEvents?.() ?? [];
      const stroke = this.strokes[this.strokes.length - 1];
      for (const event of events.length ? events : [e]) stroke.push(this.locate(event));
      this.changed();
    });
    const lift = (e: PointerEvent) => {
      if (e.pointerId === this.pointer) this.pointer = null;
    };
    canvas.addEventListener('pointerup', lift);
    canvas.addEventListener('pointercancel', lift);
    new ResizeObserver(() => this.paint()).observe(canvas);
  }

  undo(): void {
    if (this.pointer !== null) return;
    this.strokes.pop();
    this.changed();
  }

  clear(): void {
    if (this.pointer !== null) return;
    this.strokes = [];
    this.changed();
  }

  private locate(e: PointerEvent): Point {
    const box = this.canvas.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * PAD_SIDE, ((e.clientY - box.top) / box.height) * PAD_SIDE];
  }

  private changed(): void {
    this.paint();
    this.onChange(this.strokes);
  }

  private paint(): void {
    const { canvas } = this;
    const side = Math.round(canvas.clientWidth * devicePixelRatio);
    if (canvas.width !== side) canvas.width = canvas.height = side;
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(side / PAD_SIDE, 0, 0, side / PAD_SIDE, 0, 0);
    ctx.clearRect(0, 0, PAD_SIDE, PAD_SIDE);
    ctx.lineWidth = PAD_SIDE * LINE_FRACTION * 0.6; // a little finer than the models see, nicer to draw with
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1d1e20';
    for (const stroke of this.strokes) {
      ctx.beginPath();
      ctx.moveTo(...stroke[0]);
      for (const point of stroke) ctx.lineTo(...point);
      ctx.stroke();
    }
  }
}
