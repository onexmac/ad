import { motionValue } from "motion/react";

/**
 * How far the cover's clip has glitched out, 0 to 1 (components/updatr/Judge.tsx,
 * useGlitchDown): the pull down to the editions calendar drives it, the calendar
 * open holds it at 1, and closing it brings the cover back the same way
 * (components/updatr/MagazineScreen.tsx).
 */
export const coverOut = motionValue(0);
