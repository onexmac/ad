/*
 * Where the issue scrolls. The magazine lives in a vvt frame
 * (components/updatr/Frame.tsx): the document never moves and the frame
 * scrolls inside itself. The older layouts (the grid and the index) still
 * scroll the window. Everything that reads or moves the issue's scroll goes
 * through here, so it works in both (as Puncheo's lib/puncheo/scroller.ts).
 */

/** The frame's scroller, attached by the frame itself (null when there is none). */
export const frameRef: { current: HTMLDivElement | null } = { current: null };

const frame = () => frameRef.current;

/** What scrolls: the frame, or the window. For scroll listeners. */
export const scrollTarget = (): HTMLElement | Window => frame() ?? window;

/** The element scroll snapping sits on: the frame, or the document. */
export const snapRoot = (): HTMLElement => frame() ?? document.documentElement;

export const scrollTop = () => {
  const f = frame();
  return f ? f.scrollTop : window.scrollY;
};

/** How far it can scroll. */
export const scrollMax = () => {
  const f = frame();
  return f ? Math.max(0, f.scrollHeight - f.clientHeight) : Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
};

export const scrollToY = (top: number) => (frame() ?? window).scrollTo({ top: Math.max(0, top), left: 0, behavior: "instant" });

/** The part of the screen the issue shows through: the frame's box, or the window. */
export function viewRect() {
  const f = frame();
  if (!f) return { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
  const r = f.getBoundingClientRect();
  return { x: r.left, y: r.top, w: f.clientWidth, h: f.clientHeight };
}

export const viewTop = () => viewRect().y;
export const viewHeight = () => viewRect().h;

/** An element's top in the scrolled content. */
export const contentY = (el: Element) => el.getBoundingClientRect().top - viewTop() + scrollTop();

/*
 * The scroll lock, for an open article or a screen over the issue. Counted,
 * so two of them don't release each other's. It stops the frame (or, without
 * one, the body); the document behind a frame is locked anyway.
 */
let locks = 0;
function applyLock() {
  const on = locks > 0;
  const f = frame();
  if (f) f.style.overflowY = on ? "hidden" : "";
  else document.body.style.overflow = on ? "hidden" : "";
}

/** Lock the issue's scroll; call what it returns to let go (once). */
export function lockScroll(): () => void {
  locks++;
  applyLock();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    locks = Math.max(0, locks - 1);
    applyLock();
  };
}

export const scrollLocked = () => locks > 0;
