# Cuts eva02's renders (render-set.py) into the lab: python prep.py <tall> <tall2> <pieces...>
#   <tall>   RS_ROWS=8 RS_KEYS=0123x board: the tall tray, every ledge pocket open, no red square
#   <tall2>  RS_ROWS=8 RS_KEYS=0123 board: the same with its red square at d1, whose face is cut out to lay on any square
#   <pieces> folders of piece renders (render-set.py pieces): their front sprites and shadows, as setprep.py cuts them
# Writes scripts/red-queen/eva02/{tall,pieces,shadows}; the tray's numbers go to tall/tall.js, read as sprites.js is.
import json, os, sys, re
import numpy as np
from PIL import Image
tall, tall2, *pieces = sys.argv[1:]
here = os.path.dirname(os.path.abspath(__file__))
for d in ('tall', 'pieces', 'shadows'): os.makedirs(os.path.join(here, d), exist_ok=True)
def save(im, path, q=88): im.save(os.path.join(here, path), 'WEBP', quality=q, method=6)
m = json.load(open(os.path.join(tall, 'set.json')))
ims = {th: Image.open(os.path.join(tall, f'board-{th}-0123x.png')).convert('RGBA') for th in ('light', 'dark')}
box = None
for im in ims.values():
    b = im.getchannel('A').point(lambda a: 255 if a > 4 else 0).getbbox()
    box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
box = (box[0] - 2, box[1] - 2, box[2] + 2, box[3] + 2)
for th, im in ims.items(): save(im.crop(box), f'tall/{th}.webp', 90)
tl, tr, bl, br = m['board']['corners']; cols, rows = m['board']['cols'], m['board']['rows']
cw, ch = box[2] - box[0], box[3] - box[1]
fw, fh = br[0] - tl[0], br[1] - tl[1]
css = {'tray-ar': round(cw / ch, 5), 'fl': f'{(tl[0] - box[0]) / cw * 100:.3f}%', 'ft': f'{(tl[1] - box[1]) / ch * 100:.3f}%',
       'fw': f'{fw / cw * 100:.3f}%', 'fh': f'{fh / ch * 100:.3f}%', 'k': round((fh / rows) / (fw / cols), 4)}
open(os.path.join(here, 'tall', 'tall.js'), 'w').write('// written by prep.py from the tall render (render-set.py, RS_ROWS=8): where the squares sit on the tray picture\nexport default ' + json.dumps({'css': css}) + ';\n')
print(css)
# the red square's face: d1 of the tray that has one, the square's own rectangle
cx, cy = fw / cols, fh / rows
x0, y0 = tl[0] + 3 * cx, tl[1] + (rows - 1) * cy
for th in ('light', 'dark'):
    p = os.path.join(tall2, f'board-{th}-0123.png')
    if os.path.exists(p): save(Image.open(p).convert('RGBA').crop((round(x0), round(y0), round(x0 + cx), round(y0 + cy))), f'tall/goal-{th}.webp', 92)
def shade(path, out):   # setprep.py's: the dark a piece throws, in a warm near-black, its edges faded
    a = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255
    h, w = a.shape[:2]; r = lambda n: (lambda d: d * d * (3 - 2 * d))(np.clip(np.minimum(np.arange(n) + .5, n - np.arange(n) - .5) / (n * .12), 0, 1))
    al = np.clip((a[..., 3] - 8 / 255) / (247 / 255), 0, 1) * np.outer(r(h), r(w))
    o = np.zeros_like(a); o[..., :3] = (.10, .06, .035); o[..., 3] = al * .8
    save(Image.fromarray((o * 255 + .5).astype(np.uint8)), out, 86)
app = os.path.join(here, '..', '..', '..', 'public', 'kit', 'red-queen')
for src in pieces:   # only what the app does not have yet: the game's own sprites stay the game's
    for f in sorted(os.listdir(src)):
        if f.endswith('-front.png') and not os.path.exists(os.path.join(app, 'pieces', f[:-4] + '.webp')): save(Image.open(os.path.join(src, f)), f'pieces/{f[:-4]}.webp')
    sd = os.path.join(src, 'shadow')
    for f in sorted(os.listdir(sd)) if os.path.isdir(sd) else []:
        n = f[:-4].replace('-front', '')
        if not os.path.exists(os.path.join(app, 'shadows', n + '.webp')): shade(os.path.join(sd, f), f'shadows/{n}.webp')
