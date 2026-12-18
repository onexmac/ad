// Sr. Cubo's labs as Claude artifacts: the tower (lib/sr-cubo/tower.ts) in the skin the page names.
import { mountTower, type Skin } from "../../../lib/sr-cubo/tower";

mountTower(document.body, ((window as unknown as { SC_SKIN?: Skin }).SC_SKIN ?? "a"));
