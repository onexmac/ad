// What is drawn on the EX30's skin: where the glass is, where paint gives way to gloss black or to cladding, the lamps,
// and the lines between panels.
//
// The flanks and the glasshouse are traced on a square side view, in the car's frame: x back from the front axle,
// y to the right, z up, millimetres. The nose and the tail are traced directly on two three-quarter photographs, in
// their pixels (photo.js): a region there is "what the photograph's camera sees inside this outline". `a` is |y|:
// the car is the same on both sides unless a part says otherwise.
import { curve, sdPolygon, roundPoly } from './curves.js';
import { DIM, cowlX, sillTop, shoulderZ, bonnetEdge, BROW_Z, LEDGE_Z, FLARE_EDGE, SILL } from './body.js';
import { FRONT, REAR } from './photo.js';

export const PART = { paint: 0, gloss: 1, glass: 2, clad: 3, hole: 4, lens: 5, under: 6, lensRed: 7 };
export const PART_NAME = ['paint', 'gloss', 'glass', 'clad', 'hole', 'lens', 'under', 'lensRed'];

const X0 = -1000, X1 = 3700;
const ARCH = [0, DIM.WB];
const archR = (x, z) => Math.min(Math.hypot(x - ARCH[0], z - DIM.ARCH_Z), Math.hypot(x - ARCH[1], z - DIM.ARCH_Z));
const half = (y) => (y < 0 ? -y : y);
const Q = [0, 0, 0];
/** A region traced on a photograph: inside its outline as that camera sees the car's right side, in millimetres. */
const seen = (cam, poly) => (x, y, z) => { cam.px(x, half(y), z, Q); return sdPolygon(Q[0], Q[1], poly) * Q[2]; };

/* ---- gloss black: the roof, the pillars and everything above the waist ---- */
// the line it starts above, seen from the side: the waist under the door glass, up the rear door's kick, level along
// the top of the body-colour pillar to the tail
const glossFrom = curve([[380, 1040], [505, 1046], [640, 1045], [700, 1052], [1000, 1067], [1500, 1080], [1700, 1088], [2050, 1088], [2100, 1105], [2235, 1130], [2380, 1172], [2440, 1250], [2475, 1340], [3600, 1340]], X0, X1, 2);
export const beltZ = (x) => glossFrom.at(x);

/* ---- glass ---- */
// The door glass sits a trim's height above the waist line all along, so the black strip under it keeps one width.
const TRIM = 12;
const along = (x0, x1, n) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n; return [x, glossFrom.at(x) + TRIM]; });
const DOOR_GLASS_F = roundPoly([...along(660, 1632, 10), [1648, 1428], [1250, 1430], [1215, 1418], [1075, 1326], [935, 1240], [790, 1150]], [14, 0, 0, 0, 0, 0, 0, 0, 0, 0, 14, 14, 14, 0, 0, 0, 0]);
const DOOR_GLASS_R = roundPoly([...along(1722, 2380, 8), [2410, 1196], [2545, 1242], [2500, 1316], [2462, 1370], [2260, 1400], [2000, 1428], [1716, 1430]], [14, 0, 0, 0, 0, 0, 0, 0, 0, 0, 18, 0, 30, 0, 0, 14]);
// the windscreen from above: [x, a], the centre line taken past zero so that no seam runs down the middle
const SCREEN = roundPoly([[438, -200], [438, 0], [450, 300], [492, 560], [528, 725], [566, 752], [1192, 588], [1164, 300], [1152, 0], [1152, -200]], [0, 0, 0, 0, 0, 30, 30, 0, 0, 0]);
// the rear window from behind: [a, z]. Its outer edges run under the upper lamps, which are cut after it.
const BACKLIGHT = [[-200, 1176], [660, 1176], [620, 1392], [-200, 1400]];

