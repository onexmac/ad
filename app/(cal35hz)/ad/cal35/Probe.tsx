"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Vvt } from "@/components/vvv/Vvv";
import { harmonics } from "@/lib/harmonics";
import { haptic } from "@/lib/histok/haptic";
import { Changes } from "./Changes";

/**
 * Cal35 · 120 Hz: a probe, before Cal35 itself moves here. It measures what an iPhone gives a web page, wherever it
 * runs (Safari, the app on the home screen, the Claude app's artifact viewer):
 *
 *   01 rAF         frames JavaScript gets per second (requestAnimationFrame), the rate every drag runs at.
 *   02 compositor  the same motion handed to the compositor (WAAPI): no number from JavaScript can see it, so it
 *                  runs beside the rAF bar, the same speed and the same phase, for the eye (or a slow-motion video).
 *   03 touch       pointer events per second under a finger, and the samples they carry (getCoalescedEvents).
 *   04 scroll      scroll events per second during a native scroll: the page's rendering rate while scrolling.
 *
 * Nothing here renders React per frame: the readouts are written to the DOM four times a second, the bars by
 * transform. Every result also goes where Claude can read it: in an artifact, to the artifact's database
 * (`probe/<visit>`); on the portal, to /ad/cal35/results (results/route.ts).
 */

/** The frame (vvt: bottom corners only), the gutter, a panel's radius: harmonics solved for the outer (22 + 6). */
const FRAME = 28;
const GUTTER = 6;
const PANEL = FRAME - GUTTER;
/** What sits 16 px inside a panel (tracks, the pad, the strip, keys): drawn from the panel's curve. */
const INSET = 16;
const INNER = harmonics(PANEL, INSET, 10);
/** A bar inside its track, 4 px in. */
const BAR = harmonics(INNER, 4, 6);
/** The version, 6 px from the last panel's bottom-right corner. */
const VER = harmonics(PANEL, 6, 8);

/** The bars sweep back and forth at a constant speed: judder shows best on steady motion the eye can follow. */
const SPEED = 420; // px per second

type Db = { doc: (p: string) => { set: (v: unknown) => Promise<unknown> } } | null;
type Res = { place: string; raf: number; rafMs: number; touch: number; samples: number; scroll: number };

const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[s.length >> 1];
};
const gaps = (t: number[]) => t.slice(1).map((v, i) => v - t[i]).filter((d) => d > 0.5 && d < 100);
const hzOf = (t: number[]) => {
  const m = median(gaps(t));
  return m ? Math.round(1000 / m) : 0;
};

/** Where the page runs: the label shown at the top and kept with the results. */
function where(artifact: boolean): string {
  if (artifact) return "Claude · artifact";
  let framed = false;
  try { framed = window.self !== window.top; } catch { framed = true; }
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const standalone = (navigator as { standalone?: boolean }).standalone === true || matchMedia("(display-mode: standalone)").matches;
  if (framed) return "Embebida";
  if (standalone) return "App en inicio";
  if (ios && /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)) return "Safari";
  if (ios) return "WebView en iOS";
  return "Otro browser";
}

