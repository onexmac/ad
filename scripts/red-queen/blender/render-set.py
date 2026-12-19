# Red Square pieces: a vintage Soviet tournament set (after the Queen's Gambit final-game set).
# Boxwood for the movable pieces, crimson for the red queen, ebonised wood for the black sentries.
# Profiles were measured off the set's photographs in pixels; U turns them into scene units.
# Run with Blender's Python module: python render-set.py <outdir> [what...]   (what: board, pieces, block)
import bpy, bmesh, math, os, sys
from mathutils import Vector
from math import cos, sin, pi, tan, atan2, acos

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/redsquare-render'
ONLY = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)
U = .546 / 190          # the queen's foot (190 px across in the photo) keeps the first set's footprint

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = int(os.environ.get('RS_SAMPLES', 128))
scene.cycles.use_denoising = True
scene.render.threads_mode = 'AUTO'
scene.render.resolution_x = 488
scene.render.resolution_y = 568
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Standard'
scene.view_settings.exposure = float(os.environ.get('RS_EXPOSURE', -0.2))


import json
from bpy_extras.object_utils import world_to_camera_view
# one camera for the tray and every piece (Marcos, 16 Dec: "3d render the board ... instead of faking it in 2d"):
# straight down the board's length, from 52° up, orthographic, so a piece rendered once stands right on any square.
E = math.radians(52); PX = 240          # pixels per scene unit, the same in every render
S = .9                                   # a square: the queen's foot is 61% of it, as on a club board
world = bpy.data.worlds.new('Room'); scene.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.86, .80, .72, 1); bg.inputs[1].default_value = .32
def aim(o, at): o.rotation_euler = (Vector(at) - o.location).to_track_quat('-Z', 'Y').to_euler()
def area(name, loc, power, size, color):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = power; d.shape = 'DISK'; d.size = size; d.color = color
    o = bpy.data.objects.new(name, d); scene.collection.objects.link(o); o.location = loc; aim(o, (0, 0, 0))
# a window on the left, a little behind: everything is modelled by it and throws its shadow right and toward you
# the light theme in the sun (Marcos, 17 Dec: "It feels too sunset, kinda dark, like we are playing straight into a lamp.
# I want it to feel for the light version more like in the sun"): RS_SUN=1 makes the window the sun itself, white and
# high, crisp but not hard, and the room an open blue sky that fills every shadow
SUNLIT = os.environ.get('RS_SUN') == '1'
if SUNLIT:
    d = bpy.data.lights.new('Window, left', 'SUN'); d.energy = float(os.environ.get('RS_SUNW', 4.2)); d.angle = math.radians(2.5); d.color = (1, .975, .94)
    o = bpy.data.objects.new('Window, left', d); scene.collection.objects.link(o); o.location = (-6.4, 2.2, 9.0); aim(o, (0, 0, 0))
    bg.inputs[0].default_value = (.66, .78, 1, 1); bg.inputs[1].default_value = float(os.environ.get('RS_SKY', .75))
else: area('Window, left', (-6.4, 2.2, 9.0), 1150, 5.0, (1, .9, .76))
area('Front fill', (2.0, -9.0, 4.0), 130, 8.0, (.92, .95, 1))
area('Back rim', (4.0, 6.5, 4.5), 240, 4.0, (1, .96, .9))
# the lacquer's glow: a tall pale card where the coat mirrors the room for this camera (up and behind, at the camera's
# own 52°), brighter toward its top, seen only in reflections, so the coat shines from the far edge down
def glow_card(th):
    E_ = math.radians(52); d = Vector((0, math.cos(E_), math.sin(E_))) * 12
    bpy.ops.mesh.primitive_plane_add(size=1, location=d); g = bpy.context.object; g.name = 'Glow card'; g.scale = (14, 12, 1)
    aim(g, (0, 0, 0)); g.rotation_euler.rotate_axis('X', math.radians(180))
    m = bpy.data.materials.new('Glow'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 3; nt.links.new(sep.outputs['Y'], pw.inputs[0])
    st = nt.nodes.new('ShaderNodeMath'); st.operation = 'MULTIPLY'; st.inputs[1].default_value = float(os.environ.get('RS_GLOW', 5 if th == 'light' else .16)); nt.links.new(pw.outputs[0], st.inputs[0])
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = ((.9, .95, 1, 1) if SUNLIT else (1, .95, .88, 1)) if th == 'light' else (.8, .88, 1, 1); nt.links.new(st.outputs[0], em.inputs['Strength'])
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], out.inputs['Surface']); g.data.materials.append(m)
    g.visible_camera = g.visible_diffuse = g.visible_transmission = g.visible_volume_scatter = g.visible_shadow = False
    return g
cd = bpy.data.cameras.new('Table view'); cam = bpy.data.objects.new('Table view', cd); scene.collection.objects.link(cam)
cd.type = 'ORTHO'; scene.camera = cam
def frame(target, w, h):
    """point the camera at target from the fixed angle, w × h pixels at PX per unit"""
    d = 20; cam.location = Vector(target) + Vector((0, -d * cos(E), d * sin(E))); aim(cam, target)
    scene.render.resolution_x = w; scene.render.resolution_y = h; cd.ortho_scale = max(w, h) / PX
    bpy.context.view_layer.update()
def px(p):
    v = world_to_camera_view(scene, cam, Vector(p))
    return [round(v.x * scene.render.resolution_x, 2), round((1 - v.y) * scene.render.resolution_y, 2)]
# ---------- materials: waxed, turned wood ----------
def wood(name, base, dark, rough=.52, grain=.5, sheen=.18):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nd = nt.nodes; ln = nt.links
    bs = nd.get('Principled BSDF')
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Specular IOR Level'].default_value = .28
    bs.inputs['Sheen Weight'].default_value = sheen
    bs.inputs['Sheen Roughness'].default_value = .6
    bs.inputs['Subsurface Weight'].default_value = .03
    bs.inputs['Subsurface Radius'].default_value = (.03, .02, .01)
    tc = nd.new('ShaderNodeTexCoord')
    # grain runs up the piece, as it does in a turned blank: long streaks, gently wavering
    mp = nd.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, .08)
    ln.new(tc.outputs['Object'], mp.inputs['Vector'])
    wave = nd.new('ShaderNodeTexWave'); wave.wave_type = 'RINGS'; wave.rings_direction = 'Z'
    wave.inputs['Scale'].default_value = 14; wave.inputs['Distortion'].default_value = 2.5
    wave.inputs['Detail'].default_value = 3; wave.inputs['Detail Scale'].default_value = 1.6
    ln.new(mp.outputs[0], wave.inputs['Vector'])
    fine = nd.new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value = 140; fine.inputs['Detail'].default_value = 2
    ln.new(mp.outputs[0], fine.inputs['Vector'])
    ramp = nd.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = .35; ramp.color_ramp.elements[0].color = (*base, 1)
    ramp.color_ramp.elements[1].position = 1; ramp.color_ramp.elements[1].color = (*dark, 1)
    g = nd.new('ShaderNodeMath'); g.operation = 'MULTIPLY_ADD'; g.inputs[1].default_value = grain
    ln.new(wave.outputs['Fac'], g.inputs[0]); g.inputs[2].default_value = .3 * (1 - grain)
    f = nd.new('ShaderNodeMath'); f.operation = 'MULTIPLY_ADD'; f.inputs[1].default_value = .25
    ln.new(fine.outputs['Fac'], f.inputs[0]); ln.new(g.outputs[0], f.inputs[2])
    ln.new(f.outputs[0], ramp.inputs['Fac'])
    ln.new(ramp.outputs['Color'], bs.inputs['Base Color'])
    bump = nd.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .025; bump.inputs['Distance'].default_value = .002
    ln.new(fine.outputs['Fac'], bump.inputs['Height']); ln.new(bump.outputs[0], bs.inputs['Normal'])
    return m

