# Cuts Weave's zone plates (17 Dec) into eva01's zone layers, at the art's own pixel size.
#
#   python3 scripts/ninja-tower/zones/cut.py <dir with far1..far6, mid1..mid6, wallA, wallB .png>
#
# The raws are 1536 x 2752 (Nano Banana Pro, 9:16 2K); out of the repo, too big. Weave pasted its reference into the
# bottom of some (far1, far6, mid6, wallA: our walls and ninja), so those are cropped above it. far5 came back with the
# walls in it, so the night plate is far4's skyline re-lit: navy, a moon, stars. far6 keeps only its sea of clouds,
# under a dawn sky drawn here. Everything is box-shrunk to 320 wide, then held to a few colours so it stays pixel art.
import sys, os
from PIL import Image, ImageDraw

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), "../../../lib/ninja-tower/tower/zones")
NW = 320                      # native width: covers the widest art canvas (screen.js)
K = 1536 / NW                 # source pixels per art pixel
NH = round(2752 / K)          # 573

def load(n): return Image.open(os.path.join(SRC, n + ".png")).convert("RGB")
def shrink(im, colors):
    w, h = round(im.width / K), round(im.height / K)
    return im.resize((w, h), Image.BOX).quantize(colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
def crop(im, t, b): return im.crop((0, round(im.height * t), im.width, round(im.height * b)))
def extend(im, H, top_fill=None, bottom_fill=None, at=0):
    # stretch a cropped plate back to H rows: flat colour (its own edge row's colour) above and below
    o = Image.new("RGB", (im.width, H))
    tf = top_fill or im.getpixel((im.width // 2, 0)); bf = bottom_fill or im.getpixel((im.width // 2, im.height - 1))
    ImageDraw.Draw(o).rectangle([0, 0, im.width, at], fill=tf)
    ImageDraw.Draw(o).rectangle([0, at + im.height, im.width, H], fill=bf)
    o.paste(im, (0, at)); return o
def save(im, n): im.save(os.path.join(OUT, n + ".png"), optimize=True); print(n, im.size)

# ---- far plates (sky and the distance) ----
f1 = shrink(crop(load("far1"), 0, 0.615), 40); save(extend(f1, NH), "far1")
f2 = shrink(crop(load("far2"), 0.26, 1), 24); save(extend(f2, NH, at=NH - f2.height), "far2")
save(shrink(load("far3"), 48), "far3")
f4 = shrink(load("far4"), 40); save(f4, "far4")

# night: far4 re-lit. Its light becomes the sky's navy steps, its dark the silhouettes; a moon and stars on top
NIGHT = [(9, 13, 30), (14, 20, 44), (20, 29, 60), (28, 40, 78), (40, 55, 98), (58, 76, 118)]
n = Image.new("RGB", f4.size); px = f4.load(); npx = n.load()
for y in range(f4.height):
    for x in range(f4.width):
        r, g, b = px[x, y]; L = (0.3 * r + 0.55 * g + 0.15 * b) / 255
        sky = L > 0.42 and r > b                       # far4's warm sky
        k = 2 + round((1 - y / f4.height) * 0) if not sky else min(5, 1 + round(L * 4.2))
        if not sky: k = max(0, min(3, round(L * 6)))
        npx[x, y] = NIGHT[k]
d = ImageDraw.Draw(n); mx, my = 214, 92
for rr, c in [(30, NIGHT[3]), (24, NIGHT[4]), (18, (92, 108, 140))]: d.ellipse([mx - rr, my - rr, mx + rr, my + rr], fill=c)
d.ellipse([mx - 13, my - 13, mx + 13, my + 13], fill=(226, 230, 214)); d.ellipse([mx - 4, my - 9, mx + 3, my - 3], fill=(198, 204, 190))
import random; random.seed(5)
for _ in range(90):
    x, y = random.randrange(NW), random.randrange(int(NH * 0.45))
    if n.getpixel((x, y)) in (NIGHT[4], NIGHT[5], NIGHT[3]) and (abs(x - mx) > 34 or abs(y - my) > 34):
        n.putpixel((x, y), (200, 210, 230) if random.random() < 0.3 else (120, 136, 170))
save(n, "far5")

# dawn: a lilac-to-gold sky in flat bands, a low sun, far6's sea of clouds across the lower half
band = shrink(crop(load("far6"), 0.512, 0.765), 28)
top = round(NH * 0.47)
o = Image.new("RGB", (NW, NH)); d = ImageDraw.Draw(o)
STEPS = [(150, 132, 186), (172, 146, 192), (196, 160, 190), (220, 176, 180), (238, 196, 170), (248, 214, 160)]
for i, c in enumerate(STEPS):
    d.rectangle([0, round(top * i / len(STEPS)), NW, round(top * (i + 1) / len(STEPS))], fill=c)
d.ellipse([60, top - 26, 100, top + 14], fill=(255, 236, 190)); d.ellipse([66, top - 20, 94, top + 8], fill=(255, 248, 222))
o.paste(band, (0, top)); d.rectangle([0, top + band.height, NW, NH], fill=band.getpixel((NW // 2, band.height - 1)))
save(o, "far6")

# ---- mid plates: magenta keyed out at full size, then shrunk with hard edges ----
def keyed(im, t=0, b=1, colors=32):
    im = crop(im, t, b); w, h = round(im.width / K), round(im.height / K)
    mask = Image.new("L", im.size); m = mask.load(); p = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, bb = p[x, y]; m[x, y] = 0 if (r - g > 70 and bb - g > 50) or (r - g > 30 and bb - g > 30 and r + bb > 250) else 255   # magenta, and its glow
    a = mask.resize((w, h), Image.BOX).point(lambda v: 255 if v > 190 else 0)
    # colour from the unkeyed pixels only (keyed ones as black, divided back out by coverage)
    black = Image.new("RGB", im.size); black.paste(im, mask=mask)
    rgb = black.resize((w, h), Image.BOX); cov = mask.resize((w, h), Image.BOX)
    rp, cp = rgb.load(), cov.load()
    for y in range(h):
        for x in range(w):
            c = max(1, cp[x, y]); rp[x, y] = tuple(min(255, v * 255 // c) for v in rp[x, y])
    rgb = rgb.quantize(colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
    rgb.putalpha(a); return rgb
def scrub(im, bad):
    # clear what the key missed: pixels bad() says are the magenta's glow, not the plate
    p = im.load()
    for y in range(im.height):
        for x in range(im.width):
            if p[x, y][3] and bad(im, p, x, y): p[x, y] = (0, 0, 0, 0)
    return im
purple = lambda im, p, x, y: p[x, y][2] - p[x, y][1] > 6 and p[x, y][0] - p[x, y][1] > -6   # grey-teal plates: any lean to violet is the key's
lum = lambda c: 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2]
def blob(im, p, x, y):
    # the night plate: anything light in a clump (its rims and windows are single pixels)
    if lum(p[x, y]) < 110: return False
    n = sum(1 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < im.width and 0 <= y + dy < im.height and p[x + dx, y + dy][3] and lum(p[x + dx, y + dy]) >= 110)
    return n >= 2
for i in (1, 2): save(scrub(keyed(load(f"mid{i}"), 0, 0.9), purple), f"mid{i}")     # a band of magenta haze along their bottoms
for i in (3, 4): save(keyed(load(f"mid{i}")), f"mid{i}")
save(scrub(keyed(load("mid5")), blob), "mid5")
save(keyed(load("mid6"), 0, 0.575), "mid6")

# ---- wall faces ----
save(shrink(crop(load("wallA"), 0, 0.62), 24), "wallA")
save(shrink(load("wallB"), 24), "wallB")
