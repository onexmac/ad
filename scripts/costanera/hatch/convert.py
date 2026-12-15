"""Costanera: Weave's model of your car (hatch.glb, Meshy 7.1 from Marcos's three stills, 15 Dec) cut for the game.

    pip install trimesh pillow numpy
    python3 scripts/costanera/hatch/convert.py [hatch.glb] [public/kit/costanera/hatch.bin]

What it does, in order:
  1. Turns it to the game's axes (x+ left, y up, z+ forward; the model's nose points down its own -x) and scales it so
     the car is 3.8 m long, the size of the physics box, with the tyres' feet on the ground.
  2. Cuts out its four wheels (every triangle inside a wheel's drum): the game's own wheels turn and steer there, and
     their places, sizes and tracks go into the file's header.
  3. Paints each triangle the texture's colour at its middle (the game's cars wear a colour per triangle; the texture
     itself never ships), splitting the ones that straddle an edge in the paint so the edge stays clean, and sorts
     the triangles into three parts by that colour: lamps (saturated amber and red, drawn through the haze), detail
     (glass, rubber, black trim: darker, less shine) and body (the paint, lifted to white).
  4. Finds the tail lamps (the red at the back) for the brake-light glow, and writes hatch.bin (hatch.js reads it).
"""
import json, struct, sys
from pathlib import Path
import numpy as np
import trimesh

HERE = Path(__file__).resolve().parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "hatch.glb"
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else HERE.parents[2] / "public/kit/costanera/hatch.bin"

LENGTH = 3.8  # metres, nose to tail
SPLITS, EDGE = 1, 160  # how many times a triangle on an edge in the paint is split, and how sharp an edge counts
# the wheels as measured on the model (its own units): centres along its x, the tyre's radius, the tyre's inner and
# outer faces from the middle (front, rear)
WX = (-0.538, 0.519)
WR = 0.143
WZ_IN = (0.328, 0.349)
WZ_OUT = (0.452, 0.496)

m = trimesh.load(SRC).to_geometry()
V0 = np.asarray(m.vertices, float)
F = np.asarray(m.faces)
bottom = V0[:, 1].min()
s = LENGTH / (V0[:, 0].max() - V0[:, 0].min())

# 2. the wheels, cut in the model's own units
cen0 = V0[F].mean(1)
cut = np.zeros(len(F), bool)
wy = bottom + WR
for i, wx in enumerate(WX):
    tri = V0[F]
    d = np.hypot(tri[:, :, 0] - wx, tri[:, :, 1] - wy)
    z = np.abs(tri[:, :, 2])
    inside = (d < WR * 1.06) & (z > WZ_IN[i] - 0.012)
    cut |= inside.all(1)
F = F[~cut]

# 3. colours. A triangle that straddles an edge in the paint (white body, black trim) would wear one colour across
# it and the edge would come out in teeth: those are split in four (SPLITS times over at most), until each piece sits on one
# colour
uv = np.asarray(m.visual.uv)
T = np.asarray(m.visual.material.baseColorTexture.convert("RGB")).astype(int)
H, W = T.shape[:2]

def tex(u):
    return T[np.clip((1 - u[..., 1] % 1) * H, 0, H - 1).astype(int), np.clip((u[..., 0] % 1) * W, 0, W - 1).astype(int)]

P3 = V0[F]  # (n, 3, 3) corners
U3 = uv[F]  # (n, 3, 2)
for _ in range(SPLITS):
    samples = tex(np.concatenate([U3, U3.mean(1, keepdims=True)], 1))  # corners and middle
    spread = np.abs(samples - samples[:, 3:4]).sum(2).max(1)
    split = spread > EDGE
    if not split.any():
        break
    a, b, c = P3[split, 0], P3[split, 1], P3[split, 2]
    ua, ub, uc = U3[split, 0], U3[split, 1], U3[split, 2]
    ab, bc, ca = (a + b) / 2, (b + c) / 2, (c + a) / 2
    uab, ubc, uca = (ua + ub) / 2, (ub + uc) / 2, (uc + ua) / 2
    P3 = np.concatenate([P3[~split], np.stack([a, ab, ca], 1), np.stack([ab, b, bc], 1), np.stack([ca, bc, c], 1), np.stack([ab, bc, ca], 1)])
    U3 = np.concatenate([U3[~split], np.stack([ua, uab, uca], 1), np.stack([uab, ub, ubc], 1), np.stack([uca, ubc, uc], 1), np.stack([uab, ubc, uca], 1)])
