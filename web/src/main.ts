import './style.css';
import { loadCnn, loadInfo, loadMlp, type Info, type Predict } from './models';
import { Pad, PAD_SIDE } from './pad';
import { rasterizeAsDrawn, rasterizeCentered, SIDE, type Stroke } from './raster';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** One model's panel. It always ends on the newest drawing, skipping any it had no time for. */
class Player {
  private predict?: Predict;
  private classes: string[] = [];
  private image: Float32Array | null = null;
  private busy = false;
  private stale = false;

  constructor(private readonly list: HTMLElement) {
    this.status('Loading…');
  }

  async load(classes: string[], loading: Promise<Predict>): Promise<void> {
    this.classes = classes;
    try {
      this.predict = await loading;
      void this.refresh();
    } catch (error) {
      this.fail(error);
    }
  }

  fail(error: unknown): void {
    console.error(error);
    this.predict = undefined;
    this.status('Could not load this model. Try reloading the page.');
  }

  show(image: Float32Array | null): void {
    this.image = image;
    void this.refresh();
  }

  private async refresh(): Promise<void> {
    if (!this.predict) return;
    this.stale = true;
    if (this.busy) return;
    this.busy = true;
    try {
      while (this.stale) {
        this.stale = false;
        const image = this.image;
        if (!image) {
          this.status('Waiting for a drawing');
          continue;
        }
        const p = await this.predict(image);
        if (this.image) this.guesses(p);
      }
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy = false;
    }
  }

  private status(text: string): void {
    const item = document.createElement('li');
    item.className = 'status';
    item.textContent = text;
    this.list.replaceChildren(item);
  }

  private guesses(p: number[]): void {
    const top = p.map((_, i) => i).sort((a, b) => p[b] - p[a]).slice(0, 5);
    this.list.replaceChildren(...top.map((i) => {
      const item = document.createElement('li');
      item.style.setProperty('--p', String(p[i]));
      const name = document.createElement('span');
      const percent = document.createElement('span');
      name.textContent = this.classes[i];
      percent.textContent = `${Math.round(p[i] * 100)}%`;
      item.append(name, percent);
      return item;
    }));
  }
}

const players = { mlp: new Player($('mlp-guesses')), cnn: new Player($('cnn-guesses')) };
const center = $<HTMLInputElement>('center');
let drawing: readonly Stroke[] = [];

function update(): void {
  const empty = drawing.length === 0;
  const image = empty ? null : center.checked ? rasterizeCentered(drawing) : rasterizeAsDrawn(drawing, PAD_SIDE);
  $('hint').hidden = !empty;
  $('hint').style.display = empty ? '' : 'none';
  $<HTMLButtonElement>('undo').disabled = $<HTMLButtonElement>('clear').disabled = empty;
  paintSeen(image);
  players.mlp.show(image);
  players.cnn.show(image);
}

function paintSeen(image: Float32Array | null): void {
  const pixels = new ImageData(SIDE, SIDE);
  for (let i = 0; i < SIDE * SIDE; i++) {
    pixels.data.fill((image?.[i] ?? 0) * 255, i * 4, i * 4 + 3);
    pixels.data[i * 4 + 3] = 255;
  }
  $<HTMLCanvasElement>('seen').getContext('2d')!.putImageData(pixels, 0, 0);
}

const pad = new Pad($<HTMLCanvasElement>('canvas'), (strokes) => {
  drawing = strokes;
  update();
});
$('undo').onclick = () => pad.undo();
$('clear').onclick = () => pad.clear();
center.onchange = update;
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    pad.undo();
  }
});
update();

function suggest(classes: string[]): void {
  const prompt = $('prompt');
  const others = classes.filter((c) => c !== prompt.dataset.name);
  const name = others[Math.floor(Math.random() * others.length)];
  prompt.dataset.name = name;
  const plain = ['eyeglasses', 'headphones', 'lightning', 'scissors'].includes(name);
  prompt.textContent = plain ? name : `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`;
}

function showFacts({ classes, metrics: { mlp, cnn } }: Info): void {
  const percent = (v: number) => `${(v * 100).toFixed(1)}%`;
  const rows: [string, string, string][] = [
    ['First guess is right', percent(mlp.top1), percent(cnn.top1)],
    ['Right answer in the top five', percent(mlp.top5), percent(cnn.top5)],
    ['First guess is right after moving drawings 4 pixels', percent(mlp.shifted[4]), percent(cnn.shifted[4])],
    ['Learned parameters', mlp.params.toLocaleString('en'), cnn.params.toLocaleString('en')],
  ];
  $('facts').replaceChildren(...rows.map((cells) => {
    const row = document.createElement('tr');
    cells.forEach((text, i) => {
      const cell = document.createElement(i ? 'td' : 'th');
      if (!i) cell.setAttribute('scope', 'row');
      cell.textContent = text;
      row.append(cell);
    });
    return row;
  }));
  $('classes').textContent = classes.join(', ');
}

try {
  const info = await loadInfo();
  suggest(info.classes);
  $('next').onclick = () => {
    suggest(info.classes);
    pad.clear();
  };
  showFacts(info);
  void players.mlp.load(info.classes, loadMlp(info));
  void players.cnn.load(info.classes, loadCnn());
} catch (error) {
  players.mlp.fail(error);
  players.cnn.fail(error);
}
