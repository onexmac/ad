// Sr. Cubo's eva01 as one Claude artifact, built from the repo's own code: the tower (lib/sr-cubo/tower.ts) and its
// interface, as the app will play it. (The A B C switch that sat on top left with look A, Marcos, 18 Dec: "Remove abc.
// Let's keep working only on b as eva01".)
import { mountTower } from "../../../lib/sr-cubo/tower";

// the app's changelog, carried in the page by build.mjs: its version on the title, its list a tap away
const log = (window as unknown as { SC_CHANGELOG?: string }).SC_CHANGELOG ?? "";
const version = log.match(/^## (\d+\.\d+\.\d+) · /m)?.[1];
// (eva01 carries its bench: the jukebox in Options)
mountTower(document.body, version ? { version, log: () => Promise.resolve(log) } : undefined, { bench: true });

