import {useLayoutEffect, useRef} from 'react';
import {SIDE} from '../drawing/raster';

interface Props {
    image: Float32Array | null;
    centered: boolean;
    onCenteredChange: (centered: boolean) => void;
}

/** The 28x28 image the models receive, and the switch for centering it. */
export function ModelView({image, centered, onCenteredChange}: Props) {
    const canvas = useRef<HTMLCanvasElement>(null);

    useLayoutEffect(() => {
        const pixels = new ImageData(SIDE, SIDE);
        // The models get light ink on black, like their training images. Shown here as
        // dark ink on paper, to match the canvas.
        for (let i = 0; i < SIDE * SIDE; i++) {
            pixels.data.set([29, 30, 32, (image?.[i] ?? 0) * 255], i * 4);
        }
        canvas.current!.getContext('2d')!.putImageData(pixels, 0, 0);
    }, [image]);

    return (
        <section className="eye" aria-labelledby="eye-title">
            <canvas ref={canvas} width={SIDE} height={SIDE} aria-hidden="true"/>
            <div>
                <h2 id="eye-title">What they see</h2>
                <p>Your drawing, shrunk to 28 × 28 pixels.</p>
                <label>
                    <input type="checkbox" checked={centered}
                           onChange={(e) => onCenteredChange(e.target.checked)}/>{' '}
                    Center and resize my drawing first
                </label>
                <p className="note">Both models learned from centered drawings. Turn this off, then draw small or in a
                    corner.</p>
            </div>
        </section>
    );
}
