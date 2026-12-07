import { mountNinjaTower } from "../../../lib/ninja-tower/game.js";

const game = mountNinjaTower(document.getElementById("root"));
window.NINJA_TOWER = game;
