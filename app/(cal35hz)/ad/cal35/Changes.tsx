"use client";

import { useEffect, useRef, useState } from "react";

const CHANGELOG = "/ad/cal35/changelog";

type Entry = { ver: string; date: string; said: { text: string; bug: boolean }[]; claude: string[] };

// The entry format of docs/changelog.md: `## x.y.z · date`, Claude's line, then what Marcos said (an ask or a bug).
// The details under them stay in the file.
function parseLog(md: string): Entry[] {
  const out: Entry[] = [];
  let cur: Entry | null = null;
  let first: string | null = null;
  const close = () => { if (cur && !cur.claude.length && first) cur.claude.push(first); };
  for (const l of md.split("\n")) {
    const h = /^## (\d+\.\d+\.\d+) · (.+)$/.exec(l);
    if (h) { close(); cur = { ver: h[1], date: h[2], said: [], claude: [] }; first = null; out.push(cur); continue; }
    if (/^## /.test(l)) { close(); cur = null; continue; }
    if (!cur) continue;
    let m: RegExpExecArray | null;
    if ((m = /^\*\*Claude:\*\*\s*(.*)$/.exec(l))) cur.claude.push(m[1]);
    else if ((m = /^Asked by Marcos,? (.*?): "(.*)"\s*$/.exec(l))) cur.said.push({ text: m[2], bug: false });
    else if ((m = /^- \*\*Bug fix\.\*\* Marcos,? (.*?): "(.*)"\s*$/.exec(l))) cur.said.push({ text: m[2], bug: true });
    else if (!first && (m = /^- (.*)$/.exec(l))) first = m[1];
  }
  close();
  return out;
}

const plain = (s: string) => s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/`(.+?)`/g, "$1").replace(/\[(.+?)\]\(.+?\)/g, "$1");

/**
 * The list of changes: a sheet over the panel, opened from the version. One long list, newest first: each version's
 * number (the newest with its date) and Claude's line, the output. A tap on the line unfolds what Marcos said, the
 * input, above it in grey; another folds it. It closes by a pull down from its top, a slide to the right, a push on
 * past its end, Escape, or the key at its foot.
 *
 * Hello World's sheet (app/(hello-world)/kit/hello-world/Changes.tsx) in this app's classes, kept in the app's folder.
 */
export function Changes({ open, onClose }: { open: boolean; onClose: () => void }) {
  const sheet = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState<Record<string, boolean>>({});

  // fetched the first time it opens, so the page stays light
  useEffect(() => {
    if (!open || entries) return;
    // the artifact carries the file in the page (window.HZ_CHANGELOG); the portal serves it at /ad/cal35/changelog
    const inline = typeof window !== "undefined" ? (window as { HZ_CHANGELOG?: string }).HZ_CHANGELOG : undefined;
    (inline ? Promise.resolve(inline) : fetch(CHANGELOG).then((r) => (r.ok ? r.text() : Promise.reject(r.status)))).then((md) => setEntries(parseLog(md))).catch(() => setFailed(true));
  }, [open, entries]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); onClose(); } };
    // Safari's back swipe from the left edge would leave the app: hold it while the sheet is open
    const edge = (e: TouchEvent) => { const t = e.touches[0]; if (t && t.clientX < 30 && !(e.target as Element).closest("a,button")) e.preventDefault(); };
    window.addEventListener("keydown", key);
    document.addEventListener("touchstart", edge, { passive: false, capture: true });
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("touchstart", edge, { capture: true }); };
  }, [open, onClose]);

  // pull down from its top, slide right, or push on past its end: it follows the finger, and closes past a mark
  useEffect(() => {
    const el = sheet.current, sc = scroll.current;
    if (!el || !sc) return;
    let g: { id: number; x: number; y: number; top: boolean; end: boolean; mode: string; d: number } | null = null;
    const settle = () => { el.style.transition = ""; el.style.translate = ""; };   // back on the stylesheet's spring
    const start = (e: TouchEvent) => {
      if (g) { if (g.mode && g.mode !== "scroll") settle(); g = null; return; }   // a second finger settles it
      const t = e.touches[0];
      g = { id: t.identifier, x: t.clientX, y: t.clientY, top: sc.scrollTop <= 0, end: sc.scrollTop >= sc.scrollHeight - sc.clientHeight - 1, mode: "", d: 0 };
    };
    const move = (e: TouchEvent) => {
      if (!g) return;
      const t = Array.from(e.touches).find((x) => x.identifier === g!.id);
      if (!t) return;
      const dx = t.clientX - g.x, dy = t.clientY - g.y;
      if (!g.mode) {
        if (Math.hypot(dx, dy) < 8) return;
        g.mode = dx > Math.abs(dy) ? "side" : g.top && dy > 0 ? "down" : g.end && dy < 0 ? "past" : "scroll";
      }
      if (g.mode === "scroll") return;
      if (e.cancelable) e.preventDefault(); else { g.mode = "scroll"; settle(); return; }
      g.d = Math.max(0, g.mode === "side" ? dx : g.mode === "down" ? dy : -dy);
      el.style.transition = "none";
      el.style.translate = g.mode === "side" ? `${g.d}px 0` : g.mode === "down" ? `0 ${g.d * 0.7}px` : `0 ${-Math.min(48, g.d * 0.25)}px`;
    };
    const end = (e: TouchEvent) => {
      if (!g || !Array.from(e.changedTouches).some((x) => x.identifier === g!.id)) return;
      const go = e.type === "touchend" && g.mode && g.mode !== "scroll" && g.d > (g.mode === "past" ? 110 : 80);
      settle();
      if (go) onClose();
      g = null;
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, [onClose]);

  return (
    <div className={`hz-log-dim${open ? " open" : ""}`} aria-hidden={!open} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={sheet} className="hz-log" role="dialog" aria-modal="true" aria-label="Cambios" inert={!open}>
        <div ref={scroll} className="hz-log-scroll">
          <header className="hz-log-head"><b>Cambios</b><span className="hz-label">CAL35 · LOG</span></header>
          {failed ? <p className="hz-log-note">No se pudo cargar la lista.</p> : !entries ? <p className="hz-log-note">Cargando…</p> : entries.map((e, i) => {
            const on = !!shown[e.ver], can = e.said.length > 0;
            return (
              <article key={e.ver} className={`hz-rel${on ? " on" : ""}`}>
                <h3><span className="num">{e.ver}</span>{i === 0 && <span className="when">{e.date}</span>}</h3>
                <div className="fold" aria-hidden={!on}>
                  <div>
                    {e.said.map((q, k) => <p key={k} className="said"><b>{q.bug ? "Input · bug" : "Input"}</b>{q.text}</p>)}
                  </div>
                </div>
                {can ? (
                  <button type="button" className="line" aria-expanded={on} onClick={() => setShown((s) => ({ ...s, [e.ver]: !s[e.ver] }))}>
                    <b>Output</b>{e.claude.map(plain).join(" ")}
                  </button>
                ) : (
                  <p className="line">{e.claude.map(plain).join(" ")}</p>
                )}
              </article>
            );
          })}
        </div>
        <div className="hz-log-foot">
          <button type="button" className="hz-key hz-log-close" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
