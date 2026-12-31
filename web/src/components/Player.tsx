import type {CSSProperties} from 'react';
import type {Predict} from '../models/load';
import {useGuesses} from '../hooks/useGuesses';

interface Props {
    id: 'mlp' | 'cnn';
    name: string;
    about: string;
    accuracy?: number;
    model: Promise<Predict>;
    image: Float32Array | null;
    classes: readonly string[];
}

/** One model's panel: its five best guesses for the current drawing. */
export function Player({id, name, about, accuracy, model, image, classes}: Props) {
    const {state, guesses} = useGuesses(model, image);
    const status =
        state === 'loading' ? 'Loading…'
            : state === 'failed' ? 'Could not load this model. Try reloading the page.'
                : guesses ? null
                    : 'Waiting for a drawing';

    return (
        <section className={`player ${id}`} aria-labelledby={`${id}-name`}>
            <h2 id={`${id}-name`}>{name}</h2>
            <p className="about">{about}</p>
            <p className="accuracy">{accuracy ? `${Math.round(accuracy * 100)}% accurate on test drawings` : '\u00a0'}</p>
            <ol>
                {status && <li className="status">{status}</li>}
                {!status && guesses && topFive(guesses).map((i) => (
                    <li key={i} style={{'--p': guesses[i]} as CSSProperties}>
                        <span>{classes[i]}</span>
                        <span>{Math.round(guesses[i] * 100)}%</span>
                    </li>
                ))}
            </ol>
        </section>
    );
}

const topFive = (p: readonly number[]) => p.map((_, i) => i).sort((a, b) => p[b] - p[a]).slice(0, 5);