/* ---- the nose, in the front photograph's pixels ---- */
// The headlamp: its top edge runs along the bonnet from a point on the wing, the blade points in at the badge, and
// below the blade it steps down to the black strip.
export const HEAD = [[1063, 467], [1102, 470.5], [1165, 480], [1227, 486], [1248, 490.5], [1271, 510], [1321, 515], [1384, 524], [1446, 533.5], [1476, 539], [1478, 553], [1473, 560], [1446, 567.5], [1384, 573], [1321, 577], [1302, 579], [1283, 597], [1211, 598], [1167.5, 590], [1165, 564], [1143, 533], [1102.5, 502]];
// The gloss black round the shield: a strip hung from each lamp, turning in under the shield as a band right across.
const U_BAND = [[1167.5, 588], [1211, 596], [1211, 676], [1215, 684], [1230, 688], [1300, 691], [1380, 693], [1450, 694], [1520, 690], [1600, 680], [1700, 664], [1800, 640], [1960, 600], [1960, 626], [1800, 666], [1700, 690], [1600, 706], [1520, 716], [1434, 717], [1300, 710], [1182, 704.5], [1172, 699], [1167.5, 690]];
// Black below: between the body-colour wings under the band, and everything under the wings.
const NOSE_BLACK = [[1434, 716], [1434, 706], [1520, 703], [1600, 693], [1700, 677], [1800, 653], [1960, 613], [1960, 1000], [1000, 1000], [1000, 800], [1112, 788.5], [1250, 787.5], [1391, 785.5]];
// the cover over the towing eye, in the right wing
export const TOW_COVER = [[1376, 718], [1418, 720], [1421, 733], [1409, 743], [1379, 742], [1374, 731]];

/* ---- the tail, in the rear photograph's pixels ---- */
// The lower lamp wraps the corner; its inner edge is the rounded end of the body-colour panel.
export const LAMP_LOW = [[597, 384], [640, 376], [700, 373.5], [748, 373.5], [768, 380], [776, 395], [777, 490], [772, 508], [750, 520], [690, 519], [630, 515], [592, 510], [594, 494], [606, 492], [613, 484], [614, 420], [609, 410], [598, 408]];
// The upper lamp, up the pillar beside the rear window, under the roof's lip.
export const LAMP_UP = [[683, 196], [768, 222], [764, 270], [752, 310], [730, 330], [700, 335], [640, 333], [606, 338], [618, 318], [640, 285], [662, 245]];
// The gloss lines above and below the body-colour panel between the lamps.
const TAIL_LINE_UP = [[60, 339], [100, 343], [300, 362], [500, 378], [598, 385], [598, 408], [500, 400], [300, 380], [100, 361], [60, 357]];
const TAIL_LINE_LOW = [[60, 452], [100, 456], [300, 474], [500, 490], [600, 494], [594, 510], [500, 503], [300, 488], [100, 469], [60, 465]];
// Black below: level across the tail, stepping down at the corner and running on along the flank to the arch.
const TAIL_BLACK = [[20, 590], [100, 605], [200, 625], [300, 640], [400, 655], [530, 672], [590, 700], [635, 730], [700, 742], [800, 757], [860, 766], [860, 1000], [20, 1000]];
export const REFLECTOR = [[462, 664], [520, 673], [512, 683], [470, 678]];

/**
 * Creases, scored into the mesh before it is made finer: a chain of edges each side of each one, so that the strip
 * between them shades as a clean edge whichever way the grid crosses it. Each: a function whose zero line is to be
 * scored, and a box [x0, x1, y0, y1, z0, z1] outside which nothing is asked.
 */