C = tex(U3.mean(1))
# the corners again as shared points, so a part keeps its triangles joined
flat = P3.reshape(-1, 3).round(6)
V0, inv = np.unique(flat, axis=0, return_inverse=True)
F = inv.reshape(-1, 3)

# 1. axes and size: game (x, y, z) = s * (model z, model y - bottom, -model x)
V = np.stack([V0[:, 2], V0[:, 1] - bottom, -V0[:, 0]], 1) * s

mx, mn = C.max(1), C.min(1)
sat = (mx - mn) / np.maximum(mx, 1)
hue = np.zeros(len(C))
r, g, b = C[:, 0], C[:, 1], C[:, 2]
nz = mx > mn
hr = nz & (mx == r)
hg = nz & (mx == g) & ~hr
hb = nz & ~hr & ~hg
d = np.maximum(mx - mn, 1)
hue[hr] = (60 * (g - b)[hr] / d[hr]) % 360
hue[hg] = 60 * (b - r)[hg] / d[hg] + 120
hue[hb] = 60 * (r - g)[hb] / d[hb] + 240
lum = C.mean(1)
lamp = (sat > 0.35) & (mx > 90) & ((hue < 50) | (hue > 330))
detail = ~lamp & (lum < 95)
body = ~lamp & ~detail
# the texture carries the studio's light baked in, and the game lights it again: lift the paint so its brightest
# white is white
top = np.percentile(C[body].max(1), 92)
C[body] = np.clip(C[body] * (250 / max(top, 1)), 0, 255).astype(int)

# 4. tail lamps: the lamps at the back (amber and red; this car's tails are mostly amber), one block a side
cen = V[F].mean(1)
red = lamp & (cen[:, 2] < -LENGTH * 0.38) & (cen[:, 1] > 0.45)
tails = []
for side in (1, -1):
    q = V[F[red & (np.sign(cen[:, 0]) == side)]].reshape(-1, 3)
    if len(q):
        lo, hi = q.min(0), q.max(0)
        tails.append({"x": round(float((lo[0] + hi[0]) / 2), 3), "y": round(float((lo[1] + hi[1]) / 2), 3),
                      "w": round(float(hi[0] - lo[0]), 3), "h": round(float(hi[1] - lo[1]), 3), "z": round(float(lo[2]), 3)})

wheels = {
    "r": round(WR * s, 3),
    "w": round((np.mean(WZ_OUT) - np.mean(WZ_IN)) * s, 3),
    "z": [round(-WX[0] * s, 3), round(-WX[1] * s, 3)],
    "x": round((np.mean(WZ_IN) + np.mean(WZ_OUT)) / 2 * s, 3),
}
dims = {"L": round(float(V[:, 2].max() - V[:, 2].min()), 3), "W": round(float(V[:, 0].max() - V[:, 0].min()), 3), "H": round(float(V[:, 1].max()), 3)}

parts = []
blobs = []
def pad(b):
    return b + b"\0" * (-len(b) % 4)
for name, sel in (("body", body), ("detail", detail), ("lamps", lamp)):
    f = F[sel]
    used, inv = np.unique(f.ravel(), return_inverse=True)
    P = V[used].astype("<f4")
    I = inv.reshape(-1, 3)
    idx = 2 if len(used) < 65536 else 4
    I = I.astype("<u2" if idx == 2 else "<u4")
    parts.append({"name": name, "verts": int(len(used)), "tris": int(len(f)), "idx": idx})
    blobs += [pad(P.tobytes()), pad(I.tobytes()), pad(C[sel].astype(np.uint8).tobytes())]

head = json.dumps({"parts": parts, "wheels": wheels, "tails": tails, "dims": dims}, separators=(",", ":")).encode()
data = b"CSM1" + struct.pack("<I", len(head)) + pad(head) + b"".join(blobs)
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_bytes(data)
print(OUT, f"{len(data) / 1024:.0f} KB", "cut", int(cut.sum()), "tris;", {p["name"]: p["tris"] for p in parts})
print(json.dumps({"wheels": wheels, "tails": tails, "dims": dims}))