BOX = wood('Boxwood', (.78, .55, .26), (.66, .43, .18), grain=.25)
CRIMSON = wood('Crimson stain', (.74, .07, .02), (.56, .045, .014), rough=.55, grain=.2)
EBONY = wood('Ebonised boxwood', (.016, .012, .010), (.008, .006, .005), rough=.48, grain=.2, sheen=.2)
# two players, a crowned queen each, on par (Marcos, 19 Dec: "one have white red queen be a bit lighter and blacks be
# darker crimson", and again, after trying the game's crimson for both: "let's do the darker red queen and lighter red
# queen approach"): the same crimson stain, over boxwood it comes out scarlet, over ebonised wood garnet. The bead says
# whose she is: boxwood for white, ebony for black.
SCARLET = wood('Scarlet stain', (.88, .15, .05), (.70, .09, .03), rough=.4, grain=.2)
# lacquered, a touch glossier than every other piece (Marcos, 19 Dec: "May be the scarlet queen can be a bit glossier
# than the rest of the pieces"): a clear coat over the stain, the wood under it a little smoother
GARNET = wood('Garnet stain', (.30, .022, .026), (.19, .012, .016), rough=.36, grain=.2, sheen=.24)
# and garnet too, the two crowned queens alike (Marcos: "Oh I thought the darker one was the scarlet. The other red queen
# too then")
for _m in (SCARLET, GARNET):
    _bs = _m.node_tree.nodes.get('Principled BSDF'); _bs.inputs['Coat Weight'].default_value = .75; _bs.inputs['Coat Roughness'].default_value = .09

# ---------- geometry ----------
root = None; mat = None
def link(o, m=None):
    o.parent = root; o.data.materials.append(m or mat); return o

def fillet(points, n=6):
    """points in photo pixels: (r, z, f). Every corner with f > 0 is rounded with radius f."""
    pts = [(r * U, z * U, f * U) for r, z, f in points]
    out = []
    for i, (r, z, f) in enumerate(pts):
        if f <= 0 or i == 0 or i == len(pts) - 1:
            out.append((r, z)); continue
        a = Vector(pts[i-1][:2]); p = Vector((r, z)); b = Vector(pts[i+1][:2])
        u = (a - p).normalized(); v = (b - p).normalized()
        ang = acos(max(-1, min(1, u.dot(v))))
        if ang > pi - 1e-3: out.append((r, z)); continue
        t = min(f / tan(ang / 2), (a - p).length * .5, (b - p).length * .5)
        rr = t * tan(ang / 2)
        p1 = p + u * t; p2 = p + v * t
        c = p + (u + v).normalized() * (rr / sin(ang / 2))
        a1 = atan2(p1.y - c.y, p1.x - c.x); a2 = atan2(p2.y - c.y, p2.x - c.x); d = a2 - a1
        while d > pi: d -= 2 * pi
        while d < -pi: d += 2 * pi
        for k in range(n + 1):
            ak = a1 + d * k / n; out.append((c.x + rr * cos(ak), c.y + rr * sin(ak)))
    return out

def smooth(points, steps=5):
    """Catmull-Rom through (r, z) points for the flowing trumpet stems; returns (r, z, 0) triples."""
    out = []
    P = [Vector(p[:2]) for p in points]
    for i in range(len(P) - 1):
        p0 = P[i-1] if i > 0 else P[i]; p1 = P[i]; p2 = P[i+1]; p3 = P[i+2] if i + 2 < len(P) else P[i+1]
        for s in range(steps):
            t = s / steps
            q = .5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)
            out.append((q.x, q.y, 0))
    out.append((P[-1].x, P[-1].y, 0))
    return out

def lathe(points, name, k=144, m=None):
    prof = fillet(points)
    bm = bmesh.new(); rings = []
    for r, z in prof:
        rings.append([bm.verts.new((max(r, 0) * cos(2 * pi * i / k), max(r, 0) * sin(2 * pi * i / k), z)) for i in range(k)])
    for j in range(len(rings) - 1):
        for i in range(k):
            n = (i + 1) % k
            try: bm.faces.new((rings[j][i], rings[j][n], rings[j+1][n], rings[j+1][i]))
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for f in me.polygons: f.use_smooth = True
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
    return link(o, m)

def bead(z, r, m, name='Bead', squash=1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r * U, location=(0, 0, z * U))
    o = bpy.context.object; o.name = name; o.scale.z = squash
    for f in o.data.polygons: f.use_smooth = True
    return link(o, m)

def foot(R, top, lip, stem):
    """The Soviet foot: a flat underside, a full rounded dome, then a thin lip the stem rises from."""
    return [(0, 0, 0), (R, 0, 3), (R, top * .3, 9), (R - 5, top * .75, 10), (lip + 2, top, 5),
            (lip - 1, top + 1, 1), (lip + 1, top + 5, 2), (stem + 2, top + 7, 1)]

def collar(z, r, neck, t=12):
    return [(neck, z, 2), (r, z + 3, 4), (r, z + t, 4), (neck, z + t + 3, 2)]

def delaunay(pts):
    """Bowyer–Watson over a few thousand points: the triangles, as index triples"""
    import numpy as np
    P = [tuple(p) for p in pts]; lo = np.min(pts, 0); hi = np.max(pts, 0); d = (hi - lo).max() * 20; c = (lo + hi) / 2
    P += [(c[0] - d, c[1] - d), (c[0] + d, c[1] - d), (c[0], c[1] + d)]; n = len(pts)
    def circ(t):
        (ax, ay), (bx, by), (cx, cy) = P[t[0]], P[t[1]], P[t[2]]
        D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
        ux = ((ax*ax + ay*ay) * (by - cy) + (bx*bx + by*by) * (cy - ay) + (cx*cx + cy*cy) * (ay - by)) / D
        uy = ((ax*ax + ay*ay) * (cx - bx) + (bx*bx + by*by) * (ax - cx) + (cx*cx + cy*cy) * (bx - ax)) / D
        return ux, uy, (ax - ux) ** 2 + (ay - uy) ** 2
    tris = {(n, n + 1, n + 2): circ((n, n + 1, n + 2))}
    for i in range(n):
        x, y = P[i]; bad = [t for t, (ux, uy, r2) in tris.items() if (x - ux) ** 2 + (y - uy) ** 2 < r2]
        edges = {}
        for t in bad:
            for e in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
                k = tuple(sorted(e)); edges[k] = edges.get(k, 0) + 1
            del tris[t]
        for (a, b), k in edges.items():
            if k == 1: t = (a, b, i); tris[t] = circ(t)
    return [t for t in tris if max(t) < n]

