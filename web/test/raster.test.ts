import {readFileSync} from 'node:fs';
import {expect, test} from 'vitest';
import {rasterizeAsDrawn, rasterizeCentered, type Stroke} from '../src/drawing/raster';

const drawings: { name: string; strokes: Stroke[]; bitmap: number[] }[] =
    JSON.parse(readFileSync(new URL('./drawings.json', import.meta.url), 'utf8'));

const meanError = (image: Float32Array, bitmap: number[]) =>
    bitmap.reduce((sum, v, i) => sum + Math.abs(v / 255 - image[i]), 0) / bitmap.length;

test('matches the bitmaps Google rendered from the same strokes', () => {
    const errors = drawings.map((d) => meanError(rasterizeCentered(d.strokes), d.bitmap));
    // Not exactly zero because the stored strokes are rounded. A line that is 10% too
    // wide, or 0.1 pixels out of place, would push the average above 0.01.
    expect(errors.reduce((a, b) => a + b) / errors.length).toBeLessThan(0.006);
    expect(Math.max(...errors)).toBeLessThan(0.015);
});

test('centering ignores where and how large the drawing is', () => {
    const {strokes} = drawings[0];
    const moved = strokes.map((s) => s.map(([x, y]) => [x * 0.5 + 90, y * 0.5 + 7] as const));
    const a = rasterizeCentered(strokes), b = rasterizeCentered(moved);
    expect(a.every((v, i) => Math.abs(v - b[i]) < 0.13)).toBe(true);
});

test('as-drawn keeps the position, and a tap leaves a dot', () => {
    const image = rasterizeAsDrawn([[[25, 75]]], 100);
    const brightest = image.indexOf(Math.max(...image));
    expect([brightest % 28, Math.floor(brightest / 28)]).toEqual([6, 20]);
});
