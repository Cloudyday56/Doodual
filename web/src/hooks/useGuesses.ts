import {useEffect, useRef, useState} from 'react';
import type {Predict} from '../models/load';

/** Runs a model on the newest image, skipping any that arrive while it is busy. */
export function useGuesses(model: Promise<Predict>, image: Float32Array | null) {
    const [predict, setPredict] = useState<Predict | null>(null);
    const [failed, setFailed] = useState(false);
    const [guesses, setGuesses] = useState<readonly number[] | null>(null);
    const newest = useRef(image);
    const busy = useRef(false);

    useEffect(() => {
        model.then(
            (loaded) => setPredict(() => loaded),
            (error) => {
                console.error(error);
                setFailed(true);
            },
        );
    }, [model]);

    useEffect(() => {
        newest.current = image;
        if (!image) setGuesses(null);
        if (!predict || busy.current) return;

        const run = async () => {
            busy.current = true;
            try {
                let done: Float32Array | null = null;
                while (newest.current && newest.current !== done) {
                    done = newest.current;
                    const result = await predict(done);
                    if (newest.current) setGuesses(result); // it may have been cleared meanwhile
                }
            } catch (error) {
                console.error(error);
                setFailed(true);
            } finally {
                busy.current = false;
            }
        };
        void run();
    }, [predict, image]);

    return {state: failed ? 'failed' : predict ? 'ready' : 'loading', guesses: image && guesses} as const;
}