def carve(sil, name):
    """the knight's head carved, not cut (Marcos, 17 Dec: "Yours is to flat like a cookie cut, look how rounded and
    beautifully volumetric ... the soviet is"): its outline filled with points, each pushed out to either side by the
    head's thickness there, rounded down to nothing at the outline over a carving radius, so every edge is a round and
    the sides swell. Thick at the cheek and where the neck enters the collar, thinner down the muzzle, thin at the crest
    and the ear. sil in photo pixels × U, its straight bottom edge (z = 80) sunk into the collar and left open."""
    import numpy as np
    poly = np.array(sil, float)
    # the outline at about 3 px a point; the bottom edge carries points too but does not round the head
    pts, onb = [], []
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]; k = max(1, int(np.hypot(*(b - a)) / 3))
        bottom = abs(a[1] - 77) < .01 and abs(b[1] - 77) < .01
        for j in range(k): pts.append(a + (b - a) * j / k); onb.append(bottom)
    edge = np.array(pts); onb = np.array(onb)
    seg = [(poly[i], poly[(i + 1) % len(poly)]) for i in range(len(poly)) if not (abs(poly[i][1] - 77) < .01 and abs(poly[(i + 1) % len(poly)][1] - 77) < .01)]
    A = np.array([a for a, b in seg]); B = np.array([b for a, b in seg])
    def dist(q):
        ab = B - A; t = np.clip(((q[:, None, :] - A) * ab).sum(-1) / (ab * ab).sum(-1), 0, 1)
        return np.linalg.norm(q[:, None, :] - (A + ab * t[..., None]), axis=-1).min(1)
    def inside(q):
        x, y = q[:, 0:1], q[:, 1:2]; a, b = poly, np.roll(poly, -1, 0)
        c = ((a[:, 1] > y) != (b[:, 1] > y)) & (x < (b[:, 0] - a[:, 0]) * (y - a[:, 1]) / (b[:, 1] - a[:, 1] + 1e-9) + a[:, 0])
        return c.sum(1) % 2 == 1
    g = 4.2; xs, zs = np.meshgrid(np.arange(-95, 96, g), np.arange(77, 330, g * .866))
    xs = xs + (np.arange(xs.shape[0])[:, None] % 2) * g / 2
    grid = np.stack([xs.ravel(), zs.ravel()], 1); grid = grid[inside(grid)]
    near = np.linalg.norm(grid[:, None, :] - edge[None], axis=-1).min(1); grid = grid[near > g * .55]
    allp = np.concatenate([edge, grid]); ne = len(edge)
    tris = [t for t in delaunay(allp) if inside(allp[list(t)].mean(0)[None])[0]]
    x, z = allp[:, 0], allp[:, 1]
    sm = lambda v: np.clip(v, 0, 1) ** 2 * (3 - 2 * np.clip(v, 0, 1))
    T = 35 + 4 * sm((110 - z) / 30)                                         # the neck swells into the collar
    T = T * (1 - .42 * sm((x - 35) / 55))                                   # the muzzle tapers to its nose
    T = T * (1 - .45 * sm((z - 262) / 60))                                  # the crest thins to the ear
    T = T * (1 - .12 * sm((-x - 55) / 35))                                  # the mane's back a touch lean
    T = T + 6 * np.exp(-((x - 22) ** 2 + (z - 238) ** 2) / (2 * 28 ** 2))  # the cheek
    # the belly, rounded, not a flat cut (Marcos, 17 Dec): the chest swells under the jaw and its edge carves deeper
    T = T + 7 * np.exp(-((x - 32) ** 2 + (z - 140) ** 2) / (2 * 30 ** 2))
    R = 38 + 14 * np.exp(-((x - 40) ** 2 + (z - 140) ** 2) / (2 * 35 ** 2)); s_ = np.clip(dist(allp) / R, 0, 1); h = T * np.sqrt(1 - (1 - s_) ** 2)
    h[:ne][~onb] = 0
    # the carving's ridges (where the outline's two sides meet inside a thin part, the distance folds) sanded off:
    # each point's height eased toward its neighbours', the outline held
    nb = [set() for _ in range(len(allp))]
    for a_, b_, c_ in tris: nb[a_] |= {b_, c_}; nb[b_] |= {a_, c_}; nb[c_] |= {a_, b_}
    nb = [list(n_) for n_ in nb]; fixed = np.zeros(len(allp), bool); fixed[:ne][~onb] = True
    for _ in range(int(os.environ.get('RS_SAND', 10))):
        h = np.where(fixed, h, .5 * h + .5 * np.array([h[n_].mean() if n_ else h[i] for i, n_ in enumerate(nb)]))
    bm = bmesh.new()
    front = [bm.verts.new((x[i] * U, -h[i] * U, z[i] * U)) for i in range(len(allp))]
    back = [front[i] if (i < ne and not onb[i]) else bm.verts.new((x[i] * U, h[i] * U, z[i] * U)) for i in range(len(allp))]
    for t in tris:
        a, b, c = t
        try: bm.faces.new((front[a], front[b], front[c]))
        except ValueError: pass
        try: bm.faces.new((back[c], back[b], back[a]))
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); return o