export function creases() {
  const BIG = 1e5, out = [];
  const add = (g, box) => out.push({ g, box });
  const pair = (g, w, box) => { add((x, y, z) => g(x, y, z) - w, box); add((x, y, z) => g(x, y, z) + w, box); };
  // the bonnet's front edge, and the crease across the nose from lamp to lamp
  pair(bonnetEdge, 11, [-900, -560, -760, 760, 780, 960]);
  pair((x, y, z) => z - BROW_Z, 9, [-900, -660, -700, 700, 740, 820]);
  // the shoulder under the windows, back to the tail lamps
  pair((x, y, z) => (half(y) > 520 ? z - shoulderZ(x) : 1e3), 13, [-200, 3440, -BIG, BIG, 960, 1140]);
  // the outer edge of each wheel arch's flare
  for (const r of FLARE_EDGE) add((x, y, z) => (half(y) > 640 ? archR(x, z) - r : 1e3), [-500, 3150, -BIG, BIG, 150, 880]);
  // the sill moulding's chamfer, and the ledge on top of the rear bumper
  add((x, y, z) => (half(y) > 600 ? z - (sillTop(x) + SILL.foot) : 1e3), [330, 2330, -BIG, BIG, 300, 480]);
  add((x, y, z) => (half(y) > 600 ? z - (sillTop(x) + 14) : 1e3), [330, 2330, -BIG, BIG, 330, 510]);
  for (const zl of [LEDGE_Z[0] - 6, 0.5 * (LEDGE_Z[0] + LEDGE_Z[1]), LEDGE_Z[1] + 6]) add((x, y, z) => z - zl, [3250, 3460, -760, 760, 660, 800]);
  return out;
}

/**
 * The cuts, in the order they are made. Each: the region's function (negative inside, in millimetres near its edge),
 * the label it gives, the labels it may take over, a box [x0, x1, y0, y1, z0, z1] outside which nothing is asked,
 * how finely the mesh is split along its edge first (0 not at all, 1 to about 7 mm, 2 to about 4), and optionally
 * a relief: the region sunk by `depth` millimetres (negative: raised) behind a wall `wall` wide.
 */
export function cuts(floorZ) {
  const P = PART, BIG = 1e5, all = [-BIG, BIG, -BIG, BIG, -BIG, BIG];
  const list = [];
  const add = (name, g, label, from, box = all, fine = 1, relief = null) => list.push({ name, g, label, from, box, fine, relief });

  // wheel arches: holes
  add('arches', (x, y, z) => (half(y) > 600 ? archR(x, z) - DIM.ARCH_R : 1e3), P.hole, [P.paint], [-450, 3100, -BIG, BIG, 0, 800], 1);
  // the floor
  add('floor', (x, y, z) => z - (floorZ(x) + 12), P.under, [P.paint], [-BIG, BIG, -BIG, BIG, 0, 380], 0);
  // cladding: the sills, the lower nose and the lower tail
  add('sill', (x, y, z) => Math.max(z - sillTop(x), 330 - x, x - 2330), P.clad, [P.paint], [300, 2360, -BIG, BIG, 0, 520], 1);
  add('nose black', seen(FRONT, NOSE_BLACK), P.clad, [P.paint], [-900, -330, -BIG, BIG, 0, 600], 1, { depth: 7, wall: 7 });
  add('tail black', seen(REAR, TAIL_BLACK), P.clad, [P.paint], [2950, 3600, -BIG, BIG, 0, 720], 1, { depth: 5, wall: 6 });
  // gloss black above the waist, behind the bonnet
  add('gloss', (x, y, z) => Math.max(glossFrom.at(x) - z, cowlX(half(y)) - 8 - x), P.gloss, [P.paint], [380, 3600, -BIG, BIG, 880, 1700], 1);
  // glass
  add('glass trim', (x, y, z) => (half(y) > 480 ? sdPolygon(x, z, DOOR_GLASS_R) - TRIM : 1e3), P.gloss, [P.paint], [2300, 2620, -BIG, BIG, 1100, 1420], 1);
  add('door glass', (x, y, z) => (half(y) > 480 ? Math.min(sdPolygon(x, z, DOOR_GLASS_F), sdPolygon(x, z, DOOR_GLASS_R)) : 1e3), P.glass, [P.gloss, P.paint], [600, 2600, -BIG, BIG, 1030, 1450], 1);
  add('windscreen', (x, y, z) => sdPolygon(x, half(y), SCREEN), P.glass, [P.gloss], [400, 1230, -800, 800, 1040, 1560], 1);
  add('rear window', (x, y, z) => sdPolygon(half(y), z, BACKLIGHT), P.glass, [P.gloss, P.paint], [2990, 3400, -700, 700, 1150, 1420], 1);
  // gloss trims: the strips and the band round the shield; the lines above and below the tail's panel
  add('nose band', seen(FRONT, U_BAND), P.gloss, [P.paint, P.clad], [-900, -400, -BIG, BIG, 380, 760], 2, { depth: 7, wall: 4 });
  add('tail lines', (x, y, z) => { REAR.px(x, half(y), z, Q); return Math.min(sdPolygon(Q[0], Q[1], TAIL_LINE_UP), sdPolygon(Q[0], Q[1], TAIL_LINE_LOW)) * Q[2]; }, P.gloss, [P.paint], [3300, 3460, -760, 760, 840, 1130], 2, { depth: 2.5, wall: 2.5 });
  // lamps
  add('headlamps', seen(FRONT, HEAD), P.lens, [P.paint, P.gloss, P.clad], [-900, -180, -BIG, BIG, 640, 920], 2);
  add('lower lamps', seen(REAR, LAMP_LOW), P.lensRed, [P.paint, P.gloss], [3000, 3470, -BIG, BIG, 840, 1140], 2, { depth: -4, wall: 4 });
  add('upper lamps', seen(REAR, LAMP_UP), P.lensRed, [P.gloss, P.glass, P.paint], [2900, 3320, -BIG, BIG, 1140, 1420], 2);
  return list;
}

