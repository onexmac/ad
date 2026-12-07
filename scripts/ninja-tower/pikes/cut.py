# Cuts the pike sets Marcos kept out of the Weave sheet and reduces each to the tower's pixel grid by rules, at the
# four sizes the lab draws them (1, 0.75, 0.5, 0.35), snapped to the canyon palette. Writes lib/ninja-tower/tower/pikes.js.
#
#   python3 scripts/ninja-tower/pikes/cut.py <keepers.png>
#
# The sheet is a 3 x 3 grid of tiles: a near-black wall strip on each tile's left, the set pointing right, on a flat
# blue. A target pixel is opaque when enough of its block is set (thin chains need less), and takes the block's mean
# colour, snapped to the palette: dark iron, lit edges, steel tips, rust.
import sys, json, os
import numpy as np
from PIL import Image

RAMP = ["#010510","#050b1d","#0c172b","#131f35","#1b314f","#243c5a","#2b4e72","#376b98","#538eba","#76add2","#a6d1ed","#cde9f8","#e1f6fe"]
RUST = ["#1e1a24","#3b2a2a","#6a4130"]
PAL = RAMP + RUST
KEYS = "0123456789abcdef"   # one character per palette entry; '.' is clear
rgb = np.array([[int(h[i:i+2], 16) for i in (1, 3, 5)] for h in PAL], float)

def snap(c):
    # rust only for warm pixels; everything else on the blue ramp
    warm = c[0] > c[2] + 8
    cand = range(len(RAMP), len(PAL)) if warm else range(len(RAMP))
    return min(cand, key=lambda i: ((rgb[i] - c) ** 2).sum())

def tile_sprite(t, scale):
    a = np.asarray(t, float)
    h, w, _ = a.shape
    lum = a.mean(2)
    m = 14
    a, lum = a[m:h - m, :], lum[m:h - m, :]
    # the wall strip: the dark columns on the left
    dark = (lum < 55).mean(0)
    wx = 0
    while wx < w // 3 and dark[wx] > 0.6: wx += 1
    if wx == 0:
        while wx < w // 3 and dark[wx] < 0.6: wx += 1
        while wx < w // 3 and dark[wx] > 0.6: wx += 1
    bg = np.median(a[:, w // 2:], axis=(0, 1))
    fg = (np.abs(a - bg).sum(2) > 60)
    fg[:, :wx + 2] = False
    # the next tile's wall strip and the grid's rules: long dark runs across the whole tile, never part of a set
    fg[:, wx + 2:][:, dark[wx + 2:] > 0.45] = False
    fg[(lum < 55).mean(1) > 0.45, :] = False
    ys, xs = np.nonzero(fg)
    if len(ys) == 0: return None
    # the mount: where the set meets the wall
    near = xs < xs.min() + 40
    ay = ys[near].mean()
    f = 1 / scale
    x0 = wx + 2
    y0, y1 = ys.min(), ys.max() + 1
    # anchor sits on a target row
    oy = (ay - y0) % f
    y0 = int(y0 - (f - oy)) if oy else y0
    W = int(np.ceil((xs.max() + 1 - x0) / f)); H = int(np.ceil((y1 - y0) / f))
    rows = []
    for j in range(H):
        row = ""
        for i in range(W):
            ya, yb = int(y0 + j * f), int(y0 + (j + 1) * f); xa, xb = int(x0 + i * f), int(x0 + (i + 1) * f)
            blk = fg[max(0, ya):yb, xa:xb]
            if blk.size == 0 or blk.mean() < 0.3: row += "."; continue
            c = a[max(0, ya):yb, xa:xb][blk].mean(0)
            row += KEYS[snap(c)]
        rows.append(row)
    return {"rows": rows, "ax": 0, "ay": int(round((ay - y0) / f))}

src = Image.open(sys.argv[1]).convert("RGB")
TW, TH = src.width // 3, src.height // 3
# the reduction: a set's long lances run about 30 pixels at full size on the 270-wide grid
BASE = 1 / 21
SIZES = [1, 0.75, 0.5, 0.35]
sets = []
for k in range(9):
    t = src.crop(((k % 3) * TW, (k // 3) * TH, (k % 3 + 1) * TW, (k // 3 + 1) * TH))
    sets.append([tile_sprite(t, BASE * s) for s in SIZES])

out = os.path.join(os.path.dirname(__file__), "../../../lib/ninja-tower/tower/pikes.js")
with open(out, "w") as fh:
    fh.write("// The pike sets, cut from the Weave sheet Marcos kept (9 of 12) and reduced to the tower's grid by\n")
    fh.write("// scripts/ninja-tower/pikes/cut.py. Generated: edit the script, not this file.\n")
    fh.write("// Each set comes at four sizes (1, 0.75, 0.5, 0.35); rows read left to right from the wall, one character a\n")
    fh.write("// pixel: '.' clear, otherwise an index into PIKE_PAL. (ax, ay) is the mount, on the wall.\n")
    fh.write("export const PIKE_PAL = " + json.dumps(PAL) + ";\n")
    fh.write("export const PIKE_SIZES = " + json.dumps(SIZES) + ";\n")
    fh.write("export const PIKE_SETS = " + json.dumps(sets, separators=(",", ":")) + ";\n")
for k, s in enumerate(sets):
    print(k, [(len(v["rows"][0]), len(v["rows"])) for v in s])
