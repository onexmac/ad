// The glove of the Instructions: a rubber-hose cartoon glove, drawn rather than pictured, so that it can stretch,
// squash and turn. Seen from the back: a fat pointing finger, the others curled under it, three stitches, and a
// short flared cuff whose hole shows.
//
//   drawHand(g, { C, n, fl, fw, roll })
//
// Drawn in its own frame: the fingertip at 0,0 where it touches, the finger pointing along +x, the cuff going off
// down and to the left; about 100 from fingertip to cuff. Whoever draws it turns, flips and scales the frame.
//   C     colours: glove, shade, ink, hole
//   n     fingers out: 1, or 2 (the middle one beside it)
//   fl    the finger's length: over 1 tense and stretched, under 1 pushed in; the hand behind follows it
//   fw    the fingertip's fatness: over 1 squashed flat against what it presses
//   roll  a turn about its own length, in radians: the back narrows and the stitches slide round, more of the
//         cuff's hole shows
// The light comes from the top left of the screen whatever way the frame is turned, so the shade stays below.
const TAU = Math.PI * 2;

function pill(P, x0, y0, r0, x1, y1, r1) {              // two circles and the skin round them
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
  const a = Math.acos(Math.max(-1, Math.min(1, (r0 - r1) / d)));
  P.moveTo(x0 + r0 * Math.cos(th + a), y0 + r0 * Math.sin(th + a));
  P.arc(x0, y0, r0, th + a, th - a + TAU);
  P.arc(x1, y1, r1, th - a, th + a);
  P.closePath();
}
function oval(P, x, y, rx, ry, rot) {
  P.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  P.ellipse(x, y, rx, ry, rot, 0, TAU);
  P.closePath();
}

export function drawHand(g, o) {
  const C = o.C, n = o.n || 1, fl = o.fl ?? 1, fw = o.fw ?? 1, roll = o.roll || 0, ow = 2.6;
  const sr = Math.sin(roll), cr = Math.cos(roll);
  const bx = -40 * (fl - 1);                            // the finger is 40 long; the hand behind it moves with its length
  const rt = 8.2 * fw / Math.sqrt(fl), rb = 7 / Math.sqrt(fl);
  const parts = [];                                     // back to front
  const fist = new Path2D(); oval(fist, bx - 44, 24, 27, 19 * (0.85 + 0.15 * cr), -0.56); parts.push(fist);
  const curled = new Path2D(); oval(curled, bx - 31 + 3 * sr, 29, 13, 9.5, 1.0); parts.push(curled);
  if (n === 2) { const P = new Path2D(); pill(P, bx - 42, 13, rb, -rt * 0.97 - 5, 14, rt * 0.97); parts.push(P); }
  const finger = new Path2D(); pill(finger, bx - 44, -1, rb, -rt, 0, rt); parts.push(finger);
  // the cuff: a short flared tube going off down and to the left, its open end toward us
  const dA = 2.62, dx = Math.cos(dA), dy = Math.sin(dA), nx = -dy, ny = dx;
  const c0x = bx - 62, c0y = 38, r0 = 13, r1 = 16, c1x = c0x + dx * 18, c1y = c0y + dy * 18, eM = 8 + 3 * Math.abs(sr);
  const cuff = new Path2D();
  cuff.moveTo(c0x + nx * r0, c0y + ny * r0); cuff.lineTo(c1x + nx * r1, c1y + ny * r1);
  cuff.ellipse(c1x, c1y, r1, eM, dA - Math.PI / 2, 0, Math.PI);
  cuff.lineTo(c0x - nx * r0, c0y - ny * r0);
  cuff.ellipse(c0x, c0y, r0, 5.5, dA - Math.PI / 2, Math.PI, 0, true);
  cuff.closePath(); parts.push(cuff);
  const end = new Path2D(); oval(end, c1x, c1y, eM, r1, dA); parts.push(end);

  const m = g.getTransform().inverse();                 // the screen's top left, in this frame
  const wx = m.a * -0.6 + m.c * -0.8, wy = m.b * -0.6 + m.d * -0.8, wl = Math.hypot(wx, wy) || 1, lx = wx / wl * 3.4, ly = wy / wl * 3.4;
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = C.ink;
  // the outline: every part stroked fat, then filled over, leaves one line round the whole; heavier on the shaded side
  g.lineWidth = 2 * ow;
  for (const P of parts) g.stroke(P);
  g.save(); g.translate(-lx * 0.22, -ly * 0.22); for (const P of parts) g.stroke(P); g.restore();
  for (const P of parts) {                              // each part white, with its own shade along its lower edge
    g.save(); g.clip(P); g.fillStyle = C.shade; g.fill(P);
    g.translate(lx, ly); g.fillStyle = C.glove; g.fill(P); g.restore();
  }
  // the cuff's open end, and the hole in it
  g.fillStyle = C.shade; g.fill(end);
  g.save(); g.clip(end); const hole = new Path2D(); oval(hole, c1x - dx * 1.2, c1y - dy * 1.2, eM * 0.62, r1 * 0.72, dA); g.fillStyle = C.hole; g.fill(hole); g.restore();
  g.lineWidth = ow * 0.9; g.stroke(end);
  // the lines inside
  const line = (x0, y0, cx, cy, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); };
  g.lineWidth = ow * 0.85;
  g.beginPath(); g.ellipse(c0x, c0y, r0, 5.5, dA - Math.PI / 2, Math.PI * 1.08, Math.PI * 1.92); g.stroke();   // where the cuff starts
  line(bx - 36, 21, bx - 39, 30, bx - 35, 37);          // the curled finger's crease
  line(bx - 45, -9, bx - 40, -7, bx - 37, -3);          // the thumb's tip, on the pointing finger
  line(bx - 30, 7.5, bx - 24, 9, bx - 19, 7.5);         // under the pointing finger, where it leaves the fist
  if (n === 2) line(bx - 34, 6, bx - 22, 7, bx - 12, 6.5);
  g.lineWidth = ow * 0.62;                              // three stitches across the back, fanned a little; a turn slides them round
  for (const [a, b, tw] of [[-6, 0.85, -0.12], [0, 1, 0], [6, 0.85, 0.12]]) {
    const cx = bx - 52 + a * 0.866 + 5 * sr, cy = 20 - a * 0.5, ux = 0.5 + tw, uy = 0.866;
    g.beginPath(); g.moveTo(cx - ux * 4.5 * b, cy - uy * 4.5 * b); g.lineTo(cx + ux * 4.5 * b, cy + uy * 4.5 * b); g.stroke();
  }
  g.restore();
}
