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
  // Sunset: pulled from Weave's sunset repaint of the tower (after Marcos's plum-and-amber reference), on the native
  // grid. Plum shadows, warmer and lighter with distance toward a low glow; its own sky, lilac above and gold at the
  // horizon; the rim two steps warm, lit from the glow below.
  sunset: {
    ramp: [
      "#110619", "#220f28", "#311634", "#4c1e44", "#603259", "#70284d", "#843f62",
      "#a14f6b", "#ba6472", "#d57d75", "#e79b76", "#f6ba7d", "#fbd79a",
    ],
    sky: ["#8e6a9e", "#b083ae", "#d091af", "#e0a2a2", "#eeb28f", "#f6c27f", "#fbd79a"],
    accents: { signal: "#ff9a4a", window: "#ffc46b", lantern: "#ff5fb4", rust: ["#2a1020", "#4a1f28", "#7a3a2c"] },
    rim: 2, skyUp: -1, light: [0.5, -0.1],
  },
};

export const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
