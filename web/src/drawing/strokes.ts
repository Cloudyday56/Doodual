// Adds pen movements to the drawing, keeping only the ink inside the canvas.
import type {Point, Stroke} from './raster';

/** Strokes are stored in a square of this side, whatever the canvas size on screen. */
export const PAD_SIDE = 256;

/**
 * Follows the pen along `path`, whose first point is where it already was. The line
 * stops at the edge of the canvas, and a new stroke starts where the pen comes back.
 */
export function extend(strokes: readonly Stroke[], path: readonly Point[]): readonly Stroke[] {
    const result = [...strokes];
    for (let i = 1; i < path.length; i++) {
        const visible = clip(path[i - 1], path[i]);
        if (!visible) continue;
        const [from, to] = visible;
        if (from === path[i - 1] && result.length) result.push([...result.pop()!, to]);
        else result.push([from, to]);
    }
    return result;
}

/** The part of segment a-b inside the canvas, or null. Returns `a` itself when it is inside. */
function clip(a: Point, b: Point): [Point, Point] | null {
    let enter = 0, leave = 1; // positions along the segment, from 0 at a to 1 at b
    for (const axis of [0, 1] as const) {
        const start = a[axis], delta = b[axis] - start;
        if (delta === 0) {
            if (start < 0 || start > PAD_SIDE) return null;
            continue;
        }
        const t0 = -start / delta, t1 = (PAD_SIDE - start) / delta;
        enter = Math.max(enter, Math.min(t0, t1));
        leave = Math.min(leave, Math.max(t0, t1));
    }
    if (enter > leave) return null;
    const at = (t: number): Point => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
    return [enter === 0 ? a : at(enter), leave === 1 ? b : at(leave)];
}
