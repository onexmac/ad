"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import { Arrow } from "@/components/updatr/Arrow";
import { springs } from "@/lib/histok/springs";
import { SectionTitle } from "./Cover";
import { FlapText } from "./Flap";
import type { SectionNext } from "./Pages";

/*
 * The paper is a ring with no end (Marcos, 2 Dec: "Esto es un carrusel. Pre
 * cargado viene el hint, yo puedo dar vueltas infinitas entre secciones. No
 * tiene fin."): between the last section and Titulares, one stop of black,
 * there from the start like any section, the black between a storyline's
 * cards turned on its side. It knows which way the reader is going, at every
 * moment ("si voy de un lado e inmediatamente me devuelvo debería notarlo y
 * mostrar el cambio en el hint"): on, it says the edition ends and Titulares
 * follows; back, it hints the last section. When the way turns, it is the
 * same hint changing: the words that change flap out and the new ones flap
 * in, and the arrow in the ring turns round.
 *
 * It is drawn a little wider than its place (the frame's corner radius on each
 * side), under the sections beside it, so their corners open onto black.
 */

export function RingBlack({
  at,
  secX,
  W,
  pad,
  way,
  on,
  back,
  onGo,
}: {
  /** Its place on the row: past the last section (N), or before Titulares (-1). */
  at: number;
  secX: MotionValue<number>;
  W: MotionValue<number>;
  /** How far it reaches under the sections beside it (px). */
  pad: number;
  /** 1: the reader is going on (to Titulares); -1: back (to the last section). */
  way: 1 | -1;
  on: SectionNext;
  back: SectionNext;
  onGo: () => void;
}) {
  const x = useTransform(() => at * W.get() + secX.get() - pad);
  const hint = way > 0 ? on : back;
  return (
    <motion.div
      data-ring={at}
      aria-label={way > 0 ? `Fin de la edición. Sigue ${on.name}` : `Última sección: ${back.name}`}
      className="absolute inset-y-0 left-0 flex flex-col items-center justify-center bg-black text-center text-night-ink"
      style={{ x, width: `calc(100% + ${2 * pad}px)`, paddingLeft: pad + 32, paddingRight: pad + 32 }}
    >
      <FlapText as="p" className="mono text-night-soft" text={way > 0 ? "Fin de la edición" : "Última sección"} />
      <SectionTitle name={hint.name} className="mt-3 w-full font-display text-[56px] leading-[0.95] tracking-[-0.02em]">
        <FlapText text={hint.name} />
      </SectionTitle>
      {hint.lead ? (
        <FlapText
          as="p"
          className="mt-4 line-clamp-2 max-w-[30ch] text-[17px] italic leading-[1.3] text-night-soft [hyphens:manual] [text-wrap:balance]"
          text={hint.lead}
        />
      ) : null}
      <motion.button
        layout="position"
        type="button"
        aria-label={way > 0 ? `Ir a ${on.name}` : `Ir a ${back.name}`}
        onClick={onGo}
        className="mt-10 grid h-12 w-12 place-items-center rounded-full border-[1.5px] border-night-ink text-[18px] text-night-ink active:bg-night-ink/15"
      >
        {/* The same arrow, turned round when the way turns. */}
        <motion.span className="inline-flex" animate={{ rotate: way > 0 ? 0 : 180 }} transition={springs.snappy}>
          <Arrow dir="right" weight={1.6} />
        </motion.span>
      </motion.button>
      <motion.p layout="position" className="mono mt-3 text-night-soft">
        Desliza otra vez
      </motion.p>
    </motion.div>
  );
}