/* ---- the lines between panels, as paths on the skin ---- */
// Each: a view ('side' gives [x, z] on both flanks unless `only` says 'left' or 'right'; 'top' gives [x, y], and
// `both` draws it on either side of the centre line; 'front' and 'rear' give [y, z]; 'photoFront' and 'photoRear'
// give pixels of those photographs, drawn on both sides unless `only` says otherwise), the points, a width, and
// whether the path closes.
export const LINES = [
  // doors
  { view: 'side', pts: [[516, 934], [508, 800], [506, 600], [512, 470], [522, 400]], w: 4.5, smooth: true },
  { view: 'side', pts: [[1650, 1430], [1634, 1090], [1612, 950], [1578, 760], [1548, 560], [1540, 452]], w: 4.5, smooth: true },
  { view: 'side', pts: [[2545, 1232], [2556, 1150], [2548, 1060], [2530, 925], [2513, 835], [2492, 742]], w: 4.5, smooth: true },
  // the bonnet's edge along the wing: seen from above [x, y], it holds its distance from the centre line
  { view: 'top', both: true, pts: [[516, 801], [400, 799], [250, 795], [100, 790], [0, 788], [-100, 788], [-190, 790], [-238, 785]], w: 4.5, smooth: true },
  // bumper to wing, bumper to quarter
  { view: 'photoFront', pts: [[1128, 530], [1085, 544], [1048, 556]], w: 4 },
  { view: 'photoRear', pts: [[773, 512], [792, 530], [830, 562], [868, 596]], w: 4, smooth: true },
  // the charging flap, on the left rear wing only
  { view: 'side', only: 'left', closed: true, pts: roundPoly([[2760, 900], [2900, 900], [2900, 1040], [2760, 1040]], 26, 5), w: 3 },
  // the quarter light's bar
  { view: 'side', pts: [[2296, 1146], [2300, 1396]], w: 16, material: 'gloss' },
  // the tailgate: down from the lamp, round under the panel
  { view: 'photoRear', pts: [[590, 512], [588.5, 540], [587, 566], [581, 580], [566, 586], [500, 578], [400, 567], [300, 555], [200, 541], [130, 531]], w: 4.5, smooth: true },
  { view: 'photoRear', pts: [[598, 384], [603, 360], [608, 340]], w: 4 },
  // the towing eye's cover
  { view: 'photoFront', only: 'right', closed: true, pts: TOW_COVER, w: 2.5 },
];

/** Where the door handles sit: [x of the centre, z of the centre]. */
export const HANDLES = [[1375, 947], [2310, 992]];
