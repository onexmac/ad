import { motionValue } from "motion/react";

/**
 * How far the cover's picture has faded out, 0 to 1 (components/updatr/looks/
 * hyperion.tsx, CoverFade): the pull down to the editions calendar starts it,
 * the calendar's sheet carries it to 1 as it drops, and back to 0 as it
 * leaves (components/updatr/MagazineScreen.tsx).
 */
export const coverOut = motionValue(0);
