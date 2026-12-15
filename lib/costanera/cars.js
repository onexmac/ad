// Costanera: the cars, built the way a PS2 garage built them, lofted bodies with their arches, flares, glass and
// tails (carkit.js). The cast is the late-80s, early-90s Japanese street: a wedge-tailed hatchback coupe with a big
// wing (yours), a mid-engined wedge, a long-nosed coupe and a square-shouldered GT for the rivals; boxy sedans,
// hatchbacks, vans, pickups, trucks and buses for the traffic. All original shapes: no badges, no names.
//
// Every kind is three geometries: the body, whose paint is white in its vertex colours so each car tints it
// (instancing: one draw for every car of a kind), the details (glass, trim, tyres, plates) that keep their colours,
// and the lamps, unlit, so they glow.
import * as THREE from "three";
import { C, lin, smooth, sstep, loft, box, cbox, plate, rrect, blade, cyl, wheel, merge, halfWidthAt } from "./carkit.js";

// ——— the body, from a few numbers ———————————————————————————————————————————————————————————————————

/**
 * A spec for loft() from what a designer would say about a car: its length's ends, its wheels, its width, the
 * shoulder line, the roof line, where the glass is. Keys are [z, value]; z runs from the tail (−) to the nose (+).
 */
function bodySpec(o) {
  const { zF, zR, wf, wr: wrr, r } = o;
  const Ra = r + (o.archGap ?? 0.05);
  const flare = o.flare ?? 0.03;
  const arch = (z) => {
    let y = o.floor;
    for (const zw of [wf, wrr]) {
      const d = Math.abs(z - zw);
      if (d < Ra) y = Math.max(y, r + Math.sqrt(Ra * Ra - d * d) * (o.archTall ?? 1));
    }
    return y;
  };
  const bump = (z) => Math.max(sstep(Ra + 0.32, Ra * 0.55, Math.abs(z - wf)), sstep(Ra + 0.32, Ra * 0.55, Math.abs(z - wrr)));
  const endF = (z) => sstep(zF - (o.noseRound ?? 0.22), zF, z);
  const endR = (z) => sstep(zR + (o.tailRound ?? 0.14), zR, z);
  const W = o.W / 2;
  const beltF = smooth(o.belt);
  const topF = lin(o.top);
  const crown = o.crown ?? 0.04;
  return {
    zF,
    zR,
    crown,
    roofCrown: o.roofCrown ?? 0.05,
    inset: o.inset ?? 0.12,
    tumble: o.tumble ?? 0.07,
    glassLo: o.glassLo,
    glassHi: o.glassHi,
    floor: (z) => arch(z) + (o.floorEnd ?? 0.06) * Math.max(endF(z), endR(z)),
    sill: (z) => W - (o.sillIn ?? 0.07) - 0.1 * endF(z) - 0.05 * endR(z) + flare * 0.5 * bump(z),
    wide: (z) => W - (o.noseIn ?? 0.1) * endF(z) - (o.tailIn ?? 0.04) * endR(z) - (o.waist ?? 0) * (1 - bump(z)) + flare * bump(z),
    mid: (z) => (typeof o.mid === "function" ? o.mid(z) : o.mid),
    belt: beltF,
    beltW: (z) => W - (o.beltIn ?? 0.05) - (o.noseIn ?? 0.1) * 1.1 * endF(z) - (o.tailIn ?? 0.04) * endR(z) - (o.waist ?? 0) * 0.5 * (1 - bump(z)) + flare * 0.4 * bump(z),
    cabin: (z) => topF(z) - beltF(z) - crown,
    roofW: lin(o.roofW),
    zone: o.zone,
    stations: stations(zR, zF, [wf, wrr], Ra, o.seams || []),
  };
}
function stations(zR, zF, wheels, Ra, seams) {
  const out = new Set();
  for (const z of seams) for (const d of [-0.03, -0.012, 0.012, 0.03]) out.add(+(z + d).toFixed(3));
  const step = 0.1;
  for (let z = zR; z < zF; z += step) out.add(+z.toFixed(3));
  // finer at the ends (the rounding) and round the arches
  for (let k = 1; k <= 4; k++) {
    out.add(+(zR + k * 0.03).toFixed(3));
    out.add(+(zF - k * 0.04).toFixed(3));
  }
  for (const zw of wheels) for (let k = -8; k <= 8; k++) out.add(+(zw + (k / 8) * (Ra + 0.02)).toFixed(3));
  out.add(zR);
  out.add(zF);
  return [...out].filter((z) => z >= zR && z <= zF).sort((a, b) => a - b);
}
/** Zones by z ranges: the windscreen, the side glass, the rear glass, black pillars. j: 7 the side glass's band, 8–10 the roof's. */
function zones({ wind, side, rear, bpillar, pillar = null, sill = true, roofBlack = null, valance = null, seams = [], skirt = false }) {
  return (z, j) => {
    if (j === 0) return "under";
    if (sill && j === 1) return "trim";
    if (skirt && j === 2) return "black";
    if (j >= 2 && j <= 5 && seams.some((sz) => Math.abs(z - sz) < 0.012)) return "trim";
    if (valance && j <= 2 && (z < valance[0] || z > valance[1])) return "black";
    const inR = (r) => r && z >= r[0] && z <= r[1];
    if (j === 7) {
      if (inR(pillar)) return "paint";
      if (inR(bpillar)) return "black";
      if (inR(side) || inR(rear)) return "glass";
      if (inR(wind)) return "black";
      return "paint";
    }
    if (j >= 8) {
      if (inR(wind) || inR(rear)) return "glass";
      if (inR(roofBlack)) return "black";
    }
    return "paint";
  };
}