def make(kind, m, accent):
    global root, mat
    mat = m
    root = bpy.data.objects.new(kind, None); scene.collection.objects.link(root)

    if kind == 'q':
        stem = smooth([(73, 60), (57, 76), (45, 98), (36, 130), (30, 170), (26, 215), (24, 255), (23, 290)])
        prof = foot(95, 50, 79, 73) + stem + collar(291, 55, 23, 13)
        prof += [(25, 310, 2)] + smooth([(25, 312), (28, 330), (32, 350), (37, 366), (42, 374)], 3)
        prof += [(54, 379, 2), (58, 384, 2), (53, 387, 2), (36, 388, 3), (18, 391, 0), (0, 392, 0)]
        lathe(prof, 'Queen')
        bead(410, 21, accent, 'Queen bead')

    if kind == 'b':
        stem = smooth([(68, 60), (54, 75), (43, 94), (35, 120), (29, 152), (25, 188), (22, 220), (21, 236)])
        prof = foot(89, 50, 74, 68) + stem + collar(236, 54, 21, 13)
        prof += [(18, 255, 0)] + smooth([(19, 257), (27, 263), (34, 272), (38, 287), (37, 306), (32, 327), (24, 346), (14, 361), (5, 369), (0, 371)], 4)
        lathe(prof, 'Bishop')

    if kind == 'r':
        body = smooth([(70, 60), (63, 72), (58, 90), (55, 115), (53, 150), (52, 190), (52, 212)])
        prof = foot(90, 50, 76, 70) + body
        prof += [(57, 218, 4), (66, 226, 3), (66, 251, 1), (63, 253, 1), (66, 256, 1), (66, 273, 4), (61, 278, 2),
                 (55, 278, 1), (54, 268, 2), (0, 267, 0)]
        lathe(prof, 'Rook')

    if kind == 'p':
        stem = smooth([(58, 47), (46, 59), (36, 75), (28, 96), (23, 121), (20, 146), (19, 157)])
        prof = foot(78, 38, 64, 58) + stem + collar(157, 45, 19, 9)
        prof += [(17, 172, 0)]
        hz, hr, hv = 195, 37, 34
        a0 = math.asin(max(-1, min(1, (174 - hz) / hv)))
        for k in range(1, 25):
            a = a0 + (pi / 2 - a0) * k / 24
            prof.append((hr * cos(a), hz + hv * sin(a), 0))
        lathe(prof, 'Pawn')

    if kind == 'n':
        prof = foot(89, 48, 75, 74) + [(78, 57, 2), (71, 59, 1), (66, 61, 2), (48, 80, 3), (45, 84, 1), (0, 84, 0)]
        lathe(prof, 'Knight base')
        # the flat cut-out head, facing right, traced from the smooth Soviet knight's photograph (Marcos, 17 Dec: "3d
        # Knight"): its outline at 2 px, in photo pixels × .2163 about the piece's axis, z from the base's top (80)
        sil = [(3.5, 327), (1.1, 325.9), (-5.6, 314), (-13.8, 302.6), (-25.5, 289.8), (-40, 279), (-63.8, 265.6),
               (-74, 256.9), (-80.2, 248.5), (-84.6, 240.1), (-87.6, 231.4), (-89.3, 223.4), (-90.6, 208.9), (-89.3,
               188.6), (-85.7, 169.5), (-79.8, 150.3), (-73.8, 135.8), (-64.7, 117.9), (-49.5, 92.5), (-42.5, 77),
               (38, 77), (50.2, 111.1), (56.2, 126.9), (58.8, 140.8), (58, 152.2),
               (54.9, 161.1), (48, 170.6), (41.7, 176.5), (19.3, 193.3), (16.2, 196.4), (13, 202.9), (13, 209.3),
               (14.5, 212.4), (16.9, 214.8), (22.5, 217.1), (68.4, 213.9), (74.2, 214.3), (79.2, 216.1), (82.6,
               218.9), (85.7, 224.1), (86.7, 230.3), (85.2, 232.1), (85.2, 234.2), (88.3, 235.5), (88.9, 236.6),
               (93, 253.9), (92.6, 260.4), (91.3, 263.4), (88.9, 266), (39.8, 282.5), (27.9, 287.4), (26.8, 288.7),
               (25.5, 297.6), (23.6, 301.5), (20.3, 303.7), (12.3, 305.8), (9.3, 308.2), (9.5, 324), (8.7, 325.3)]
        o = carve(sil, 'Knight head'); link(o)
        o.modifiers.new('Smooth', 'SUBSURF').levels = 1
        for f in o.data.polygons: f.use_smooth = True
    return root


def boardwood(name, base, dark, rough=.5, grain=.55, scale=(1, 9, 1)):
    """flat-sawn board: long streaks along x"""
    m = wood(name, base, dark, rough=rough, grain=grain)
    nd = m.node_tree.nodes
    nd['Mapping'].inputs['Scale'].default_value = (.12, 1, 1)
    w = nd['Wave Texture']; w.wave_type = 'BANDS'; w.bands_direction = 'Y'; w.inputs['Scale'].default_value = 5; w.inputs['Distortion'].default_value = 4
    w.inputs['Detail Scale'].default_value = 2.5
    nd['Noise Texture'].inputs['Scale'].default_value = 60
    return m
THEMES = {
  # light: a maple tray, maple and walnut squares
  'light': dict(frame=((.66, .42, .21), (.50, .30, .14)), a=((.82, .63, .41), (.72, .53, .33)), b=((.38, .22, .12), (.27, .15, .08)),
                red=((.62, .06, .03), (.45, .04, .02))),
  # dark: wood stained blue-black (Marcos, 16 Dec: "dark should have darker blueish wood")
  'dark':  dict(frame=((.028, .05, .105), (.016, .03, .068)), a=((.12, .18, .29), (.085, .135, .225)), b=((.07, .105, .175), (.05, .08, .135)),
                red=((.40, .04, .03), (.27, .025, .02))),
}
N = 4; FR = int(os.environ.get('RS_ROWS', 4)); ROWS = FR + 1; FIELD = N * S; FH = FR * S; DEPTH = ROWS * S
# 4×4 squares, and a ledge one square deep beneath them; RS_ROWS=8 the tall tray, 8×4 (Marcos, 19 Dec: "Give me an eva02 with
# a 8x4 (tall) board")
RAIL = .34; RIM = .13; T = .36; CR = .22       # rail width and height above the squares, board thickness, corner radius

def rounded(w, d, r, z0, z1, name, seg=10, cx0=0, cy0=0):
    bm = bmesh.new(); pts = []
    for cx, cy, a0 in ((w/2 - r, d/2 - r, 0), (-w/2 + r, d/2 - r, 90), (-w/2 + r, -d/2 + r, 180), (w/2 - r, -d/2 + r, 270)):
        for k in range(seg + 1):
            a = math.radians(a0 + 90 * k / seg); pts.append((cx0 + cx + r * cos(a), cy0 + cy + r * sin(a)))
    lo = [bm.verts.new((x, y, z0)) for x, y in pts]; hi = [bm.verts.new((x, y, z1)) for x, y in pts]
    bm.faces.new(list(reversed(lo))); bm.faces.new(hi)
    for i in range(len(pts)):
        j = (i + 1) % len(pts); bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); return o

def sq_center(r, c): return (-FIELD/2 + (c + .5) * S, DEPTH/2 - (r + .5) * S)

# scanned wood (Poly Haven veneers, CC0) for the tray, the squares and the stones (Marcos, 17 Dec: "it gotta look like I
# want to lick the wood"): the photograph's colour under a tint, its grain as relief, a waxed coat over it. Laid by box
# projection on the object; a frame's side rails take the grain along their own length; each square is cut from a
# different part of the sheet.
SCANS = os.environ.get('RS_SCANS', '')
CALM = float(os.environ.get('RS_CALM', .5))   # how much of the scans' grain is taken out: 0 the photograph's, 1 none
# light squares maple stained to birch gold, dark ones figured rosewood (its grain runs down its sheet: turn = 90), the
# frame teak; at night the same woods under a blue stain
SCAN = {'light': dict(frame=('teak_veneer', (1.0, .86, .72)), a=('cherry_veneer', (1.0, .9, .72)), b=('rosewood_veneer1', (.9, .72, .6), .24, 90),
                      red=('sapele_veneer_02', (.95, .2, .14))),
        # at night the stain takes the wood's own colour away and leaves its grain: a blue-black dye, the colour given here
        'dark':  dict(frame=('teak_veneer', (.045, .07, .14), .4, 0, True), a=('cherry_veneer', (.14, .2, .33), .4, 0, True),
                      b=('rosewood_veneer1', (.065, .095, .17), .24, 90, True), red=('sapele_veneer_02', (.8, .16, .12)))}
