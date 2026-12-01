import { mountAxisCube } from "../../../lib/axis-cube/scene.js";

// The look comes from the page (set by the build) or from the address: axis-cube.html#b
const look = (location.hash || "").replace("#", "") || window.AXIS_LOOK || "a";
// Here the script is part of the page itself, so the scene waits two frames: the loader is on screen before the
// building of the room takes the main thread.
requestAnimationFrame(() => requestAnimationFrame(() => {
  const opts = { texBase: "tex/", look, lab: window.AXIS_LAB || "", version: window.AXIS_VERSION || "", latest: window.AXIS_LATEST || "", changelog: window.AXIS_CHANGELOG || "", loader: document.getElementById("loader") };
  let stop = mountAxisCube(document.getElementById("root"), opts);
  // a change of language (Controls): the scene taken down and made again, the puzzles as they were (carried, scene.js)
  opts.relaunch = () => { stop(); stop = mountAxisCube(document.getElementById("root"), opts); };
}));
