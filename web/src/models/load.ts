// Loads both models and gives them the same interface.
import * as ort from 'onnxruntime-web/wasm';
import {Mlp, softmax} from './mlp';

export interface Metrics {
    params: number;
    bytes: number;
    top1: number;
    top5: number;
    shifted: number[];
}

export interface Info {
    classes: string[];
    mlpSizes: number[];
    metrics: { mlp: Metrics; cnn: Metrics };
}

/** Class probabilities for one 28x28 image. */
export type Predict = (image: Float32Array) => Promise<number[]>;

async function get(file: string): Promise<Response> {
    const response = await fetch(`./models/${file}`);
    if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
    return response;
}

export const loadInfo = async (): Promise<Info> => (await get('models.json')).json();

export async function loadMlp(info: Info): Promise<Predict> {
    const mlp = new Mlp(info.mlpSizes, await (await get('mlp.bin')).arrayBuffer());
    return async (image) => softmax(mlp.logits(image));
}

export async function loadCnn(): Promise<Predict> {
    ort.env.wasm.numThreads = 1; // threads need headers GitHub Pages cannot send
    const session = await ort.InferenceSession.create(await (await get('cnn.onnx')).arrayBuffer());
    return async (image) => {
        const {logits} = await session.run({image: new ort.Tensor('float32', image, [1, image.length])});
        return softmax(logits.data as Float32Array);
    };
}
