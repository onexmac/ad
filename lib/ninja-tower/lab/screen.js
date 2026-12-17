// The labs fill the phone (17 Dec, Marcos: "Why isn't full screen?"). The art keeps its pixel size, about 270 art
// pixels across, every one the same whole number of device pixels; what changes is the canvas's shape, which takes
// the screen's own: a tall phone sees more of the tower above and below, never a letterbox. Wider than 3:4 (a
// desktop), it is sized by height and stays 3:4, black at the sides. The bench's bar floats over the bottom.
export function artSize(base = 270) {
  const dpr = window.devicePixelRatio || 1, vw = window.innerWidth * dpr, vh = window.innerHeight * dpr;
  if (vw / vh <= 3 / 4) {
    const s = Math.max(1, Math.round(vw / base));
    return { W: Math.ceil(vw / s), H: Math.ceil(vh / s) };
  }
  const s = Math.max(1, Math.round(vh / ((base * 4) / 3)));
  const H = Math.ceil(vh / s);
  return { W: Math.min(Math.ceil(vw / s), Math.ceil((H * 3) / 4)), H };
}
// the stage at the largest whole-number scale that covers the screen's width (a phone) or height (wider screens),
// cut by at most an art pixel
export function fitStage(stage, canvases, W, H) {
  const dpr = window.devicePixelRatio || 1;
  const s = Math.max(1, Math.round(Math.min((window.innerWidth * dpr) / W, (window.innerHeight * dpr) / H) + 0.49));
  const w = (W * s) / dpr, h = (H * s) / dpr;
  Object.assign(stage.style, { width: `${w}px`, height: `${h}px`, top: `${Math.min(0, (window.innerHeight - h) / 2)}px` });
  for (const c of canvases) Object.assign(c.style, { width: `${w}px`, height: `${h}px` });
  return { w, h, s };
}
