// vvv without React: the same frame as <Vvv> (./Vvv.tsx), laid with plain DOM, for a page that isn't React or whose
// Claude artifact runs the same code (Beehive). Same rules: a fixed black ground 100lvh tall, the frame on it
// scrolling inside itself, clipped by radius and clip-path, the document locked so it never scrolls or bounces.
// Without this, a page that scrolls its document shows whatever is behind it in the bounce: white in the Claude
// app's artifact viewer (Marcos, 7 Dec, Beehive: "see the white bar on top when i scroll").
import { holdVvv, vvvClip, watchVvvCut, watchVvvInset } from "./measure";

export function mountVvv(
  host: HTMLElement,
  { fit = "short", radius = 28, gutter = 6, className = "" }: { fit?: "short" | "tall"; radius?: number; gutter?: number; className?: string } = {},
) {
  const tall = fit === "tall";
  const ground = document.createElement("div");
  ground.style.cssText = "position:fixed;left:0;right:0;top:0;height:100lvh;overflow:hidden;background:#000";
  const frame = document.createElement("div");
  frame.dataset.vvv = "";
  frame.className = className;
  frame.style.cssText =
    "position:absolute;left:0;right:0;margin:0 auto;overflow-y:auto;overscroll-behavior:contain;" +
    "-webkit-overflow-scrolling:touch;scrollbar-width:none;" +
    // vvt has no top curve: the phone's own corners round the top. The clip path too: Safari won't clip
    // composited children to a scroller's radius alone.
    `border-radius:${tall ? `0 0 ${radius}px ${radius}px` : `${radius}px`};` +
    `clip-path:${vvvClip(radius, tall)};transition:clip-path .12s linear`;
  ground.appendChild(frame);
  host.prepend(ground);

  const stop = watchVvvInset(gutter, (i) => {
    frame.style.top = `${tall ? 0 : i.top}px`;
    frame.style.bottom = `${i.bottom}px`;
    // vvt: the content (and every snap stop) starts below the status bar.
    frame.style.paddingTop = tall ? `${i.sat}px` : "";
    frame.style.scrollPaddingTop = tall ? `${i.sat}px` : "";
  });

  // a keyboard that slides the page: the frame stays whole, its top drawn again below what went out of sight
  const stopCut = watchVvvCut(frame, (cut) => (frame.style.clipPath = vvvClip(radius, tall, cut, gutter)));
  // a keyboard never moves or shrinks the frame (holdVvv): it goes over the frame's foot
  const stopHold = holdVvv(ground, (kb) => {
    ground.style.setProperty("--vvv-kb", `${kb}px`);
    frame.style.scrollPaddingBottom = kb ? `${kb + 24}px` : "";
  });

  const html = document.documentElement;
  const prev = [html.style.overflow, html.style.overscrollBehavior, document.body.style.overflow];
  html.style.overflow = "hidden";
  html.style.overscrollBehavior = "none";
  document.body.style.overflow = "hidden";

  return {
    frame,
    stop() {
      stop();
      stopCut();
      stopHold();
      [html.style.overflow, html.style.overscrollBehavior, document.body.style.overflow] = prev;
      ground.remove();
    },
  };
}
