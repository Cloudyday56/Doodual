import {readFileSync} from 'node:fs';
import * as ort from 'onnxruntime-web/wasm';
import {expect, test} from 'vitest';
import {Mlp} from '../src/models/mlp';
import type {Info} from '../src/models/load';
import {rasterizeCentered, type Stroke} from '../src/drawing/raster';

// The whole browser pipeline on real strokes. These drawings were in the training
// set, so this checks that the pieces fit together, not how good the models are.
const file = (path: string) => readFileSync(new URL(path, import.meta.url));
const drawings: { name: string; strokes: Stroke[] }[] = JSON.parse(file('./drawings.json').toString());
const info: Info = JSON.parse(file('../public/models/models.json').toString());

const best = (logits: ArrayLike<number>) => {
    const values = Array.from(logits);
    return info.classes[values.indexOf(Math.max(...values))];
};

test('the MLP recognises real drawings', () => {
    const mlp = new Mlp(info.mlpSizes, new Uint8Array(file('../public/models/mlp.bin')).buffer);
    const right = drawings.filter((d) => best(mlp.logits(rasterizeCentered(d.strokes))) === d.name);
    expect(right.length / drawings.length).toBeGreaterThan(0.75);
});

test('the CNN recognises real drawings', async () => {
    ort.env.wasm.numThreads = 1; // as on the page
    const session = await ort.InferenceSession.create(new Uint8Array(file('../public/models/cnn.onnx')));
    let right = 0;
    for (const d of drawings) {
        const image = new ort.Tensor('float32', rasterizeCentered(d.strokes), [1, 784]);
        if (best((await session.run({image})).logits.data as Float32Array) === d.name) right++;
    }
    expect(right / drawings.length).toBeGreaterThan(0.85);
});
