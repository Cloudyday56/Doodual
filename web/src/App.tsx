import { useEffect, useMemo, useState } from 'react';
import { DrawingPad } from './components/DrawingPad';
import { Facts } from './components/Facts';
import { ModelView } from './components/ModelView';
import { Player } from './components/Player';
import type { Info, Predict } from './models';
import { rasterizeAsDrawn, rasterizeCentered, type Stroke } from './raster';
import { PAD_SIDE } from './strokes';

interface Props {
  info: Promise<Info>;
  mlp: Promise<Predict>;
  cnn: Promise<Predict>;
}

export function App({ info: loadingInfo, mlp, cnn }: Props) {
  const [info, setInfo] = useState<Info | null>(null);
  const [idea, setIdea] = useState<string | null>(null);
  const [strokes, setStrokes] = useState<readonly Stroke[]>([]);
  const [centered, setCentered] = useState(true);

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

  const nextIdea = () => {
    if (!info) return;
    setIdea(pickIdea(info.classes, idea));
    setStrokes([]);
  };

  const classes = info?.classes ?? [];
  return (
    <>
      <header>
        <h1>Doo<span>dual</span></h1>
        <p>Two neural networks guess your drawing as you draw it.</p>
      </header>

      <main>
        <section className="pad" aria-label="Drawing">
          <p className="prompt">
            Try drawing <strong>{idea ? withArticle(idea) : '…'}</strong>
            <button type="button" onClick={nextIdea}>Another idea</button>
          </p>
          <DrawingPad strokes={strokes} setStrokes={setStrokes} />
        </section>

        <Player id="mlp" name="MLP" about="Written from scratch in NumPy. Sees 784 separate pixels."
          model={mlp} image={image} classes={classes} />
        <Player id="cnn" name="CNN" about="Built in PyTorch. Slides small filters over the image."
          model={cnn} image={image} classes={classes} />

        <ModelView image={image} centered={centered} onCenteredChange={setCentered} />
      </main>

      {info && <Facts {...info} />}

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
