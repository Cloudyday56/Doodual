// Turns pen strokes into the 28x28 image the models see.
//
// The numbers reproduce how Google rendered the Quick, Draw! bitmaps: scale the
// drawing to a 255-unit box, centre it, and draw 16-unit round strokes with
// 16 units of padding. test/raster.test.ts checks this against real bitmaps.

export type Point = readonly [x: number, y: number];
export type Stroke = readonly Point[];

export const SIDE = 28;
const BOX = 256;
const LINE = 16;
const FRAME = BOX + 2 * 16 + LINE; // drawing + padding + room for the line itself
const SCALE = SIDE / FRAME;
const RADIUS = (LINE / 2) * SCALE;
const SUB = 8; // 8x8 samples per pixel for smooth edges

/** Line width as a fraction of the image side, so the canvas can match it. */
export const LINE_FRACTION = LINE / FRAME;

/** The drawing scaled and centred, as in the training data. */
export function rasterizeCentered(strokes: readonly Stroke[]): Float32Array {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const stroke of strokes) {
    for (const [x, y] of stroke) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
  }
  const zoom = (255 / Math.max(maxX - minX, maxY - minY, 1e-6)) * SCALE;
  const midX = (minX + maxX) / 2, midY = (minY + maxY) / 2;
  return render(strokes, ([x, y]) => [(x - midX) * zoom + SIDE / 2, (y - midY) * zoom + SIDE / 2]);
}

/** The whole canvas shrunk to 28x28, leaving the drawing where it is. */
export function rasterizeAsDrawn(strokes: readonly Stroke[], canvasSide: number): Float32Array {
  const zoom = SIDE / canvasSide;
  return render(strokes, ([x, y]) => [x * zoom, y * zoom]);
}

function render(strokes: readonly Stroke[], place: (p: Point) => Point): Float32Array {
  const n = SIDE * SUB;
  const ink = new Uint8Array(n * n);
  for (const stroke of strokes) {
    const points = stroke.map(place);
    points.forEach((b, i) => stampSegment(ink, n, points[Math.max(i - 1, 0)], b));
  }
  const image = new Float32Array(SIDE * SIDE);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (ink[y * n + x]) image[Math.floor(y / SUB) * SIDE + Math.floor(x / SUB)] += 1 / (SUB * SUB);
    }
  }
  return image;
}

/** Marks every sample within RADIUS of the segment a-b. */
function stampSegment(ink: Uint8Array, n: number, a: Point, b: Point): void {
  const from = (v: number) => Math.max(0, Math.floor((v - RADIUS) * SUB));
  const to = (v: number) => Math.min(n - 1, Math.ceil((v + RADIUS) * SUB));
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const length2 = dx * dx + dy * dy;
  for (let j = from(Math.min(a[1], b[1])); j <= to(Math.max(a[1], b[1])); j++) {
    for (let i = from(Math.min(a[0], b[0])); i <= to(Math.max(a[0], b[0])); i++) {
      const px = (i + 0.5) / SUB - a[0], py = (j + 0.5) / SUB - a[1];
      const t = length2 ? Math.min(1, Math.max(0, (px * dx + py * dy) / length2)) : 0;
      const ex = px - t * dx, ey = py - t * dy;
      if (ex * ex + ey * ey <= RADIUS * RADIUS) ink[j * n + i] = 1;
    }
  }
}
