// Runs the NumPy-trained MLP. No library needed: it is three matrix products.

export class Mlp {
    private readonly weights: Float32Array[] = [];
    private readonly biases: Float32Array[] = [];

    /** "buffer" holds every weight matrix (inputs x outputs, row by row), then every bias. */
    constructor(sizes: readonly number[], buffer: ArrayBuffer) {
        let offset = 0;
        const take = (count: number) => {
            const part = new Float32Array(buffer, offset, count);
            offset += count * 4;
            return part;
        };
        for (let i = 1; i < sizes.length; i++) this.weights.push(take(sizes[i - 1] * sizes[i]));
        for (let i = 1; i < sizes.length; i++) this.biases.push(take(sizes[i]));
        if (offset !== buffer.byteLength) throw new Error('mlp.bin does not match the layer sizes');
    }

    logits(image: Float32Array): Float32Array {
        let input = image;
        this.weights.forEach((w, layer) => {
            const output = this.biases[layer].slice();
            for (let i = 0; i < input.length; i++) {
                const value = input[i];
                if (value === 0) continue; // blank pixels and switched-off units add nothing
                const row = i * output.length;
                for (let j = 0; j < output.length; j++) output[j] += value * w[row + j];
            }
            if (layer < this.weights.length - 1) {
                for (let j = 0; j < output.length; j++) output[j] = Math.max(0, output[j]);
            }
            input = output;
        });
        return input;
    }
}

export function softmax(logits: ArrayLike<number>): number[] {
    const values = Array.from(logits);
    const max = Math.max(...values);
    const exp = values.map((v) => Math.exp(v - max));
    const sum = exp.reduce((a, b) => a + b, 0);
    return exp.map((v) => v / sum);
}