def scanwood(name, scan, tint, k=.4, turn=0, dye=False, rails=False, coat=.8):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nd = nt.nodes; ln = nt.links
    bs = nd.get('Principled BSDF')
    bs.inputs['Specular IOR Level'].default_value = .4; bs.inputs['Coat Weight'].default_value = coat
    bs.inputs['Coat Roughness'].default_value = .11; bs.inputs['Sheen Weight'].default_value = .12; bs.inputs['Sheen Roughness'].default_value = .6
    tc = nd.new('ShaderNodeTexCoord'); oi = nd.new('ShaderNodeObjectInfo')
    jit = nd.new('ShaderNodeVectorMath'); jit.operation = 'MULTIPLY'; jit.inputs[1].default_value = (7.3, 5.1, 0)
    ln.new(oi.outputs['Random'], jit.inputs[0])
    def sample(rot):
        mp = nd.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (k, k, k); mp.inputs['Rotation'].default_value = (0, 0, math.radians(rot + turn))
        add = nd.new('ShaderNodeVectorMath'); add.operation = 'ADD'; ln.new(tc.outputs['Object'], add.inputs[0]); ln.new(jit.outputs[0], add.inputs[1])
        ln.new(add.outputs[0], mp.inputs['Vector'])
        out = []
        for kind in ('diff', 'rough'):
            t = nd.new('ShaderNodeTexImage'); t.projection = 'BOX'; t.projection_blend = .25
            t.image = bpy.data.images.load(os.path.join(SCANS, f'{scan}-{kind}.jpg'), check_existing=True)
            if kind != 'diff': t.image.colorspace_settings.name = 'Non-Color'
            ln.new(mp.outputs[0], t.inputs['Vector']); out.append(t.outputs['Color'])
        return out
    (c0, r0) = sample(90)   # the scans' grain runs down the sheet: turned, it runs across the tray
    if rails:   # a side rail's grain runs along it
        (c1, r1) = sample(0)
        sep = nd.new('ShaderNodeSeparateXYZ'); ln.new(tc.outputs['Object'], sep.inputs[0])
        ab = nd.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; ln.new(sep.outputs['X'], ab.inputs[0])
        gt = nd.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = FIELD / 2 - .01; ln.new(ab.outputs[0], gt.inputs[0])
        ab2 = nd.new('ShaderNodeMath'); ab2.operation = 'ABSOLUTE'; ln.new(sep.outputs['Y'], ab2.inputs[0])
        lt = nd.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = DEPTH / 2 + .01; ln.new(ab2.outputs[0], lt.inputs[0])
        mask = nd.new('ShaderNodeMath'); mask.operation = 'MULTIPLY'; ln.new(gt.outputs[0], mask.inputs[0]); ln.new(lt.outputs[0], mask.inputs[1])
        mc = nd.new('ShaderNodeMix'); mc.data_type = 'RGBA'; ln.new(mask.outputs[0], mc.inputs['Factor']); ln.new(c0, mc.inputs['A']); ln.new(c1, mc.inputs['B'])
        mr = nd.new('ShaderNodeMix'); mr.data_type = 'RGBA'; ln.new(mask.outputs[0], mr.inputs['Factor']); ln.new(r0, mr.inputs['A']); ln.new(r1, mr.inputs['B'])
        col, rough = mc.outputs['Result'], mr.outputs['Result']
    else: col, rough = c0, r0
    tintn = nd.new('ShaderNodeMix'); tintn.data_type = 'RGBA'; tintn.blend_type = 'MULTIPLY'; tintn.inputs['Factor'].default_value = 1
    if CALM and not dye:   # the grain quieter, its mean colour kept (Marcos, 17 Dec: "The veta wood is too visible")
        im = bpy.data.images.load(os.path.join(SCANS, f'{scan}-diff.jpg'), check_existing=True); px = im.pixels[:]
        lin = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
        mean = [sum(lin(v) for v in px[i::4 * 16]) / len(px[i::4 * 16]) for i in range(3)]
        cm = nd.new('ShaderNodeMix'); cm.data_type = 'RGBA'; cm.inputs['Factor'].default_value = CALM
        ln.new(col, cm.inputs['A']); cm.inputs['B'].default_value = (*mean, 1); col = cm.outputs['Result']
    if dye:   # the grain's light and dark only, about 1 on average, so the dye's colour is the wood's
        im = bpy.data.images.load(os.path.join(SCANS, f'{scan}-diff.jpg'), check_existing=True); px = im.pixels[:]
        avg = (sum(px[0::4]) * .2126 + sum(px[1::4]) * .7152 + sum(px[2::4]) * .0722) / (len(px) / 4)
        bw = nd.new('ShaderNodeRGBToBW'); ln.new(col, bw.inputs[0])
        nm = nd.new('ShaderNodeMath'); nm.operation = 'MULTIPLY_ADD'; c = (.5 if k < .3 else .7) * (1 - CALM)   # the dye calms a loud figure
        nm.inputs[1].default_value = c / max(.02, avg ** 2.2); nm.inputs[2].default_value = 1 - c; ln.new(bw.outputs[0], nm.inputs[0])
        cc = nd.new('ShaderNodeCombineXYZ')
        for i in range(3): ln.new(nm.outputs[0], cc.inputs[i])
        col = cc.outputs[0]
    ln.new(col, tintn.inputs['A']); tintn.inputs['B'].default_value = (*tint, 1)
    # no two pieces of wood alike: each square a shade lighter or darker than its neighbour
    vj = nd.new('ShaderNodeMath'); vj.operation = 'MULTIPLY_ADD'; vj.inputs[1].default_value = .14; vj.inputs[2].default_value = .93
    ln.new(oi.outputs['Random'], vj.inputs[0])
    shade = nd.new('ShaderNodeMix'); shade.data_type = 'RGBA'; shade.blend_type = 'MULTIPLY'; shade.inputs['Factor'].default_value = 1
    ln.new(tintn.outputs['Result'], shade.inputs['A']); cv = nd.new('ShaderNodeCombineXYZ')
    for i in range(3): ln.new(vj.outputs[0], cv.inputs[i])
    ln.new(cv.outputs[0], shade.inputs['B']); ln.new(shade.outputs['Result'], bs.inputs['Base Color'])
    rr = nd.new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = .3; rr.inputs['To Max'].default_value = .62
    bw = nd.new('ShaderNodeRGBToBW'); ln.new(rough, bw.inputs[0]); ln.new(bw.outputs[0], rr.inputs['Value']); ln.new(rr.outputs['Result'], bs.inputs['Roughness'])
    bw2 = nd.new('ShaderNodeRGBToBW'); ln.new(col, bw2.inputs[0])
    bump = nd.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .12 * (1 - .5 * CALM); bump.inputs['Distance'].default_value = .004; bump.invert = True
    ln.new(bw2.outputs[0], bump.inputs['Height']); ln.new(bump.outputs[0], bs.inputs['Normal'])
    return m