/** Builds a kind: the loft, then what its tail, nose and sides carry, the wheels. */
function make(o, extras) {
  const spec = bodySpec(o);
  const { parts, S, stations: st } = loft(spec);
  const tailS = S[0], noseS = S[S.length - 1];
  const P = { body: [parts.paint.geometry()], detail: [parts.detail.geometry()], lamps: [] };
  const ctx = {
    o,
    spec,
    tailS,
    noseS,
    zT: st[0] - 0.004,
    zN: st[st.length - 1] + 0.004,
    hwT: (y) => halfWidthAt(tailS, y),
    hwN: (y) => halfWidthAt(noseS, y),
    at: (z) => S[nearest(st, z)],
    body: (g) => P.body.push(g),
    det: (g) => P.detail.push(g),
    lamp: (g) => P.lamps.push(g),
    tails: [],
  };
  extras(ctx);
  return {
    L: o.zF - o.zR,
    W: o.W,
    H: o.H,
    z0: (o.zF + o.zR) / 2,
    parts: P,
    wheels: { r: o.r, w: o.tw, z: [o.wf, o.wr], x: o.track, style: o.rimStyle ?? "spoke", rim: o.rim },
    mass: o.mass,
    tails: ctx.tails,
  };
}
const nearest = (arr, z) => {
  let b = 0;
  for (let i = 1; i < arr.length; i++) if (Math.abs(arr[i] - z) < Math.abs(arr[b] - z)) b = i;
  return b;
};

// ——— shared parts ———————————————————————————————————————————————————————————————————————————————————

/** A tail lamp cluster across a black panel: segments [x0, x1, colour] for the right half (mirrored), at height y0–y1. */
function tailBar(ctx, y0, y1, segs, { panel = true, panelIn = 0.02, depth = 0.025 } = {}) {
  const z = ctx.zT;
  const hw = Math.min(ctx.hwT(y0), ctx.hwT(y1)) - panelIn;
  if (panel) ctx.det(plate(rrect(-hw, y0 - 0.02, hw, y1 + 0.02, 0.025), depth, z - depth, C.BLACK));
  for (const [a, b, col] of segs)
    for (const s of [1, -1]) {
      const x0 = s * hw * a, x1 = s * hw * b;
      const g = plate(rrect(Math.min(x0, x1) + 0.006, y0, Math.max(x0, x1) - 0.006, y1, 0.012, 1), 0.01, z - depth - 0.012, col);
      (col === C.TAIL || col === C.AMBER || col === C.REVERSE || col === C.TAIL_DIM ? ctx.lamp : ctx.det)(g);
      if (col === C.TAIL) ctx.tails.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: Math.abs(x1 - x0), h: y1 - y0, z: z - depth - 0.02 });
    }
}
/** The plate, in a black recess, at height y on the tail (or the nose, front = true). */
function numberPlate(ctx, y, { front = false, w = 0.5, h = 0.14, out = 0 } = {}) {
  const z = front ? ctx.zN + out : ctx.zT - out;
  const s = front ? 1 : -1;
  ctx.det(plate(rrect(-w / 2 - 0.025, y - h / 2 - 0.025, w / 2 + 0.025, y + h / 2 + 0.025, 0.02), 0.012, front ? z : z - 0.012, C.BLACK));
  ctx.det(plate(rrect(-w / 2, y - h / 2, w / 2, y + h / 2, 0.015, 1), 0.012, front ? z + 0.01 : z - 0.022, C.PLATE));
  // the plate's lettering: a band and a row of blocks, not words
  ctx.det(box(w * 0.7, h * 0.12, 0.004, 0, y + h * 0.3, z + s * 0.025, C.PLATE_INK));
  for (let k = 0; k < 6; k++) ctx.det(box(w * 0.09, h * 0.38, 0.004, -w * 0.32 + k * w * 0.128, y - h * 0.08, z + s * 0.025, C.PLATE_INK));
}
function mirrors(ctx, z, y, x, { col = C.BLACK } = {}) {
  for (const s of [1, -1]) {
    ctx.det(cbox(0.05, 0.05, 0.1, s * (x - 0.02), y - 0.02, z + 0.02, C.BLACK, 0.01));
    ctx.det(cbox(0.13, 0.09, 0.12, s * (x + 0.06), y + 0.02, z, col, 0.025));
  }
}
function exhaust(ctx, x, y, r = 0.05, { twin = false } = {}) {
  const z = ctx.zT;
  for (const dx of twin ? [-0.07, 0.07] : [0]) {
    const tip = cyl(r, 0.14, 12, C.CHROME, "z");
    tip.translate(x + dx, y, z + 0.03);
    ctx.det(tip);
    const hole = new THREE.CircleGeometry(r * 0.72, 12);
    hole.rotateY(Math.PI);
    hole.translate(x + dx, y, z - 0.041);
    ctx.det(merge([colorOf(hole, C.BLACK)]));
  }
}
function colorOf(g, col) {
  g = g.index ? g.toNonIndexed() : g;
  const c = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < c.length; i += 3) c.set(col, i);
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}
/** A thin strip along the flank at height y (a rubbing strake, a stripe), riding the body's own width. */
function sideStripe(ctx, y, h, z0, z1, col = C.BLACK, out = 0.006) {
  const st = ctx.spec.stations.filter((z) => z >= z0 && z <= z1);
  for (let i = 0; i < st.length - 1; i++) {
    const za = st[i], zb = st[i + 1];
    const xa = halfWidthAt(ctx.at(za), y), xb = halfWidthAt(ctx.at(zb), y);
    const len = Math.hypot(zb - za, xb - xa) + 0.004;
    for (const s of [1, -1]) {
      const g = new THREE.BoxGeometry(0.012, h, len);
      g.rotateY(s * Math.atan2(xb - xa, zb - za));
      g.translate(s * ((xa + xb) / 2 + out), y, (za + zb) / 2);
      ctx.det(colorOf(g, col));
    }
  }
}
/** A lamp lens leaning back by `tilt` (radians), set in a black bezel: x0–x1 (right half, mirrored), y0–y1, at z. */
function leanLamp(ctx, x0, x1, y0, y1, z, tilt, col, { bezel = 0.012, round = 0.02 } = {}) {
  const yc = (y0 + y1) / 2, h = y1 - y0;
  for (const s of [1, -1]) {
    const a = Math.min(s * x0, s * x1), b = Math.max(s * x0, s * x1);
    const bz = plate(rrect(a - bezel, -h / 2 - bezel, b + bezel, h / 2 + bezel, round + bezel), 0.02, -0.02, C.BLACK);
    bz.rotateX(-tilt);
    bz.translate(0, yc, z);
    ctx.det(bz);
    const ln = plate(rrect(a, -h / 2, b, h / 2, round, 2), 0.012, 0.002, col);
    ln.rotateX(-tilt);
    ln.translate(0, yc, z);
    ctx.lamp(ln);
  }
}

