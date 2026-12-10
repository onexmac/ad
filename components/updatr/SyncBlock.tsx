"use client";

import { useEffect, useState } from "react";
import { haptic } from "@/lib/histok/haptic";
import { join, pairLink, syncNow, useSyncStatus, type SyncStatus } from "@/lib/updatr/sync";
import { Arrow } from "./Arrow";

/*
 * Sync, in the colophon: whether the reader is kept on the server, and the
 * two ways to join another device (send it a link, or paste a code here).
 * The field is always a field: the Join key arrives once what is in it reads
 * as a code.
 */

const clock = (at: number) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }).format(at);

function say(s: SyncStatus): string {
  if (s.kind === "preview") return "Off in this preview";
  if (s.kind === "off") return "Not connected";
  if (s.kind === "ok") return `On · ${clock(s.at)}`;
  if (s.kind === "error") return s.at ? `Offline · last ${clock(s.at)}` : "Offline";
  return s.at ? `On · ${clock(s.at)}` : "Checking";
}

const CODE = /[A-Za-z0-9_-]{40,64}$/;

export function SyncBlock() {
  const status = useSyncStatus();
  const [note, setNote] = useState<string | null>(null);
  const [code, setCode] = useState("");
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 2200);
    return () => clearTimeout(t);
  }, [note]);

  const usable = status.kind !== "preview" && status.kind !== "off";
  const reader = "reader" in status ? status.reader : undefined;

  const share = async () => {
    const url = pairLink();
    if (!url) return;
    haptic.select();
    try {
      if (navigator.share) await navigator.share({ title: "Updatr", url });
      else {
        await navigator.clipboard.writeText(url);
        setNote("Link copied");
      }
    } catch {
      // The share sheet was closed, or the clipboard is not allowed: nothing to say.
    }
  };

  return (
    <div className="mt-8 border-t border-ink pt-3">
      <div className="flex items-baseline justify-between gap-4">
        <span className="u-part text-[14px] font-medium">Sync</span>
        <span className="mono text-ink-soft" aria-live="polite">
          {note ?? say(status)}
        </span>
      </div>
      <p className="mt-2 max-w-[44ch] text-[13px] leading-[1.4] text-ink-soft">
        {status.kind === "preview"
          ? "On magi0s, what you like, follow and open is kept on the server and shared with your other devices."
          : "What you like, follow and open is kept on the server and shared with your other devices."}
        {reader === true ? " The daily research reads it." : reader === false ? " The daily research follows another reader." : ""}
      </p>
      {usable ? (
        <div className="mt-3 border-b border-rule-soft">
          <button type="button" onClick={share} className="flex w-full items-center justify-between border-t border-rule-soft py-[11px] text-left text-[14px]" style={{ touchAction: "manipulation" }}>
            <span>Link another device</span>
            <Arrow dir="out" />
          </button>
          <form
            className="flex items-center gap-3 border-t border-rule-soft"
            onSubmit={(e) => {
              e.preventDefault();
              if (!join(code)) return setNote("Not a code");
              haptic.complete();
              setCode("");
              setNote("Joined");
              (document.activeElement as HTMLElement | null)?.blur();
            }}
          >
            {/* 16px: a smaller field makes iOS zoom the page on focus. */}
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Or paste a code from another device"
              aria-label="A code from another device"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="go"
              className="min-w-0 flex-1 bg-transparent py-[11px] text-[16px] leading-none text-ink outline-none placeholder:text-[14px] placeholder:text-ink-faint"
            />
            {CODE.test(code.trim()) ? (
              <button type="submit" className="mono shrink-0 py-[11px] text-accent">
                Join
              </button>
            ) : null}
          </form>
        </div>
      ) : null}
      {status.kind === "error" ? (
        <button type="button" onClick={() => void syncNow()} className="mono mt-3 text-accent">
          Try again
        </button>
      ) : null}
    </div>
  );
}
