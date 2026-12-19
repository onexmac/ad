"use client";

import { useEffect } from "react";
import { mountTower } from "@/lib/sr-cubo/tower";

// Sr. Cubo is plain DOM (lib/sr-cubo): this mounts it on the page's body, in its vvt frame, and takes it down when the
// page goes. The version is the one CHANGELOG.md gave the page; its list of changes is fetched when it is opened.
export function SrCubo({ version }: { version: string }) {
  useEffect(() => {
    const game = mountTower(document.body, {
      version,
      log: () => fetch("/kit/sr-cubo/changelog").then((r) => r.text()),
    });
    return () => game.stop();
  }, [version]);
  return null;
}
