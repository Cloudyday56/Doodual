import { useLayoutEffect, useRef } from 'react';
import { SIDE } from '../raster';

interface Props {
  image: Float32Array | null;
  centered: boolean;
  onCenteredChange: (centered: boolean) => void;
}

/** The 28x28 image the models receive, and the switch for centering it. */
export function ModelView({ image, centered, onCenteredChange }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const pixels = new ImageData(SIDE, SIDE);
    for (let i = 0; i < SIDE * SIDE; i++) {
      pixels.data.fill((image?.[i] ?? 0) * 255, i * 4, i * 4 + 3);
      pixels.data[i * 4 + 3] = 255;
    }
    canvas.current!.getContext('2d')!.putImageData(pixels, 0, 0);
  }, [image]);

  return (
    <section className="eye" aria-labelledby="eye-title">
      <canvas ref={canvas} width={SIDE} height={SIDE} aria-hidden="true" />
      <div>
        <h2 id="eye-title">What they see</h2>
        <p>Your drawing, shrunk to 28 × 28 pixels.</p>
        <label>
          <input type="checkbox" checked={centered} onChange={(e) => onCenteredChange(e.target.checked)} />{' '}
          Center and resize my drawing first
        </label>
        <p className="note">Both models learned from centered drawings. Turn this off, then draw small or in a corner.</p>
      </div>
    </section>
  );
}
