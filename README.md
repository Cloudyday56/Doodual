# Doodual

Draw something, and two neural networks race to guess it as you draw: a multilayer perceptron (MLP) written from scratch in NumPy, and a convolutional network (CNN) built in PyTorch. Both run entirely in your browser.

![Drawing a cat while both networks guess](docs/demo.gif)

## Results

Both models learned the same 500,000 [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset) drawings from 50 categories, and are tested on 50,000 others.

| | MLP | CNN |
|---|---:|---:|
| First guess is right | 83.2% | **91.7%** |
| Right answer in the top five | 94.8% | **97.6%** |
| Parameters | 546,098 | **400,914** |

The gap widens when the drawing is not where the models expect it. Neither model saw shifted drawings in training:

| Test drawings moved right by | 0 px | 2 px | 4 px | 6 px |
|---|---:|---:|---:|---:|
| MLP | 83.2% | 70.1% | 42.9% | 21.1% |
| CNN | 91.7% | 90.0% | 81.9% | 64.7% |

The MLP treats each of the 784 pixels as an unrelated input, so a moved drawing looks new to it. The CNN slides the same small filters over the whole image. You can try this on the page: turn off "Center and resize my drawing first" and draw off to one side.

## How it works

```
training/ (Python)                          web/ (TypeScript)
Quick, Draw! bitmaps                        pen strokes
  -> mlp.py   NumPy, own backpropagation      -> raster.ts   28x28 image
  -> cnn.py   PyTorch, 3 conv layers          -> mlp.ts      own forward pass
  -> export.py  mlp.bin, cnn.onnx  ------->   -> ONNX Runtime Web (CNN)
```

- **Matching the training images.** A model only works on images like those it learned from, so `raster.ts` reproduces how Google drew the dataset's bitmaps. A test compares it with real ones: the average pixel differs by less than 0.6%.
- **Checked backpropagation.** The NumPy gradients are tested against finite differences.
- **No server.** The page is static, and drawings never leave the browser.

## Run the page

Needs Node 22.

```
cd web
npm install
npm run dev
npm test
```

## Train the models

The trained models are in the repository, so this is optional. It takes about 7 minutes with an RTX 5060 Ti (the MLP trains on the CPU).

```
py -m venv .venv
.venv\Scripts\activate
pip install torch --index-url https://download.pytorch.org/whl/cu128
pip install -r training/requirements.txt

python training/data.py          # download the drawings (about 470 MB)
pytest training
python training/train_mlp.py
python training/train_cnn.py
python training/export.py        # evaluate, then write web/public/models
```

## Credits

Drawings from the Quick, Draw! dataset by Google, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