# the won tray (Marcos, 17 Dec: "real light on the square, render it, the light comes from the square itself, not a
# cheap gradient, it should also include the frame ... shall we do a red board"): RS_WIN=1 stains every wood of the tray
# red, frame and squares, and the red square becomes a lamp: its face glows and a light sits just above it, so the
# rails, the squares around it and the frame catch its light as they would. Its light is the room's: it is on in the
# room's render only, so the tilt layers add the window over it.
WIN = os.environ.get('RS_WIN') == '1'
WIN_SCAN = {'light': dict(frame=('teak_veneer', (.84, .17, .14)), a=('cherry_veneer', (.66, .13, .11)), b=('rosewood_veneer1', (.6, .1, .1), .24, 90)),
            'dark':  dict(frame=('teak_veneer', (.1, .01, .01), .4, 0, True), a=('cherry_veneer', (.3, .025, .025), .4, 0, True),
                          b=('rosewood_veneer1', (.15, .012, .014), .24, 90, True))}
WIN_GLOW = []   # (light, emission node, strength): put out for the window's renders
def lamp(m, th, x, y):
    """the red square as a light panel (Marcos, 17 Dec: "The shining light from the square still has a cheap 2d gradient
    ... render that properly in 3d"): its face glows evenly, and an area light the size of the square lies on it facing
    up, so its light spreads as a panel's does, over the pocket's walls, the rails and the frame, with no hot spot"""
    nt = m.node_tree; nd = nt.nodes; out = nd.get('Material Output'); bs = nd.get('Principled BSDF')
    em = nd.new('ShaderNodeEmission')
    # lit from within, as veneer over a lamp: the glow is the red wood's own colour, grain and all, warmed
    src = bs.inputs['Base Color'].links[0].from_socket if bs.inputs['Base Color'].links else None
    tint = nd.new('ShaderNodeMix'); tint.data_type = 'RGBA'; tint.blend_type = 'MULTIPLY'; tint.inputs['Factor'].default_value = 1
    tint.inputs['B'].default_value = (1, .62, .42, 1)
    if src: nt.links.new(src, tint.inputs['A'])
    else: tint.inputs['A'].default_value = (.55, .08, .05, 1)
    # and a light's core runs hot (Marcos, 17 Dec: "Still the glowing square doesn't feel like light"): a warm white under
    # the red, so the face burns pale at its brightest and only the light it throws stays red
    hot = nd.new('ShaderNodeMix'); hot.data_type = 'RGBA'; hot.blend_type = 'ADD'; hot.inputs['Factor'].default_value = 1
    nt.links.new(tint.outputs['Result'], hot.inputs['A']); hot.inputs['B'].default_value = (.35, .19, .11, 1)
    nt.links.new(hot.outputs['Result'], em.inputs['Color'])
    k = float(os.environ.get('RS_LAMPE', 3 if th == 'light' else 2.2)); em.inputs['Strength'].default_value = k
    ad = nd.new('ShaderNodeAddShader'); nt.links.new(bs.outputs[0], ad.inputs[0]); nt.links.new(em.outputs[0], ad.inputs[1])
    nt.links.new(ad.outputs[0], out.inputs['Surface'])
    d = bpy.data.lights.new('Red square light', 'AREA'); d.shape = 'SQUARE'; d.size = S * .9; d.color = (1, .68, .54)
    d.energy = float(os.environ.get('RS_LAMPW', 400 if th == 'light' else 160))
    o = bpy.data.objects.new('Red square light', d); scene.collection.objects.link(o)
    o.location = (x, y, .012); o.rotation_euler = (math.pi, 0, 0)   # an area light shines down its -Z: turned over, up
    WIN_GLOW.append((o, em, k)); return o

def build_board(th, pawn_cols, goal_col):
    """the tray in one piece: a thick board, its rim standing proud of a well of sixteen squares, and below them a
    ledge of the rim's own wood with pockets cut down to the squares: the pawns' (one to three; Marcos, 19 Dec: "we
    could have more than one starting pawn ... never more than three so the red square is always free") and the red
    square's. A tray's key is its pawns' columns then the red square's: 01, 021, 0231"""
    if isinstance(pawn_cols, int): pawn_cols = [pawn_cols]
    t = THEMES[th]; objs = []
    fw = scanwood(f'Frame {th}', *(WIN_SCAN if WIN else SCAN)[th]['frame'], rails=True, coat=.65) if SCANS else boardwood(f'Frame {th}', *t['frame'])
    W = FIELD + 2 * RAIL; D = DEPTH + 2 * RAIL
    tray = rounded(W, D, CR, -T, RIM, 'Tray'); objs.append(tray)
    cutters = [rounded(FIELD + .01, FH + .01, .03, -.02, RIM + 1, 'Well', cy0=DEPTH/2 - FH/2)]
    for c in (*pawn_cols, *([] if goal_col is None else [goal_col])):
        x, y = sq_center(FR, c)
        # each pocket opens into the well above it
        cutters.append(rounded(S + .01, S + .3, .03, -.02, RIM + 1, f'Pocket {c}', cx0=x, cy0=y + .145))
    for k, cu in enumerate(cutters):
        bo = tray.modifiers.new(f'Cut {k}', 'BOOLEAN'); bo.operation = 'DIFFERENCE'; bo.object = cu; bo.solver = 'EXACT'
        cu.hide_render = True; cu.hide_viewport = True
    bv = tray.modifiers.new('Soft edges', 'BEVEL'); bv.width = .035; bv.segments = 5; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(40)
    tray.data.materials.append(fw)
    for f in tray.data.polygons: f.use_smooth = True
    tray.modifiers.new('Normals', 'WEIGHTED_NORMAL')
    if SCANS and WIN:
        ma = scanwood(f'Light squares {th}', *WIN_SCAN[th]['a']); mb = scanwood(f'Dark squares {th}', *WIN_SCAN[th]['b']); mr = scanwood(f'Red square {th}', *SCAN[th]['red'])
        x, y = sq_center(FR, goal_col); objs.append(lamp(mr, th, x, y))
    elif SCANS:
        ma = scanwood(f'Light squares {th}', *SCAN[th]['a']); mb = scanwood(f'Dark squares {th}', *SCAN[th]['b']); mr = scanwood(f'Red square {th}', *SCAN[th]['red'])
    else:
        ma = boardwood(f'Light squares {th}', *t['a']); mb = boardwood(f'Dark squares {th}', *t['b'])
        mr = boardwood(f'Red square {th}', *t['red'], grain=.3)
    cells = [(r, c) for r in range(FR) for c in range(N)] + [(FR, c) for c in pawn_cols] + ([] if goal_col is None else [(FR, goal_col)])
    for r, c in cells:
        x, y = sq_center(r, c)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, -.0125))
        o = bpy.context.object; o.scale = (S - .008, S - .008, .025)
        b = o.modifiers.new('Edge', 'BEVEL'); b.width = .004; b.segments = 2
        red = r == FR and c == goal_col
        o.data.materials.append(mr if red else (ma if (r + c) % 2 == 0 else mb))
        # each square's grain runs its own way, as in a parquet
        if (r + c) % 2: o.rotation_euler.z = math.radians(90)
        objs.append(o)
    return objs, cutters


WHAT = ONLY or ['board', 'pieces', 'block']
meta = {}
mp = os.path.join(OUT, 'set.json')
if os.path.exists(mp): meta = json.load(open(mp))
meta['px'] = PX; meta['square'] = S * PX; meta['elevation'] = 52

