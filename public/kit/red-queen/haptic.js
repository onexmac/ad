// Haptics that reach an iPhone (from Losa Flotante, Histok's playbook: "haptics on commit points, fired synchronously
// inside the pointer handler"): iOS has no navigator.vibrate, but tapping a hidden <input switch> (iOS 18) gives the
// system's own tick. Elsewhere navigator.vibrate takes the pattern. Called from a timer it does nothing on iOS, so the
// commits that matter (pick up, set down, the reset's notches) call it from the touch itself.
let sw = null;
const tick = () => {
  if (!sw || !document.body.contains(sw)) {
    sw = document.createElement('label'); const i = document.createElement('input');
    i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; sw.append(i); sw.setAttribute('aria-hidden', 'true');
    sw.style.cssText = 'position:fixed;left:-100px;top:-100px;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    document.body.append(sw);
  }
  sw.click();
};
const can = 'vibrate' in navigator;
export function haptic(ms = 8) {
  if (can) {navigator.vibrate(ms); return}
  const n = Array.isArray(ms) ? Math.ceil(ms.length / 2) : ms >= 20 ? 2 : 1;
  tick(); for (let k = 1; k < n; k++) setTimeout(tick, k * 80);
}
