import {useEffect, useMemo, useRef, useState} from 'react';
import {ClassList} from './components/ClassList';
import {DrawingPad} from './components/DrawingPad';
import {Facts} from './components/Facts';
import {ModelView} from './components/ModelView';
import {Player} from './components/Player';
import {ThemeButton} from './components/ThemeButton';
import type {Info, Predict} from './models/load';
import {rasterizeAsDrawn, rasterizeCentered, type Stroke} from './drawing/raster';
import {PAD_SIDE} from './drawing/strokes';

interface Props {
    info: Promise<Info>;
    mlp: Promise<Predict>;
    cnn: Promise<Predict>;
}

export function App({info: loadingInfo, mlp, cnn}: Props) {
    const [info, setInfo] = useState<Info | null>(null);
    const [idea, setIdea] = useState<string | null>(null);
    const [strokes, setStrokes] = useState<readonly Stroke[]>([]);
    const [centered, setCentered] = useState(true);
    const pad = useRef<HTMLElement>(null);

    useEffect(() => {
        loadingInfo.then((loaded) => {
            setInfo(loaded);
            setIdea(pickIdea(loaded.classes, null));
        }, console.error); // the MLP panel shows the error
    }, [loadingInfo]);

    const image = useMemo(() => {
        if (strokes.length === 0) return null;
        return centered ? rasterizeCentered(strokes) : rasterizeAsDrawn(strokes, PAD_SIDE);
    }, [strokes, centered]);

    const startOn = (name: string) => {
        setIdea(name);
        setStrokes([]);
        pad.current!.scrollIntoView({block: 'nearest', behavior: 'smooth'});
    };

    const classes = info?.classes ?? [];
    return (
        <>
            <header>
                <div>
                    <h1>Doo<span>dual</span></h1>
                    <p>Two neural networks guess your drawing as you draw it.</p>
                </div>
                <ThemeButton/>
            </header>

            <main>
                <section ref={pad} className="pad" aria-label="Drawing">
                    <p className="prompt">
                        Try drawing <strong>{idea ? withArticle(idea) : '…'}</strong>
                        <button type="button" onClick={() => info && startOn(pickIdea(info.classes, idea))}>Another
                            idea
                        </button>
                    </p>
                    <DrawingPad strokes={strokes} setStrokes={setStrokes}/>
                </section>

                <Player id="mlp" name="MLP" about="Written from scratch in NumPy. Sees 784 separate pixels."
                        accuracy={info?.metrics.mlp.top1}
                        model={mlp} image={image} classes={classes}/>
                <Player id="cnn" name="CNN" about="Built in PyTorch. Slides small filters over the image."
                        accuracy={info?.metrics.cnn.top1}
                        model={cnn} image={image} classes={classes}/>

                <ModelView image={image} centered={centered} onCenteredChange={setCentered}/>
            </main>

            {info && <ClassList classes={info.classes} current={idea} onPick={startOn}/>}
            {info && <Facts metrics={info.metrics}/>}

            <footer>Everything runs in your browser, and your drawings never leave it.</footer>
        </>
    );
}

function pickIdea(classes: readonly string[], current: string | null): string {
    const others = classes.filter((c) => c !== current);
    return others[Math.floor(Math.random() * others.length)];
}

function withArticle(name: string): string {
    if (['eyeglasses', 'headphones', 'lightning', 'scissors'].includes(name)) return name;
    return `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`;
}
