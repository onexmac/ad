// Costanera: the race's numbers as the HUD writes them (rush-hud.js draws them). Jersey 10 has no double prime, so
// the hundredths go after a full stop: 00'32.75.
const ord = (n) => (n === 1 ? "ST" : n === 2 ? "ND" : n === 3 ? "RD" : "TH");
const clock = (t) => {
  t = Math.max(0, t);
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const c = Math.floor((t * 100) % 100);
  return `${String(m).padStart(2, "0")}'${String(s).padStart(2, "0")}.${String(c).padStart(2, "0")}`;
};
export { clock, ord };
