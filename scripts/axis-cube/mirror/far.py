# The Mirror Cube's far side (eva01): the side of the room behind the camera, painted once and laid over the
# chrome's reflections (scene.js, FAR). The room as the scene draws it, seen from where the cube is held toward the
# wall opposite the window (ref-front.jpg; ref-back.jpg the other way, for its materials and light), went to Nano
# Banana Pro (Weave) with what Marcos asked to see there (7 Dec: "Put a plant, the bookshelf in front, a coffee table
# with a game boy and a magazine, and the window light is coming through the shades hitting that part of the room").
# It kept the render's camera, so the picture is that camera's view: from (0, 1.3, -0.9) toward +z, 75° high.
# This cleans the corners where the render's interface was painted out (they came back black) and sizes it down:
#
#   python3 scripts/axis-cube/mirror/far.py <the 2752x1536 png from Weave>   → public/kit/axis-cube/tex/far_side.jpg
import sys, os
import numpy as np
from PIL import Image

src = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32)
H, W = src.shape[:2]
img = src.copy()
holes = np.zeros((H, W), bool)
# the three corners, a few pixels over, each with the sides it has picture on: filled from those sides inward, each
# pixel the mix of the nearest picture along its row and its column, nearer counting more (a corner the mirror shows
# only faded into the room's own reflection)
for x0, x1, y0, y1 in [(0, 126, 0, 102), (2429, W, 0, 87), (2457, W, 1429, H)]:
    holes[y0:y1, x0:x1] = True
    ys, xs = np.mgrid[y0:y1, x0:x1]
    sx = x1 if x0 == 0 else x0 - 1                      # the column of picture beside it
    sy = y1 if y0 == 0 else y0 - 1                      # the row of picture beside it
    row = src[y0:y1, sx][:, None, :]                    # along each row, the picture's pixel at its side
    col = src[sy, x0:x1][None, :, :]                    # along each column, the one at its top or bottom
    dx = np.abs(xs - sx)[..., None] + 1.0; dy = np.abs(ys - sy)[..., None] + 1.0
    img[y0:y1, x0:x1] = (row / dx + col / dy) / (1 / dx + 1 / dy)
# smoothed where it was filled, so the rows and columns it was drawn from do not show as streaks
for _ in range(60):
    p = np.pad(img, ((1, 1), (1, 1), (0, 0)), mode='edge')
    avg = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4
    img[holes] = avg[holes]
rng = np.random.default_rng(7)
img[holes] += rng.normal(0, 2.2, img[holes].shape)    # the picture's own grain over the fill
out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize((2048, round(2048 * H / W)), Image.LANCZOS)
dst = os.path.join(os.path.dirname(__file__), '../../../public/kit/axis-cube/tex/far_side.jpg')
out.save(dst, quality=86, optimize=True, progressive=True)
print(out.size, os.path.getsize(dst))
