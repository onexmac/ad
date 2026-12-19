# The tray's relit renders into the eva01 lab: each layer cropped as the tray picture is (one box for every render),
# the room's light with the tray's outline, the window's with none; and the tray picture itself (room + window at the
# middle) for the page before the scene stands.
import os, re, sys
import numpy as np
from PIL import Image
src, app = sys.argv[1], sys.argv[2]
BOX = (44, 71, 1076, 1129)
os.makedirs(os.path.join(app, 'relit'), exist_ok=True)
def lin(im):
    a = np.asarray(im).astype(np.float32) / 255; c = a[..., :3]
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4), a[..., 3:]
def enc(c):
    c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
done = set()
for f in sorted(os.listdir(src)):
    m = re.fullmatch(r'(light|dark)-(\d{2,4}w?)-(room|c|l|r|f|b)\.png', f)
    if not m: continue
    th, key, n = m.groups(); im = Image.open(os.path.join(src, f)).convert('RGBA').crop(BOX)
    if n == 'room': im.save(os.path.join(app, 'relit', f'{th}-{key}-room.webp'), 'WEBP', quality=88, method=6)
    else: im.convert('RGB').save(os.path.join(app, 'relit', f'{th}-{key}-{n}.webp'), 'WEBP', quality=86, method=6)
    done.add((th, key))
for th, key in [d for d in done if not d[1].endswith('w')]:   # the won tray has no picture of its own: it only ever shows in the scene
    p = lambda n: os.path.join(src, f'{th}-{key}-{n}.png')
    if not (os.path.exists(p('room')) and os.path.exists(p('c'))): continue
    room, al = lin(Image.open(p('room')).convert('RGBA').crop(BOX)); c, _ = lin(Image.open(p('c')).convert('RGBA').crop(BOX))
    Image.fromarray((np.concatenate([enc(room + c), al], -1) * 255).astype(np.uint8)).save(os.path.join(app, 'board', f'{th}-{key}.webp'), 'WEBP', quality=90, method=6)
print(sorted(done))