if 'board' in WHAT:
    keys = os.environ.get('RS_KEYS', '30').split()        # pawn column then red column, one tray per pair the puzzles use
    for th in [t for t in THEMES if t in os.environ.get('RS_THEMES', 'light dark').split()]:
        for key in keys:
            # a key ending in x opens every pocket it names and lays no red square: the editor's tray (eva02), where the red
            # square is a piece to place
            goal = None if key[-1] == 'x' else int(key[-1])
            objs, cutters = build_board(th, [int(c) for c in key[:-1]], goal); card = glow_card(th) if SCANS else None
            H = 1290 + round((FR - 4) * S * sin(E) * PX); frame((0, -.25, -.1), 1120, H)
            scene.render.filepath = os.path.join(OUT, f'board-{th}-{key}.png')
            bpy.ops.render.render(write_still=True)
            meta['board'] = {'w': 1120, 'h': H, 'cols': N, 'rows': ROWS,
                             'corners': [px((-FIELD/2, DEPTH/2, 0)), px((FIELD/2, DEPTH/2, 0)), px((-FIELD/2, -DEPTH/2, 0)), px((FIELD/2, -DEPTH/2, 0))]}
            for o in objs + cutters + ([card] if card else []): bpy.data.objects.remove(o, do_unlink=True)

# the tray relit as the phone tilts (Marcos, 17 Dec: "I would like the lighting to change based on accelerometer"). Light
# adds up, so the tray is rendered once in the room's own light (fill, rim, walls) and once per place of the window,
# the lacquer's glow card turning with it: the app weighs these by the tilt and sums them, and a window between two
# places lights the wood as one there would. A tilt of the board is the room turning the other way about it.
TILT = {'c': (0, 0), 'l': (0, -24), 'r': (0, 24), 'f': (18, 0), 'b': (-18, 0)}
if 'layers' in WHAT:
    from mathutils import Euler
    win, fills = bpy.data.objects['Window, left'], [bpy.data.objects['Front fill'], bpy.data.objects['Back rim']]
    home = win.location.copy(); sky = bg.inputs[1].default_value
    os.makedirs(os.path.join(OUT, 'layers'), exist_ok=True)
    for th in [t for t in THEMES if t in os.environ.get('RS_THEMES', 'light dark').split()]:
        for key in os.environ.get('RS_KEYS', '30').split():
            objs, cutters = build_board(th, [int(c) for c in key[:-1]], int(key[-1])); card = glow_card(th); chome = card.location.copy()
            frame((0, -.25, -.1), 1120, 1290)
            def shot(name):
                if os.environ.get('RS_SHOTS') and name not in os.environ['RS_SHOTS'].split(): return
                scene.render.filepath = os.path.join(OUT, 'layers', f'{th}-{key}{"w" if WIN else ""}-{name}.png'); bpy.ops.render.render(write_still=True)
            win.hide_render = card.hide_render = True; bg.inputs[1].default_value = sky
            for f in fills: f.hide_render = False
            for o, em, k in WIN_GLOW: o.hide_render = False; em.inputs['Strength'].default_value = k
            shot('room')
            for o, em, k in WIN_GLOW: o.hide_render = True; em.inputs['Strength'].default_value = 0
            win.hide_render = card.hide_render = False; bg.inputs[1].default_value = 0
            for f in fills: f.hide_render = True
            for name, (rx, ry) in TILT.items():
                e = Euler((math.radians(rx), math.radians(ry), 0))
                win.location = home.copy(); win.location.rotate(e); aim(win, (0, 0, 0))
                card.location = chome.copy(); card.location.rotate(e); aim(card, (0, 0, 0)); card.rotation_euler.rotate_axis('X', math.radians(180))
                shot(name)
            win.location = home; aim(win, (0, 0, 0)); bg.inputs[1].default_value = sky
            for f in fills: f.hide_render = False
            for o in objs + cutters + [card]: bpy.data.objects.remove(o, do_unlink=True)
            WIN_GLOW.clear()
    sys.exit(0)

# the room as the pieces see it, for the live board: a panorama from just above the middle of the squares, the window
# and the two others in it, and the tray beneath, so a piece drawn live is lit as the render lights the tray
if 'env' in WHAT:
    objs, cutters = build_board('light', 1, 0)
    # the lights themselves are unseen by a camera; a glowing disc in each one's place, seen only straight on, so a
    # piece's coat catches the window
    # the sun has no disc here: the live scene's own sun is its light and its glint, and twice over it glares
    for o in [o for o in scene.objects if o.type == 'LIGHT' and o.data.type != 'SUN']:
        d = o.data; r = d.size / 2
        bpy.ops.mesh.primitive_circle_add(vertices=48, radius=r, fill_type='NGON', location=o.location, rotation=o.rotation_euler)
        g = bpy.context.object; m = bpy.data.materials.new(o.name + ' glow'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*d.color, 1); em.inputs['Strength'].default_value = d.energy / (math.pi * r * r)
        out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], out.inputs['Surface']); g.data.materials.append(m)
        g.visible_diffuse = g.visible_glossy = g.visible_transmission = g.visible_volume_scatter = g.visible_shadow = False
    cd2 = bpy.data.cameras.new('Pano'); cd2.type = 'PANO'
    try: cd2.panorama_type = 'EQUIRECTANGULAR'
    except Exception: cd2.cycles.panorama_type = 'EQUIRECTANGULAR'
    pc = bpy.data.objects.new('Pano', cd2); scene.collection.objects.link(pc); pc.location = (0, 0, .55); pc.rotation_euler = (math.radians(90), 0, 0)
    scene.camera = pc; scene.render.resolution_x, scene.render.resolution_y = 512, 256; scene.render.film_transparent = False
    scene.render.image_settings.file_format = 'HDR'; scene.render.image_settings.color_mode = 'RGB'
    scene.render.filepath = os.path.join(OUT, 'room.hdr'); bpy.ops.render.render(write_still=True); sys.exit(0)

# the set as models for a live 3D board (eva01): the tray per pocket pair, a stone, and each kind of piece, as glTF.
# Materials only carry names (Frame, Light, Dark, Red, Body, Accent); the app dresses them.
if 'export' in WHAT:
    def export(objs, path):
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                                  export_materials='EXPORT', export_yup=True, export_normals=True, export_texcoords=False)
    named = {n: bpy.data.materials.new(n) for n in ('Frame', 'Light', 'Dark', 'Red', 'Body', 'Accent')}
    for k, m in enumerate(named.values()): m.diffuse_color = ((k + 1) / 7, .5, .5, 1)   # distinct, so no tool merges them
    for key in os.environ.get('RS_KEYS', '30').split():
        objs, cutters = build_board('light', [int(c) for c in key[:-1]], int(key[-1]))
        for o in objs:
            m = o.data.materials[0].name; o.data.materials.clear()
            o.data.materials.append(named['Frame' if m.startswith('Frame') else 'Red' if m.startswith('Red') else 'Light' if m.startswith('Light') else 'Dark'])
        export(objs, os.path.join(OUT, f'tray-{key}.glb'))
        for o in objs + cutters: bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .11))
    o = bpy.context.object; o.name = 'Block'; o.scale = (S - .07, S - .07, .22)
    b = o.modifiers.new('Edge', 'BEVEL'); b.width = .035; b.segments = 5
    for f in o.data.polygons: f.use_smooth = True
    o.modifiers.new('Normals', 'WEIGHTED_NORMAL'); o.data.materials.append(named['Frame'])
    export([o], os.path.join(OUT, 'block.glb')); bpy.data.objects.remove(o, do_unlink=True)
    for kind in 'prbnq':
        r = make(kind, named['Body'], named['Accent']); kids = list(r.children)
        export(kids, os.path.join(OUT, f'piece-{kind}.glb'))
        for c in kids: bpy.data.objects.remove(c, do_unlink=True)
        bpy.data.objects.remove(r, do_unlink=True)
    print('exported'); sys.exit(0)

