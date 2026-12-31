"""Save real strokes next to the bitmaps Google rendered from them, so the web
tests can check that the page draws its 28x28 images the same way."""
import json
import urllib.request

from classes import CLASSES
from data import DATA, load

URL = "https://storage.googleapis.com/quickdraw_dataset/full/simplified/"
OUT = DATA.parent / "web" / "test" / "drawings.json"

if __name__ == "__main__":
    x, y = load("train")
    drawings = []
    for name in ["cat", "bicycle", "star", "house", "fish"]:
        request = urllib.request.Request(f"{URL}{name}.ndjson", headers={"Range": "bytes=0-50000"})
        with urllib.request.urlopen(request) as response:
            lines = response.read().decode().split("\n")[:8]
        bitmaps = x[y == CLASSES.index(name)]
        for line, bitmap in zip(lines, bitmaps):  # both files list drawings in the same order
            strokes = [list(zip(xs, ys)) for xs, ys in json.loads(line)["drawing"]]
            drawings.append({"name": name, "strokes": strokes, "bitmap": bitmap.tolist()})
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(drawings, separators=(",", ":")) + "\n", newline="\n")
