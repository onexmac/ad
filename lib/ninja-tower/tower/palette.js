// The tower's palettes. Each is one ramp, darkest to lightest, that every pixel of the shaft snaps to, plus the
// accents that bypass the ramp (a lit window, a signal light, the lantern, rust in
// three steps, dark to lit). The first one is taken from style frame 7
// (the blue canyon), reduced to 13 steps; the day cycle will add more and move between them by height.

export const RAMPS = {
  canyon: {
    ramp: [
      "#010510", "#050b1d", "#0c172b", "#131f35", "#1b314f", "#243c5a", "#2b4e72",
      "#376b98", "#538eba", "#76add2", "#a6d1ed", "#cde9f8", "#e1f6fe",
    ],
    accents: { signal: "#df7f2e", window: "#f0a85a", lantern: "#7fe6ff", rust: ["#1e1a24", "#3b2a2a", "#6a4130"] },
  },
};

export const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