# the rim in front of the squares as its own layer (Marcos, 17 Dec: "Frame ought to be a separate 3d object away from the
# board so this doesn't happen": a stone on the square behind the ledge was drawn over the rim). A mask of the tray's
# wood nearer the camera than the well's front edge: the ledge, its pockets' walls and the front rail. The app lays
# that part of the tray picture over the pieces, so what stands behind the rim goes behind it.
if 'front' in WHAT:
    scene.view_settings.exposure = 0; scene.cycles.samples = 24; scene.cycles.use_denoising = False
    edge = DEPTH/2 - FIELD + .002
    def mask(name, white):
        m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); ln = nt.links
        out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 1
        if white:
            g = nt.nodes.new('ShaderNodeNewGeometry'); xyz = nt.nodes.new('ShaderNodeSeparateXYZ'); lt = nt.nodes.new('ShaderNodeMath')
            lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = edge
            ln.new(g.outputs['Position'], xyz.inputs[0]); ln.new(xyz.outputs['Y'], lt.inputs[0]); ln.new(lt.outputs[0], em.inputs['Color'])
        else: em.inputs['Color'].default_value = (0, 0, 0, 1)
        ln.new(em.outputs[0], out.inputs['Surface']); return m
    near, far = mask('Near rim', True), mask('Behind', False)
    bg.inputs[1].default_value = 0
    for key in os.environ.get('RS_KEYS', '30').split():
        objs, cutters = build_board('light', [int(c) for c in key[:-1]], int(key[-1]))
        for o in objs:
            o.data.materials.clear(); o.data.materials.append(near if o.name.startswith('Tray') else far)
        frame((0, -.25, -.1), 1120, 1290)
        scene.render.filepath = os.path.join(OUT, f'front-{key}.png'); bpy.ops.render.render(write_still=True)
        for o in objs + cutters: bpy.data.objects.remove(o, do_unlink=True)
    sys.exit(0)

# pieces and the block are rendered alone at the origin; a second pass keeps only the shadow they throw on the board
bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, 0))
catcher = bpy.context.object; catcher.name = 'Board shadow'; catcher.is_shadow_catcher = True
PW, PH = 420, 372
# a shadow gets its own, larger frame: the window throws it right and toward you, and a tall piece's ran off the
# sprite's frame and showed cropped (Marcos, 17 Dec: "Look at the queen shadow here it's cropped")
SW, SH = 660, 540
SHADOW_ONLY = os.environ.get('RS_SHADOW_ONLY') == '1'
def shadow_frame():
    # the sprite's frame grown 240 px right and 168 px down, its top-left kept: a ground step d along -y moves the
    # picture d·sin(E)·PX down
    frame((.2 + 120 / PX, -84 / (PX * sin(E)), .55), SW, SH)
def shoot(objs, name, shadow=True):
    catcher.hide_render = True
    for o in objs: o.visible_camera = True
    if not SHADOW_ONLY:
        frame((.2, 0, .55), PW, PH)
        scene.render.filepath = os.path.join(OUT, f'{name}.png'); bpy.ops.render.render(write_still=True)
    if shadow:
        shadow_frame()
        catcher.hide_render = False
        for o in objs: o.visible_camera = False
        scene.render.filepath = os.path.join(OUT, 'shadow', f'{name}.png'); bpy.ops.render.render(write_still=True)
        for o in objs: o.visible_camera = True

if 'pieces' in WHAT or 'block' in WHAT:
    shadow_frame(); meta['shadow'] = {'w': SW, 'h': SH, 'foot': px((0, 0, 0))}
    frame((.2, 0, .55), PW, PH)
    meta['sprite'] = {'w': PW, 'h': PH, 'foot': px((0, 0, 0))}

if 'pieces' in WHAT:
    FRAMES = [('front', 0), ('left', -29), ('right', 31)]
    jobs = [('p', BOX, BOX, 'p'), ('r', BOX, BOX, 'r'), ('b', BOX, BOX, 'b'), ('n', BOX, BOX, 'n'),
            ('q', CRIMSON, BOX, 'red-q'),
            # two players, a crowned queen each: scarlet for white, garnet for black; and black has pawns of its own
            ('q', SCARLET, BOX, 'red-q-light'), ('q', GARNET, EBONY, 'black-red-q'), ('p', EBONY, EBONY, 'black-p'),
            ('q', BOX, BOX, 'q'),   # white's own queen, which the puzzles have had in 3D only; eva02's picker needs her sprite
            ('r', EBONY, EBONY, 'black-r'), ('b', EBONY, EBONY, 'black-b'), ('n', EBONY, EBONY, 'black-n'),
            ('q', EBONY, BOX, 'black-q')]
    if os.environ.get('RS_PIECES'): jobs = [j for j in jobs if j[3] in os.environ['RS_PIECES'].split()]
    if os.environ.get('RS_ANGLES'): FRAMES = [(f'a{a}', int(a)) for a in os.environ['RS_ANGLES'].split()]
    for kind, m, accent, name in jobs:
        r = make(kind, m, accent); kids = list(r.children)
        for fr, angle in FRAMES:
            if (name.startswith('black-') or os.environ.get('RS_FRONT')) and fr != 'front': continue
            r.rotation_euler.z = math.radians(angle)
            shoot(kids, f'{name}-{fr}', shadow=fr == 'front')
        for c in kids: bpy.data.objects.remove(c, do_unlink=True)
        bpy.data.objects.remove(r, do_unlink=True)

if 'block' in WHAT:
    # a stone: a raised step of the tray's own wood, standing on its square
    for th in [t for t in THEMES if t in os.environ.get('RS_THEMES', 'light dark').split()]:
        fw = boardwood(f'Block {th}', *THEMES[th]['frame'])
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .11))
        o = bpy.context.object; o.scale = (S - .07, S - .07, .22)
        b = o.modifiers.new('Edge', 'BEVEL'); b.width = .035; b.segments = 5
        for f in o.data.polygons: f.use_smooth = True
        o.modifiers.new('Normals', 'WEIGHTED_NORMAL'); o.data.materials.append(fw)
        shoot([o], f'block-{th}')
        bpy.data.objects.remove(o, do_unlink=True)

json.dump(meta, open(mp, 'w'), indent=1)
print('done', json.dumps(meta))