export function Probe({ version, artifact = false }: { version: string; artifact?: boolean }) {
  const [log, setLog] = useState(false);
  const close = useCallback(() => setLog(false), []);

  const place = useRef<HTMLSpanElement>(null);
  const device = useRef<HTMLSpanElement>(null);
  const rafHz = useRef<HTMLElement>(null);
  const rafMs = useRef<HTMLParagraphElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const barJs = useRef<HTMLElement>(null);
  const barCo = useRef<HTMLElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLElement>(null);
  const touchHz = useRef<HTMLElement>(null);
  const touchCo = useRef<HTMLParagraphElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const scrollHz = useRef<HTMLElement>(null);
  const summary = useRef<HTMLParagraphElement>(null);
  const copyKey = useRef<HTMLButtonElement>(null);
  const res = useRef<Res>({ place: "", raf: 0, rafMs: 0, touch: 0, samples: 0, scroll: 0 });

  const line = useCallback(() => {
    const r = res.current;
    const scr = typeof window !== "undefined" ? `${screen.width}×${screen.height}@${devicePixelRatio}` : "";
    return `Cal35 120 Hz v${version} · ${r.place} · rAF ${r.raf || "—"} Hz (${r.rafMs || "—"} ms) · toque ${r.touch || "—"} Hz, ${r.samples || "—"} muestras/s · scroll ${r.scroll || "—"} Hz · ${scr}`;
  }, [version]);

  const copy = useCallback(() => {
    const text = line();
    const done = () => {
      haptic.complete();
      const k = copyKey.current;
      if (!k) return;
      k.textContent = "Copiado";
      window.setTimeout(() => { k.textContent = "Copiar resultado"; }, 1600);
    };
    navigator.clipboard?.writeText(text).then(done, () => {});
  }, [line]);

  useEffect(() => {
    const r = res.current;
    r.place = where(artifact);
    if (place.current) place.current.textContent = r.place;
    if (device.current) device.current.textContent = `${screen.width}×${screen.height} · ${devicePixelRatio}×`;

    // ---- the database, in an artifact: one doc per visit, written a beat after anything changes
    let db: Db = null;
    let wrote = "";
    let saveT = 0;
    const sid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const c = (window as unknown as { claude?: { use: (n: string) => Promise<Db> } }).claude;
    c?.use("db").then((d) => { db = d; }).catch(() => {});
    // throttled, not debounced: the readout asks every 250 ms, and a debounce would never land
    const save = () => {
      if (saveT) return;
      saveT = window.setTimeout(() => {
        saveT = 0;
        const text = line();
        if (summary.current) summary.current.textContent = text;
        if (text === wrote) return;
        const rep = { ...res.current, line: text, ua: navigator.userAgent, w: screen.width, h: screen.height, dpr: devicePixelRatio };
        if (artifact) {
          // the artifact's database, once it answers
          if (!db) return;
          db.doc(`probe/${sid}`).set({ ...rep, at: Date.now() }).catch(() => {});
        } else {
          // the portal's: /ad/cal35/results (results/route.ts)
          fetch("/ad/cal35/results", { method: "POST", body: JSON.stringify({ ...rep, sid, v: version }), keepalive: true }).catch(() => {});
        }
        wrote = text;
      }, 1200);
    };

    // ---- 01 + 02: the two bars, the same sweep from the same start; rAF writes one, the compositor runs the other
    const t0 = performance.now();
    let span = 0;
    let anim: Animation | null = null;
    const period = () => (span / SPEED) * 1000;
    const measure = () => {
      const t = track.current, b = barJs.current;
      if (!t || !b) return;
      span = Math.max(0, t.clientWidth - b.offsetWidth - 8);
      anim?.cancel();
      const co = barCo.current;
      if (co && span > 0 && typeof co.animate === "function") {
        anim = co.animate([{ transform: "translateX(0px)" }, { transform: `translateX(${span}px)` }], {
          duration: period(), iterations: Infinity, direction: "alternate", easing: "linear",
        });
        anim.startTime = t0; // the document timeline and performance.now() share an origin: the bars move in phase
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);

    const stamps: number[] = [];
    let raf = 0;
    const frame = (now: number) => {
      stamps.push(now);
      if (stamps.length > 121) stamps.shift();
      const p = period();
      if (p > 0 && barJs.current) {
        const u = ((now - t0) / p) % 2;
        barJs.current.style.transform = `translateX(${(u < 1 ? u : 2 - u) * span}px)`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // the readouts, four times a second
    const tick = window.setInterval(() => {
      const g = gaps(stamps);
      if (g.length < 20) return;
      const m = median(g);
      r.raf = Math.round(1000 / m);
      r.rafMs = Math.round(m * 10) / 10;
      if (rafHz.current) rafHz.current.textContent = String(r.raf);
      if (rafMs.current) rafMs.current.textContent = `${r.rafMs} ms por cuadro`;
      save();
    }, 250);

    // ---- 03: pointer events under a finger, and the samples each carries
    const pd = pad.current;
    let gesture: { id: number; t: number[]; n: number } | null = null;
    const down = (e: PointerEvent) => {
      gesture = { id: e.pointerId, t: [e.timeStamp], n: 1 };
      pd?.setPointerCapture(e.pointerId);
      place_(e);
    };
    const place_ = (e: PointerEvent) => {
      if (!pd || !dot.current) return;
      const b = pd.getBoundingClientRect();
      dot.current.style.transform = `translate(${e.clientX - b.left}px, ${e.clientY - b.top}px)`;
      dot.current.style.opacity = "1";
    };
    const move = (e: PointerEvent) => {
      if (!gesture || e.pointerId !== gesture.id) return;
      gesture.t.push(e.timeStamp);
      gesture.n += e.getCoalescedEvents?.().length || 1;
      place_(e);
    };
    const up = (e: PointerEvent) => {
      if (!gesture || e.pointerId !== gesture.id) return;
      const g = gesture;
      gesture = null;
      if (dot.current) dot.current.style.opacity = "0";
      if (g.t.length < 12) return;
      const secs = (g.t[g.t.length - 1] - g.t[0]) / 1000;
      r.touch = hzOf(g.t);
      r.samples = secs > 0 ? Math.round(g.n / secs) : 0;
      if (touchHz.current) touchHz.current.textContent = String(r.touch);
      if (touchCo.current) touchCo.current.textContent = `${r.samples} muestras por segundo`;
      save();
    };
    pd?.addEventListener("pointerdown", down);
    pd?.addEventListener("pointermove", move);
    pd?.addEventListener("pointerup", up);
    pd?.addEventListener("pointercancel", up);

    // ---- 04: scroll events during a native scroll, counted until it rests
    const st = strip.current;
    let scrolls: number[] = [];
    let restT = 0;
    const onScroll = (e: Event) => {
      scrolls.push(e.timeStamp);
      window.clearTimeout(restT);
      restT = window.setTimeout(() => {
        if (scrolls.length >= 12) {
          r.scroll = hzOf(scrolls);
          if (scrollHz.current) scrollHz.current.textContent = String(r.scroll);
          save();
        }
        scrolls = [];
      }, 180);
    };
    st?.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(tick);
      window.clearTimeout(saveT);
      window.clearTimeout(restT);
      ro.disconnect();
      anim?.cancel();
      pd?.removeEventListener("pointerdown", down);
      pd?.removeEventListener("pointermove", move);
      pd?.removeEventListener("pointerup", up);
      pd?.removeEventListener("pointercancel", up);
      st?.removeEventListener("scroll", onScroll);
    };
  }, [artifact, line, version]);

  const radii = { "--inner": `${INNER}px`, "--bar": `${BAR}px`, "--ver": `${VER}px` } as React.CSSProperties;

  return (
    <Vvt radius={FRAME} gutter={GUTTER} maxWidth={520} className="hz-deck">
      <main className="hz-main" style={radii}>
        <section className="hz-panel hz-top">
          <header className="hz-head"><span className="hz-label">Cal35 · prueba</span><span className="hz-label" ref={device}>—</span></header>
          <h1 className="hz-title">120 Hz</h1>
          <p className="hz-where"><span className="hz-label">Corriendo en</span><span ref={place}>—</span></p>
        </section>

        <section className="hz-panel">
          <header className="hz-head"><span className="hz-label">01 · rAF</span><span className="hz-label">JS por cuadro</span></header>
          <p className="hz-big"><b ref={rafHz}>—</b><span>Hz</span></p>
          <p className="hz-sub" ref={rafMs}>midiendo…</p>
          <div className="hz-tracks" ref={track}>
            <span className="hz-label">rAF</span>
            <div className="hz-track"><i className="hz-bar" ref={barJs} /></div>
            <span className="hz-label">02 · compositor</span>
            <div className="hz-track"><i className="hz-bar" ref={barCo} /></div>
          </div>
          <p className="hz-note">Misma velocidad, misma fase. Si la de abajo se ve más lisa, el compositor va a más cuadros que JavaScript. Con un video en cámara lenta se cuentan los saltos.</p>
        </section>

        <section className="hz-panel">
          <header className="hz-head"><span className="hz-label">03 · toque</span><span className="hz-label">eventos del dedo</span></header>
          <p className="hz-big"><b ref={touchHz}>—</b><span>Hz</span></p>
          <p className="hz-sub" ref={touchCo}>arrastrá el dedo en el cuadro</p>
          <div className="hz-pad" ref={pad}><i className="hz-dot" ref={dot} /></div>
        </section>

        <section className="hz-panel">
          <header className="hz-head"><span className="hz-label">04 · scroll</span><span className="hz-label">scroll nativo</span></header>
          <p className="hz-big"><b ref={scrollHz}>—</b><span>Hz</span></p>
          <p className="hz-sub">deslizá la regla de lado</p>
          <div className="hz-strip" ref={strip}><div className="hz-ruler" /></div>
        </section>

        <section className="hz-panel hz-end">
          <header className="hz-head"><span className="hz-label">Resultado</span></header>
          <p className="hz-summary" ref={summary}>Corré las cuatro pruebas.</p>
          <button type="button" className="hz-key" ref={copyKey} onClick={copy}>Copiar resultado</button>
          <p className="hz-note">60 es el tope de Safari por defecto; 120 es ProMotion. Para probar 120 en Safari: Ajustes › Apps › Safari › Avanzado › Feature Flags › apagá “Prefer Page Rendering Updates near 60fps” y cerrá Safari.</p>
          {version && (
            <button type="button" className="hz-ver" onClick={() => setLog(true)} aria-label={`Versión ${version}: lista de cambios`}>
              VER <b>{version}</b>
            </button>
          )}
        </section>
      </main>
      <Changes open={log} onClose={close} />
    </Vvt>
  );
}
