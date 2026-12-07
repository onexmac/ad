"use client";

import { useEffect, useRef } from "react";
import { useVvvInset } from "@/components/vvv/inset";
import { mountNinjaTower } from "@/lib/ninja-tower/game";

/** Black between the frame and the phone's bars: the vvv gutter, as --vvv-gutter in the app's stylesheet. */
const GUTTER = 6;

/** Ninja Tower: the game's canvas in a vvs frame on a black screen. */
export function Stage() {
  const host = useRef<HTMLDivElement>(null);
  const inset = useVvvInset(GUTTER);
  useEffect(() => {
    if (!host.current) return;
    const game = mountNinjaTower(host.current);
    return () => game.destroy();
  }, []);
  return (
    <div className="nt-ground">
      <div ref={host} className="nt" style={{ top: inset.top, bottom: inset.bottom }} />
    </div>
  );
}