/** A wing: two posts from the deck and a blade with end plates. */
function wing(ctx, { z0, z1, y, posts = 0.7, span, deckY, col = C.PAINT, plates = true, t = 0.05 }) {
  const w = span;
  const bladePts = [
    [z1, y],
    [z1 + (z0 - z1) * 0.15, y + t * 1.1],
    [z0, y + t * 0.6],
    [z0, y + t * 0.1],
    [z1 + (z0 - z1) * 0.4, y - t * 0.15],
  ];
  const put = col === C.PAINT ? ctx.body : ctx.det;
  put(blade(bladePts, w, 0, col));
  for (const s of [1, -1]) {
    const zp = (z0 + z1) / 2;
    put(cbox(0.05, y - deckY + 0.04, 0.16, s * posts, (y + deckY) / 2, zp, col, 0.015));
    if (plates) put(blade([[z1 - 0.03, y - 0.06], [z0 + 0.04, y - 0.06], [z0 + 0.02, y + t + 0.06], [z1 + 0.02, y + t + 0.03]], 0.025, s * (w / 2 - 0.012), col));
  }
}

// ——— the cast ————————————————————————————————————————————————————————————————————————————————————

const KINDS = {
  // yours: the hatchback coupe, after Marcos's reference stills (14 Dec): a low flat wedge of a nose with slim fixed
  // lamps at its corners, the windscreen's foot almost over the front axle and raked hard to a short roof, a long
  // shallow hatch glass down to a cut tail with a second glass in it, a wing at roof height, flares over wide wheels,
  // a black strake round the flanks. No badges, no lettering.
  coupe: () =>
    make(
      {
        zF: 1.86,
        zR: -1.86,
        W: 1.74,
        H: 1.29,
        r: 0.305,
        tw: 0.24,
        wf: 1.16,
        wr: -1.12,
        track: 0.755,
        floor: 0.16,
        floorEnd: 0.0,
        archGap: 0.035,
        mid: 0.52,
        flare: 0.065,
        seams: [0.93, -0.62],
        waist: 0.012,
        noseIn: 0.1,
        tailIn: 0.03,
        noseRound: 0.24,
        tailRound: 0.1,
        belt: [[-1.86, 0.98], [-1.3, 0.95], [-0.4, 0.9], [0.6, 0.87], [1.0, 0.84], [1.5, 0.73], [1.86, 0.64]],
        top: [[1.86, 0], [0.98, 0.85], [0.3, 1.275], [-0.2, 1.29], [-0.6, 1.275], [-1.6, 1.08], [-1.86, 1.06]],
        roofW: [[0.98, 0.72], [0.3, 0.57], [-0.6, 0.58], [-1.6, 0.68]],
        crown: 0.045,
        roofCrown: 0.04,
        inset: 0.09,
        tumble: 0.09,
        mass: 1150,
        rim: C.RIM,
        rimStyle: "dish",
        zone: zones({ wind: [0.3, 0.98], side: [-1.12, 0.9], rear: [-1.6, -0.6], pillar: [-0.66, -0.58], seams: [0.93, -0.62] }),
      },
      (k) => {
        const hw = k.hwT(0.7);
        // the tail: lamps right across a black band, amber at the ends, red, a clear square, black between
        tailBar(k, 0.62, 0.79, [[0.97, 0.82, C.AMBER], [0.82, 0.47, C.TAIL], [0.47, 0.37, C.REVERSE]]);
        // the second glass, upright under the hatch's lip, over the lamps
        k.det(plate(rrect(-hw * 0.88, 0.83, hw * 0.88, 0.99, 0.03), 0.02, k.zT - 0.02, C.GLASS));
        // the bumper: proud of the tail, the plate in it, one big pipe low on the left, a black lip under
        k.body(cbox(hw * 2 + 0.04, 0.3, 0.13, 0, 0.45, k.zT + 0.015, C.PAINT, 0.07));
        numberPlate(k, 0.45, { w: 0.48, h: 0.15, out: 0.105 });
        exhaust(k, 0.5, 0.27, 0.065);
        k.det(cbox(hw * 1.9, 0.07, 0.11, 0, 0.29, k.zT + 0.04, C.BLACK, 0.02));
        // the wing at the roof's height, on posts from the hatch
        wing(k, { z0: -1.4, z1: -1.9, y: 1.19, posts: 0.64, span: 1.66, deckY: 1.08, t: 0.06 });
        // white mirrors on the doors at the glass's foot
        mirrors(k, 0.84, 0.94, 0.82, { col: C.PAINT });
        // the strake round the flanks, at the bumpers' rubbing strip
        sideStripe(k, 0.52, 0.035, -1.5, 1.6);
        // wipers at the windscreen's foot
        for (const x of [-0.12, 0.3]) {
          const wp = new THREE.BoxGeometry(0.5, 0.012, 0.02);
          wp.rotateZ(0.08);
          wp.translate(x, 0.885, 0.93);
          k.det(colorOf(wp, C.BLACK));
        }
        // the nose: slim lamps across its upper corners, leaning back with the bonnet's edge
        const zN = k.zN;
        leanLamp(k, 0.3, 0.72, 0.53, 0.625, zN - 0.012, 0.35, C.HEAD, { round: 0.015 });
        // the bumper: white, proud, a black rubbing strip along its top that runs on into the flanks' strake
        const bw = k.hwN(0.35);
        k.body(cbox(bw * 2 + 0.03, 0.36, 0.12, 0, 0.31, zN - 0.055, C.PAINT, 0.07));
        k.det(cbox(bw * 2 + 0.05, 0.04, 0.13, 0, 0.5, zN - 0.05, C.BLACK, 0.015));
        // amber lamps low in its corners, a wide black mouth under the plate
        for (const s of [1, -1]) k.lamp(plate(rrect(s > 0 ? bw - 0.24 : -bw + 0.04, 0.38, s > 0 ? bw - 0.04 : -bw + 0.24, 0.43, 0.012, 1), 0.012, zN + 0.004, C.AMBER));
        k.det(cbox(bw * 1.5, 0.09, 0.02, 0, 0.21, zN + 0.0, C.BLACK, 0.02));
        numberPlate(k, 0.3, { front: true, w: 0.44, h: 0.12, out: 0.006 });
        // a thin black slot between the lamps, under the bonnet's lip
        k.det(box(0.56, 0.025, 0.015, 0, 0.59, zN - 0.004, C.BLACK));
      },
    ),

  // a rival: the mid-engined wedge. Low, a cab forward, a long tail with the lamps right across and a wing as part of it
  sports: () =>
    make(
      {
        zF: 2.2,
        zR: -2.2,
        W: 1.84,
        H: 1.17,
        r: 0.31,
        tw: 0.25,
        wf: 1.32,
        wr: -1.36,
        track: 0.8,
        floor: 0.18,
        floorEnd: 0.12,
        mid: 0.48,
        flare: 0.04,
        waist: 0.03,
        noseIn: 0.14,
        tailIn: 0.04,
        noseRound: 0.34,
        tailRound: 0.12,
        belt: [[-2.2, 0.86], [-1.2, 0.86], [-0.2, 0.83], [0.8, 0.72], [1.6, 0.6], [2.2, 0.5]],
        top: [[2.2, 0], [0.95, 0.74], [0.1, 1.165], [-0.6, 1.16], [-1.5, 0.92], [-2.2, 0.9]],
        roofW: [[0.95, 0.72], [0.1, 0.56], [-0.6, 0.56], [-1.5, 0.74]],
        crown: 0.03,
        inset: 0.1,
        tumble: 0.1,
        mass: 1250,
        rim: C.RIM,
        zone: zones({ wind: [0.1, 0.95], side: [-0.75, 0.85], rear: [-1.25, -0.6], roofBlack: [-0.6, 0.1], bpillar: [-0.9, -0.75], seams: [0.85, -0.55], skirt: true }),
        seams: [0.85, -0.55],
      },
      (k) => {
        const hw = k.hwT(0.72);
        tailBar(k, 0.66, 0.8, [[0.97, 0.6, C.TAIL], [0.6, 0.5, C.AMBER], [0.5, 0.1, C.TAIL_DIM]]);
        k.body(cbox(hw * 2, 0.26, 0.08, 0, 0.42, k.zT + 0.02, C.PAINT, 0.05));
        numberPlate(k, 0.45, { w: 0.46, h: 0.14 });
        exhaust(k, 0.42, 0.24, 0.045, { twin: true });
        exhaust(k, -0.42, 0.24, 0.045, { twin: true });
        k.det(cbox(hw * 1.8, 0.1, 0.1, 0, 0.24, k.zT + 0.06, C.BLACK, 0.02));
        // the tail's own wing: a blade between the buttresses
        wing(k, { z0: -1.85, z1: -2.18, y: 0.94, posts: 0.82, span: 1.7, deckY: 0.88, plates: false, t: 0.04 });
        // engine-cover slats behind the glass
        for (let n = 0; n < 4; n++) k.det(box(0.9, 0.01, 0.06, 0, 0.885 + n * 0.012, -1.32 - n * 0.12, C.BLACK));
        // side intake behind the doors
        for (const s of [1, -1]) k.det(box(0.02, 0.2, 0.5, s * (k.at(-0.95)[4].x + 0.004), 0.58, -0.95, C.BLACK));
        mirrors(k, 0.72, 0.86, 0.86);
        for (const s of [1, -1]) {
          k.lamp(box(0.36, 0.06, 0.02, s * 0.55, 0.47, k.zN, C.HEAD));
          k.lamp(box(0.14, 0.05, 0.02, s * 0.75, 0.42, k.zN - 0.03, C.AMBER));
        }
        k.det(cbox(k.hwN(0.28) * 2, 0.1, 0.12, 0, 0.24, k.zN - 0.04, C.BLACK, 0.03));
      },
    ),

  // a rival: the long-nosed coupe. Low and wide, a short glasshouse well back, a lip of a spoiler on the trunk
  notch: () =>
    make(
      {
        zF: 2.2,
        zR: -2.2,
        W: 1.76,
        H: 1.29,
        r: 0.31,
        tw: 0.22,
        wf: 1.38,
        wr: -1.2,
        track: 0.76,
        floor: 0.21,
        floorEnd: 0.12,
        mid: 0.56,
        flare: 0.025,
        noseIn: 0.12,
        tailIn: 0.05,
        noseRound: 0.3,
        tailRound: 0.12,
        belt: [[-2.2, 0.9], [-1.4, 0.9], [-0.4, 0.88], [0.5, 0.84], [1.4, 0.74], [2.2, 0.64]],
        top: [[2.2, 0], [0.5, 0.86], [-0.25, 1.29], [-0.95, 1.28], [-1.6, 0.98], [-2.2, 0.95]],
        roofW: [[0.5, 0.66], [-0.25, 0.55], [-0.95, 0.56], [-1.6, 0.66]],
        crown: 0.04,
        inset: 0.12,
        tumble: 0.08,
        mass: 1250,
        rim: C.RIM,
        zone: zones({ wind: [-0.25, 0.5], side: [-1.25, 0.42], rear: [-1.6, -0.95], bpillar: [-0.78, -0.72], seams: [0.45, -0.8] }),
        seams: [0.45, -0.8],
      },
      (k) => {
        const hw = k.hwT(0.75);
        // a full-width bar of lamps under a black strip, the middle a dark red
        tailBar(k, 0.66, 0.82, [[0.98, 0.66, C.TAIL], [0.66, 0.56, C.REVERSE], [0.56, 0.02, C.TAIL_DIM]]);
        k.body(cbox(hw * 2 + 0.02, 0.3, 0.09, 0, 0.45, k.zT + 0.015, C.PAINT, 0.05));
        numberPlate(k, 0.47, { w: 0.48, h: 0.14 });
        exhaust(k, 0.52, 0.27, 0.05);
        k.det(cbox(hw * 1.7, 0.08, 0.08, 0, 0.26, k.zT + 0.05, C.BLACK, 0.02));
        // the trunk's lip
        k.body(blade([[-2.2, 0.95], [-2.06, 1.01], [-1.95, 0.96]], 1.56, 0, C.PAINT));
        mirrors(k, 0.38, 0.95, 0.82);
        for (const s of [1, -1]) {
          k.lamp(box(0.44, 0.07, 0.02, s * 0.5, 0.56, k.zN, C.HEAD));
          k.lamp(box(0.14, 0.05, 0.02, s * 0.73, 0.5, k.zN - 0.03, C.AMBER));
        }
        k.det(box(0.5, 0.05, 0.02, 0, 0.56, k.zN, C.BLACK));
        k.det(cbox(k.hwN(0.3) * 2, 0.1, 0.12, 0, 0.27, k.zN - 0.04, C.BLACK, 0.03));
        numberPlate(k, 0.38, { front: true, w: 0.44, h: 0.12 });
      },
    ),

  // a rival: the square-shouldered GT. Upright glass, a flat deck, round lamps, a tall wing on struts
  gt: () =>
    make(
      {
        zF: 2.3,
        zR: -2.3,
        W: 1.76,
        H: 1.34,
        r: 0.32,
        tw: 0.24,
        wf: 1.4,
        wr: -1.32,
        track: 0.78,
        floor: 0.21,
        floorEnd: 0.12,
        mid: 0.6,
        flare: 0.05,
        noseIn: 0.08,
        tailIn: 0.03,
        noseRound: 0.18,
        tailRound: 0.1,
        beltIn: 0.04,
        belt: [[-2.3, 0.96], [-1.4, 0.95], [-0.4, 0.92], [0.6, 0.9], [1.5, 0.84], [2.3, 0.74]],
        top: [[2.3, 0], [0.55, 0.93], [-0.15, 1.34], [-0.95, 1.33], [-1.55, 1.02], [-2.3, 0.99]],
        roofW: [[0.55, 0.66], [-0.15, 0.58], [-0.95, 0.58], [-1.55, 0.68]],
        crown: 0.03,
        inset: 0.1,
        tumble: 0.06,
        mass: 1350,
        rim: C.RIM_DARK,
        rimStyle: "dish",
        zone: zones({ wind: [-0.15, 0.55], side: [-1.2, 0.45], rear: [-1.55, -0.95], bpillar: [-0.62, -0.56], seams: [0.5, -0.65], skirt: true }),
        seams: [0.5, -0.65],
      },
      (k) => {
        const hw = k.hwT(0.8);
        k.det(plate(rrect(-hw + 0.02, 0.66, hw - 0.02, 0.9, 0.03), 0.02, k.zT - 0.02, C.BLACK));
        // four round lamps
        for (const s of [1, -1])
          for (const xx of [hw * 0.8, hw * 0.52]) {
            const lamp = new THREE.CircleGeometry(0.085, 14);
            lamp.rotateY(Math.PI);
            lamp.translate(s * xx, 0.78, k.zT - 0.03);
            k.lamp(colorOf(lamp, C.TAIL));
            k.tails.push({ x: s * xx, y: 0.78, w: 0.17, h: 0.17, z: k.zT - 0.035 });
            const ring = new THREE.RingGeometry(0.085, 0.105, 14);
            ring.rotateY(Math.PI);
            ring.translate(s * xx, 0.78, k.zT - 0.028);
            k.det(colorOf(ring, C.CHROME));
          }
        k.body(cbox(hw * 2 + 0.02, 0.3, 0.09, 0, 0.47, k.zT + 0.015, C.PAINT, 0.05));
        numberPlate(k, 0.5, { w: 0.48, h: 0.14 });
        exhaust(k, 0.52, 0.27, 0.06);
        k.det(cbox(hw * 1.7, 0.08, 0.08, 0, 0.27, k.zT + 0.05, C.BLACK, 0.02));
        wing(k, { z0: -1.9, z1: -2.26, y: 1.16, posts: 0.6, span: 1.62, deckY: 0.99, col: C.PAINT });
        mirrors(k, 0.42, 1.0, 0.83);
        for (const s of [1, -1]) {
          k.lamp(box(0.5, 0.1, 0.02, s * 0.5, 0.66, k.zN, C.HEAD));
          k.lamp(box(0.12, 0.06, 0.02, s * 0.8, 0.52, k.zN - 0.02, C.AMBER));
        }
        k.det(box(0.6, 0.1, 0.02, 0, 0.62, k.zN, C.BLACK));
        k.det(cbox(k.hwN(0.3) * 2, 0.12, 0.12, 0, 0.28, k.zN - 0.04, C.BLACK, 0.03));
        numberPlate(k, 0.42, { front: true, w: 0.44, h: 0.12 });
      },
    ),

  sedan: () =>
    make(
      {
        zF: 2.3,
        zR: -2.3,
        W: 1.72,
        H: 1.42,
        r: 0.31,
        tw: 0.2,
        wf: 1.42,
        wr: -1.36,
        track: 0.74,
        floor: 0.24,
        mid: 0.62,
        flare: 0.01,
        noseIn: 0.06,
        tailIn: 0.04,
        noseRound: 0.16,
        tailRound: 0.12,
        belt: [[-2.3, 0.94], [-1.3, 0.94], [0, 0.92], [1.2, 0.86], [2.3, 0.78]],
        top: [[2.3, 0], [0.9, 0.9], [0.2, 1.4], [-0.95, 1.4], [-1.5, 0.98], [-2.3, 0.96]],
        roofW: [[0.9, 0.68], [0.2, 0.6], [-0.95, 0.6], [-1.5, 0.66]],
        crown: 0.04,
        inset: 0.12,
        tumble: 0.07,
        mass: 1350,
        rim: C.RIM,
        rimStyle: "dish",
        zone: zones({ wind: [0.2, 0.9], side: [-1.15, 0.82], rear: [-1.5, -0.95], bpillar: [-0.2, -0.12] }),
      },
      (k) => {
        const hw = k.hwT(0.8);
        tailBar(k, 0.72, 0.86, [[0.98, 0.72, C.TAIL], [0.72, 0.6, C.AMBER], [0.6, 0.5, C.REVERSE]], { panel: false });
        k.det(box(hw * 0.9, 0.05, 0.02, 0, 0.79, k.zT - 0.008, C.CHROME));
        k.det(cbox(hw * 2 + 0.03, 0.16, 0.1, 0, 0.44, k.zT + 0.01, C.TRIM, 0.04));
        numberPlate(k, 0.6, { w: 0.48, h: 0.14 });
        exhaust(k, 0.5, 0.27, 0.035);
        mirrors(k, 0.75, 1.0, 0.82);
        for (const s of [1, -1]) {
          k.lamp(box(0.42, 0.12, 0.02, s * 0.52, 0.7, k.zN, C.HEAD));
          k.lamp(box(0.12, 0.08, 0.02, s * 0.78, 0.7, k.zN - 0.02, C.AMBER));
        }
        k.det(box(0.56, 0.12, 0.02, 0, 0.7, k.zN, C.TRIM));
        k.det(cbox(k.hwN(0.42) * 2 + 0.03, 0.16, 0.1, 0, 0.44, k.zN - 0.03, C.TRIM, 0.04));
        numberPlate(k, 0.5, { front: true, w: 0.44, h: 0.12 });
      },
    ),

  hatch: () =>
    make(
      {
        zF: 1.92,
        zR: -1.92,
        W: 1.66,
        H: 1.44,
        r: 0.29,
        tw: 0.19,
        wf: 1.2,
        wr: -1.18,
        track: 0.71,
        floor: 0.24,
        mid: 0.62,
        flare: 0.01,
        noseIn: 0.06,
        tailIn: 0.03,
        noseRound: 0.16,
        tailRound: 0.1,
        belt: [[-1.92, 0.96], [-1.0, 0.94], [0.2, 0.9], [1.1, 0.84], [1.92, 0.76]],
        top: [[1.92, 0], [0.95, 0.88], [0.3, 1.43], [-1.5, 1.42], [-1.85, 1.08], [-1.92, 1.0]],
        roofW: [[0.95, 0.66], [0.3, 0.58], [-1.5, 0.58], [-1.85, 0.62]],
        crown: 0.03,
        inset: 0.12,
        tumble: 0.06,
        mass: 1050,
        rim: C.RIM_DARK,
        rimStyle: "dish",
        zone: zones({ wind: [0.3, 0.95], side: [-1.45, 0.85], rear: [-1.88, -1.5], bpillar: [-0.4, -0.32] }),
      },
      (k) => {
        const hw = k.hwT(0.85);
        // tall lamps at the corners of the hatch
        for (const s of [1, -1]) {
          k.lamp(plate(rrect(s > 0 ? hw - 0.2 : -hw + 0.02, 0.7, s > 0 ? hw - 0.02 : -hw + 0.2, 0.96, 0.02, 1), 0.01, k.zT - 0.012, C.TAIL));
          k.lamp(plate(rrect(s > 0 ? hw - 0.2 : -hw + 0.02, 0.64, s > 0 ? hw - 0.02 : -hw + 0.2, 0.7, 0.01, 1), 0.01, k.zT - 0.012, C.AMBER));
          k.tails.push({ x: s * (hw - 0.11), y: 0.83, w: 0.18, h: 0.26, z: k.zT - 0.02 });
        }
        k.det(cbox(hw * 2 + 0.03, 0.16, 0.1, 0, 0.44, k.zT + 0.01, C.TRIM, 0.04));
        numberPlate(k, 0.62, { w: 0.46, h: 0.13 });
        exhaust(k, 0.45, 0.28, 0.032);
        mirrors(k, 0.82, 1.0, 0.78);
        for (const s of [1, -1]) k.lamp(box(0.36, 0.13, 0.02, s * 0.5, 0.7, k.zN, C.HEAD));
        k.det(box(0.5, 0.11, 0.02, 0, 0.7, k.zN, C.TRIM));
        k.det(cbox(k.hwN(0.42) * 2 + 0.03, 0.16, 0.1, 0, 0.44, k.zN - 0.03, C.TRIM, 0.04));
      },
    ),

  van: () =>
    make(
      {
        zF: 2.4,
        zR: -2.4,
        W: 1.86,
        H: 1.95,
        r: 0.33,
        tw: 0.21,
        wf: 1.62,
        wr: -1.5,
        track: 0.8,
        floor: 0.28,
        mid: 0.7,
        flare: 0.01,
        noseIn: 0.08,
        tailIn: 0.02,
        noseRound: 0.25,
        tailRound: 0.08,
        belt: [[-2.4, 1.06], [0, 1.06], [1.5, 1.0], [2.4, 0.86]],
        top: [[2.4, 0], [1.75, 1.02], [0.95, 1.92], [-2.3, 1.92], [-2.4, 1.86]],
        roofW: [[1.75, 0.76], [0.95, 0.72], [-2.3, 0.74]],
        crown: 0.02,
        inset: 0.06,
        tumble: 0.03,
        mass: 1900,
        rim: C.RIM,
        rimStyle: "dish",
        zone: zones({ wind: [0.95, 1.75], side: [-2.2, 1.2], rear: [-2.42, -2.25], bpillar: [0.5, 0.6] }),
      },
      (k) => {
        const hw = k.hwT(1.0);
        k.det(plate(rrect(-hw * 0.82, 1.12, hw * 0.82, 1.7, 0.04), 0.01, k.zT - 0.01, C.GLASS));
        for (const s of [1, -1]) {
          k.lamp(plate(rrect(s > 0 ? hw - 0.16 : -hw + 0.02, 0.62, s > 0 ? hw - 0.02 : -hw + 0.16, 1.02, 0.02, 1), 0.01, k.zT - 0.012, C.TAIL));
          k.tails.push({ x: s * (hw - 0.09), y: 0.82, w: 0.14, h: 0.4, z: k.zT - 0.02 });
        }
        k.det(cbox(hw * 2 + 0.03, 0.18, 0.1, 0, 0.45, k.zT + 0.01, C.TRIM, 0.04));
        numberPlate(k, 0.74, { w: 0.48, h: 0.14 });
        mirrors(k, 1.55, 1.12, 0.9);
        for (const s of [1, -1]) k.lamp(box(0.36, 0.16, 0.02, s * 0.6, 0.82, k.zN, C.HEAD));
        k.det(box(0.6, 0.16, 0.02, 0, 0.82, k.zN, C.TRIM));
        k.det(cbox(k.hwN(0.45) * 2 + 0.03, 0.18, 0.1, 0, 0.47, k.zN - 0.03, C.TRIM, 0.04));
      },
    ),

  pickup: () =>
    make(
      {
        zF: 2.55,
        zR: -2.55,
        W: 1.86,
        H: 1.78,
        r: 0.37,
        tw: 0.25,
        wf: 1.7,
        wr: -1.55,
        track: 0.78,
        floor: 0.42,
        mid: 0.8,
        flare: 0.03,
        noseIn: 0.05,
        tailIn: 0.01,
        noseRound: 0.14,
        tailRound: 0.05,
        belt: [[-2.55, 1.12], [0, 1.12], [1.6, 1.1], [2.55, 1.02]],
        top: [[2.55, 0], [1.42, 1.12], [0.88, 1.76], [-0.18, 1.77], [-0.26, 1.12], [-2.55, 1.0]],
        roofW: [[1.42, 0.76], [0.88, 0.7], [-0.18, 0.72], [-0.26, 0.76]],
        crown: 0.02,
        inset: 0.05,
        tumble: 0.03,
        mass: 2100,
        rim: C.RIM,
        rimStyle: "dish",
        zone: zones({ wind: [0.88, 1.42], side: [-0.1, 0.85], rear: [-0.27, -0.18], bpillar: [0.3, 0.38] }),
      },
      (k) => {
        // the bed: a black floor, the box's sides are the body
        const hw = k.hwT(1.05);
        k.det(box(hw * 2 - 0.12, 0.02, 2.2, 0, 1.13, -1.4, C.BLACK));
        k.body(cbox(0.08, 0.3, 2.25, hw - 0.04, 1.27, -1.42, C.PAINT, 0.02));
        k.body(cbox(0.08, 0.3, 2.25, -hw + 0.04, 1.27, -1.42, C.PAINT, 0.02));
        k.body(cbox(hw * 2, 0.32, 0.08, 0, 1.27, k.zT + 0.04, C.PAINT, 0.02));
        for (const s of [1, -1]) {
          k.lamp(plate(rrect(s > 0 ? hw - 0.14 : -hw + 0.02, 0.85, s > 0 ? hw - 0.02 : -hw + 0.14, 1.25, 0.02, 1), 0.01, k.zT - 0.012, C.TAIL));
          k.tails.push({ x: s * (hw - 0.08), y: 1.05, w: 0.12, h: 0.4, z: k.zT - 0.02 });
        }
        k.det(cbox(hw * 2 + 0.06, 0.18, 0.12, 0, 0.55, k.zT + 0.01, C.CHROME, 0.04));
        numberPlate(k, 0.8, { w: 0.48, h: 0.14 });
        mirrors(k, 1.3, 1.25, 0.92);
        for (const s of [1, -1]) k.lamp(box(0.34, 0.18, 0.02, s * 0.62, 0.92, k.zN, C.HEAD));
        k.det(box(0.8, 0.26, 0.02, 0, 0.9, k.zN, C.CHROME));
        k.det(cbox(k.hwN(0.5) * 2 + 0.06, 0.2, 0.12, 0, 0.6, k.zN - 0.03, C.CHROME, 0.04));
      },
    ),

  truck: () => {
    const W = 2.4, L = 7.4;
    const body = [
      cbox(W, 1.25, 1.95, 0, 1.05, 2.72, C.PAINT, 0.08),
      cbox(W, 0.95, 1.4, 0, 2.15, 2.46, C.PAINT, 0.1),
      cbox(W * 1.01, 0.2, 0.5, 0, 0.98, 2.1, C.PAINT, 0.04),
    ];
    const detail = [
      box(W * 0.9, 0.78, 0.04, 0, 2.18, 3.17, C.GLASS),
      box(W * 1.012, 0.5, 0.8, 0, 2.22, 2.6, C.GLASS),
      cbox(W * 0.9, 0.3, 7.2, 0, 0.62, -0.1, C.TRIM, 0.04),
      cbox(W, 0.3, 0.22, 0, 0.55, 3.62, C.TRIM, 0.05),
      box(W * 0.6, 0.5, 0.03, 0, 1.25, 3.7, C.TRIM),
      cbox(W + 0.05, 2.55, 5.25, 0, 2.18, -1.05, C.CARGO, 0.05),
      box(W + 0.07, 0.08, 5.2, 0, 1.0, -1.05, C.TRIM),
      box(W + 0.07, 0.08, 5.2, 0, 3.38, -1.05, C.TRIM),
      box(W * 0.98, 2.4, 0.03, 0, 2.18, -3.69, [0.8, 0.8, 0.78]),
      box(0.04, 2.3, 0.02, 0, 2.18, -3.71, C.TRIM),
      box(0.52, 0.13, 0.03, 0, 0.62, -3.74, C.PLATE),
      box(W * 0.9, 0.16, 0.08, 0, 0.42, -3.6, C.TRIM),
    ];
    const lamps = [
      box(0.22, 0.32, 0.03, 1.0, 0.86, -3.72, C.TAIL),
      box(0.22, 0.32, 0.03, -1.0, 0.86, -3.72, C.TAIL),
      box(0.4, 0.2, 0.05, 0.85, 0.95, 3.71, C.HEAD),
      box(0.4, 0.2, 0.05, -0.85, 0.95, 3.71, C.HEAD),
      box(0.14, 0.1, 0.05, 1.12, 3.42, -3.72, C.AMBER),
      box(0.14, 0.1, 0.05, -1.12, 3.42, -3.72, C.AMBER),
    ];
    return {
      L,
      W,
      H: 3.45,
      z0: 0,
      parts: { body, detail, lamps },
      wheels: { r: 0.5, w: 0.34, z: [2.6, -2.1, -2.9], x: W / 2 - 0.2, style: "dish", rim: C.RIM },
      mass: 7500,
      tails: [{ x: 1.0, y: 0.86, w: 0.22, h: 0.32, z: -3.74 }, { x: -1.0, y: 0.86, w: 0.22, h: 0.32, z: -3.74 }],
    };
  },
  bus: () => {
    const W = 2.5, L = 11;
    const body = [cbox(W, 2.75, L, 0, 1.95, 0, C.PAINT, 0.14)];
    const detail = [
      box(W + 0.03, 0.95, L - 1.6, 0, 2.3, -0.4, C.GLASS),
      box(W * 0.94, 1.25, 0.04, 0, 2.35, L / 2 + 0.01, C.GLASS),
      box(W * 0.8, 0.9, 0.03, 0, 2.5, -L / 2 - 0.01, C.GLASS),
      box(W + 0.02, 0.32, L + 0.04, 0, 0.62, 0, C.TRIM),
      box(W + 0.035, 0.1, L - 0.6, 0, 1.62, 0, [0.15, 0.45, 0.7]),
      box(0.52, 0.13, 0.03, 0, 0.75, -L / 2 - 0.03, C.PLATE),
    ];
    const lamps = [
      box(0.24, 0.5, 0.05, 1.05, 1.05, -L / 2 - 0.02, C.TAIL),
      box(0.24, 0.5, 0.05, -1.05, 1.05, -L / 2 - 0.02, C.TAIL),
      box(0.42, 0.18, 0.05, 0.9, 0.95, L / 2 + 0.02, C.HEAD),
      box(0.42, 0.18, 0.05, -0.9, 0.95, L / 2 + 0.02, C.HEAD),
      box(W * 0.8, 0.22, 0.05, 0, 3.12, L / 2 + 0.02, C.AMBER),
    ];
    return {
      L,
      W,
      H: 3.3,
      z0: 0,
      parts: { body, detail, lamps },
      wheels: { r: 0.52, w: 0.32, z: [3.9, -3.3], x: W / 2 - 0.22, style: "dish", rim: C.RIM },
      mass: 12000,
      tails: [{ x: 1.05, y: 1.05, w: 0.24, h: 0.5, z: -L / 2 - 0.05 }, { x: -1.05, y: 1.05, w: 0.24, h: 0.5, z: -L / 2 - 0.05 }],
    };
  },
};
export const KIND_NAMES = Object.keys(KINDS);

