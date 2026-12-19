// What the player turns off in Options (look B): the clacks, the music and the taps. Kept for the visit only.
import { haptic } from "../histok/haptic";

export const feel = { sound: true, music: true, haptics: true };

/** The taps, through the player's choice. */
export const buzz = {
  select: () => { if (feel.haptics) haptic.select(); },
  drag: () => { if (feel.haptics) haptic.drag(); },
  error: () => { if (feel.haptics) haptic.error(); },
};
