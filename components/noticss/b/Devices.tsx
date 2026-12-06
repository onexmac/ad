"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { haptic } from "@/lib/histok/haptic";
import { springs } from "@/lib/histok/springs";
import { CODE_LENGTH, CODE_LETTERS } from "@/lib/noticss/reader";
import { joinWith, pairCode, pairState, useLinked } from "@/lib/noticss/sync";
import { FlapText } from "./Flap";

/*
 * Linking another device (1.3.0), at the foot of the sections overview: one
 * box that changes as it is used (one thing, one element). Its lines flap to
 * their new words, it takes its new height on a spring, and its two buttons
 * stay the same two buttons, their words flapping too.
 *
 *   resting   "Dispositivos · solo este" / what it does / Dar código · Usar código
 *   giving    the code, six letters and digits, for ten minutes / Cerrar · Copiar
 *   typing    a field for the other device's code / Cancelar · Vincular
 *
 * The device that gives the code asks every few seconds whether it was used;
 * once it was, both have the same likes, topics and order (lib/noticss/sync.ts).
 */

type Mode = "rest" | "give" | "type";
const POLL = 3000;
const spaced = (code: string) => (code.length === CODE_LENGTH ? `${code.slice(0, 3)} ${code.slice(3)}` : code);
const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, CODE_LENGTH);

export function DevicesBox() {
  const linked = useLinked();
  const [mode, setMode] = useState<Mode>("rest");
  const [code, setCode] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  /** A line that stands in for the label for a moment (done, wrong code, copied). */
  const [note, setNote] = useState<string | null>(null);
  const noteTimer = useRef(0);
  const input = useRef<HTMLInputElement>(null);

  const say = (text: string | null, ms = 2600) => {
    clearTimeout(noteTimer.current);
    setNote(text);
    if (text) noteTimer.current = window.setTimeout(() => setNote(null), ms);
  };
  useEffect(() => () => clearTimeout(noteTimer.current), []);

  // While the code shows: was it used? Gone after ten minutes.
  useEffect(() => {
    if (mode !== "give" || !code) return;
    let live = true;
    const tick = async () => {
      const state = await pairState(code).catch(() => "waiting" as const);
      if (!live) return;
      if (state === "used") {
        haptic.complete();
        setMode("rest");
        setCode("");
        say("Vinculado · lo mismo en los dos", 3600);
      } else if (state === "gone") {
        setMode("rest");
        setCode("");
        say("El código venció");
      }
    };
    const id = window.setInterval(tick, POLL);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [mode, code]);

  const give = async () => {
    setBusy(true);
    haptic.select();
    try {
      const got = await pairCode();
      setCode(got.code);
      setMode("give");
      say(null);
    } catch {
      say("Sin conexión · intenta otra vez");
    } finally {
      setBusy(false);
    }
  };

  const join = async (value = typed) => {
    if (value.length !== CODE_LENGTH || busy) return;
    setBusy(true);
    input.current?.blur();
    const ok = await joinWith(value);
    setBusy(false);
    if (ok) {
      haptic.complete();
      setMode("rest");
      setTyped("");
      say("Vinculado · lo mismo en los dos", 3600);
    } else {
      haptic.select();
      setTyped("");
      say("Ese código no sirve o ya venció");
    }
  };

  const label =
    note ??
    (mode === "give" ? "Escribe este código en el otro" : mode === "type" ? "El código del otro dispositivo" : linked ? "Dispositivos · vinculados" : "Dispositivos · solo este");
  const left = mode === "rest" ? "Dar código" : mode === "give" ? "Cerrar" : "Cancelar";
  const right = mode === "rest" ? "Usar código" : mode === "give" ? "Copiar" : "Vincular";

  const onLeft = () => {
    if (busy) return;
    if (mode === "rest") return void give();
    haptic.select();
    setMode("rest");
    setCode("");
    setTyped("");
    say(null);
  };
  const onRight = () => {
    if (busy) return;
    if (mode === "rest") {
      haptic.select();
      setMode("type");
      say(null);
      requestAnimationFrame(() => input.current?.focus());
      return;
    }
    if (mode === "give") {
      navigator.clipboard?.writeText(code).then(
        () => say("Copiado", 1600),
        () => {},
      );
      return;
    }
    void join();
  };

  return (
    <motion.div
      layout
      transition={springs.completing}
      className="mx-4 mt-3 rounded-[18px] bg-night-raised px-[14px] pb-[14px] pt-3"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <motion.div layout="position" transition={springs.completing}>
        <FlapText text={label} className="mono block text-night-soft" />
      </motion.div>
      <motion.div layout="position" transition={springs.completing} className="mt-2">
        {mode === "give" ? (
          <FlapText text={spaced(code)} flaps={CODE_LETTERS} className="nx-code block text-night-ink" />
        ) : mode === "type" ? (
          <input
            ref={input}
            value={spaced(typed)}
            onChange={(e) => {
              const v = clean(e.target.value);
              setTyped(v);
              if (v.length === CODE_LENGTH) void join(v);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") void join();
            }}
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="one-time-code"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder="ABC 123"
            aria-label="Código del otro dispositivo"
            className="nx-code block w-full border-b border-night-line bg-transparent pb-1 text-night-ink outline-none placeholder:text-night-line"
          />
        ) : (
          <FlapText text="Tus gustos, temas y orden, en todos tus dispositivos." className="block text-[17px] italic leading-[1.25] text-night-ink" />
        )}
      </motion.div>
      <motion.div layout="position" transition={springs.completing} className="mt-3 flex items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onLeft}
          className="rounded-full px-4 py-[9px] text-[15px] italic text-night-soft active:bg-night disabled:opacity-50"
        >
          <FlapText text={left} />
        </button>
        <button
          type="button"
          disabled={busy || (mode === "type" && typed.length !== CODE_LENGTH)}
          onClick={onRight}
          className="ml-auto rounded-full bg-night-ink px-5 py-[9px] text-[15px] text-night active:opacity-80 disabled:opacity-40"
        >
          <FlapText text={right} />
        </button>
      </motion.div>
    </motion.div>
  );
}