export function wheelGeometries(r, w, opts) {
  const { tyre, rim } = wheel(r, w, opts);
  return { tire: tyre, rim };
}

const cache = new Map();
/** The kind's geometries. `wheels: false` leaves the wheels out of them (the player's car turns its own). */
export function carModel(kind, { wheels = true } = {}) {
  const key = kind + wheels;
  if (cache.has(key)) return cache.get(key);
  const k = KINDS[kind]();
  const body = [...k.parts.body];
  const detail = [...k.parts.detail];
  const lamps = [...k.parts.lamps];
  if (wheels) {
    const { r, w, z, x } = k.wheels;
    const { tyre, rim } = wheel(r, w, { style: k.wheels.style, rim: k.wheels.rim });
    for (const zz of z)
      for (const xx of [x, -x]) {
        detail.push(tyre.clone().translate(xx, r, zz));
        detail.push(rim.clone().translate(xx, r, zz));
      }
  }
  const out = { ...k, body: merge(body), detail: merge(detail), lamps: merge(lamps) };
  for (const g of [out.body, out.detail, out.lamps]) g.computeBoundingSphere();
  cache.set(key, out);
  return out;
}

export function bodyMaterial(color = 0xffffff) {
  return new THREE.MeshPhongMaterial({ vertexColors: true, color, shininess: 90, specular: 0x8a8a8a });
}
export function detailMaterial() {
  return new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x2c3440 });
}
export function lampMaterial() {
  // lamps burn through the haze, so a car far up the road still shows where it is and which way it faces
  return new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
}

function shadowTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 32;
  const g = cv.getContext("2d");
  const gr = g.createRadialGradient(16, 16, 2, 16, 16, 16);
  gr.addColorStop(0, "rgba(0,0,0,.6)");
  gr.addColorStop(0.6, "rgba(0,0,0,.45)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(cv);
}

/**
 * Draws a crowd of cars: per kind an instanced body, detail and lamp mesh, and one instanced blob shadow for all.
 * Each frame: begin(), put(kind, matrix, paint) for every car, end().
 */
export class Fleet {
  constructor(scene, max = 120) {
    this.scene = scene;
    this.kinds = {};
    this.bodyMat = bodyMaterial();
    this.detailMat = detailMaterial();
    this.lampMat = lampMaterial();
    this.shadowTex = shadowTexture();
    this.shadowMat = new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    this.shadow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.shadowMat, max);
    this.shadow.frustumCulled = false;
    scene.add(this.shadow);
    for (const name of KIND_NAMES) {
      const m = carModel(name);
      const body = new THREE.InstancedMesh(m.body, this.bodyMat, max);
      const detail = new THREE.InstancedMesh(m.detail, this.detailMat, max);
      const lamps = new THREE.InstancedMesh(m.lamps, this.lampMat, max);
      body.frustumCulled = detail.frustumCulled = lamps.frustumCulled = false;
      body.setColorAt(0, new THREE.Color(1, 1, 1));
      body.count = detail.count = lamps.count = 0;
      scene.add(body, detail, lamps);
      this.kinds[name] = { m, body, detail, lamps, n: 0 };
    }
    this.ns = 0;
  }
  begin() {
    for (const k of Object.values(this.kinds)) k.n = 0;
    this.ns = 0;
  }
  put(kind, matrix, paint, shadowMatrix) {
    const k = this.kinds[kind];
    if (k.n >= k.body.instanceMatrix.count) return;
    k.body.setMatrixAt(k.n, matrix);
    k.detail.setMatrixAt(k.n, matrix);
    k.lamps.setMatrixAt(k.n, matrix);
    k.body.setColorAt(k.n, paint);
    k.n++;
    if (shadowMatrix && this.ns < this.shadow.instanceMatrix.count) this.shadow.setMatrixAt(this.ns++, shadowMatrix);
  }
  end() {
    for (const k of Object.values(this.kinds)) {
      k.body.count = k.detail.count = k.lamps.count = k.n;
      k.body.instanceMatrix.needsUpdate = k.detail.instanceMatrix.needsUpdate = k.lamps.instanceMatrix.needsUpdate = true;
      if (k.body.instanceColor) k.body.instanceColor.needsUpdate = true;
    }
    this.shadow.count = this.ns;
    this.shadow.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    for (const k of Object.values(this.kinds)) {
      k.body.dispose();
      k.detail.dispose();
      k.lamps.dispose();
    }
    this.bodyMat.dispose();
    this.detailMat.dispose();
    this.lampMat.dispose();
    this.shadowMat.dispose();
    this.shadowTex.dispose();
    this.shadow.geometry.dispose();
  }
}
