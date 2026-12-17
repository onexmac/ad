# The real pikes for eva01's zones (17 Dec): the same nine sets Marcos kept, cut again from his sheet at the size
# the new looks draw them (a lance about 60 pixels on the 270-wide grid, near twice the tower's old size) and in plain
# iron, not the canyon's blues, so each zone's light can grade them. Writes lib/ninja-tower/tower/realPikes.js.
#
#   python3 scripts/ninja-tower/pikes/real.py scripts/ninja-tower/pikes/keepers.png
#
# The cutting is cut.py's (tile_sprite, by rules: a target pixel is set when enough of its block is); only the size and
# the palette differ.
import sys, json, os, types
import numpy as np
from PIL import Image

src_code = open(os.path.join(os.path.dirname(__file__), "cut.py")).read().split("src = Image.open")[0]
cut = types.ModuleType("cut"); exec(src_code, cut.__dict__)

IRON = ["#0b0d10", "#14171b", "#1e2227", "#2a2f35", "#383e46", "#4a515b", "#5f6771", "#78818c", "#959ea9", "#b4bcc6", "#d3d9df", "#eef2f4"]
RUST = ["#2a1d19", "#4a2c22", "#7a4a33", "#a0623c"]
PAL = IRON + RUST
rgb = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in PAL], float)
def snap(c):
    warm = c[0] > c[2] + 12
    cand = range(len(IRON), len(PAL)) if warm else range(len(IRON))
    # the sheet's iron is blue-lit: match by lightness, so it lands on the grey ramp a step for a step
    L = c.mean()
    return min(cand, key=lambda i: (rgb[i].mean() - L) ** 2 if i < len(IRON) else ((rgb[i] - c) ** 2).sum())
cut.snap = snap
cut.KEYS = "0123456789abcdef"

src = Image.open(sys.argv[1]).convert("RGB")
TW, TH = src.width // 3, src.height // 3
SCALE = 1 / 21 * 1.7
sets = []
for k in range(9):
    t = src.crop(((k % 3) * TW, (k // 3) * TH, (k % 3 + 1) * TW, (k // 3 + 1) * TH))
    s = cut.tile_sprite(t, SCALE)
    sets.append(s); print(k, len(s["rows"][0]), len(s["rows"]), s["ay"])
out = os.path.join(os.path.dirname(__file__), "../../../lib/ninja-tower/tower/realPikes.js")
with open(out, "w") as fh:
    fh.write("// The real pikes: Marcos's nine sets at the new looks' size, in plain iron (scripts/ninja-tower/pikes/real.py).\n")
    fh.write("// Generated: edit the script. Rows read from the wall outward; '.' clear, else an index into REAL_PAL; ay: the mount.\n")
    fh.write("export const REAL_PAL = " + json.dumps(PAL) + ";\n")
    fh.write("export const REAL_PIKES = " + json.dumps(sets, separators=(",", ":")) + ";\n")
