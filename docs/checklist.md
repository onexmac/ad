# Checklist: before anything else, and before Marcos sees a build

Marcos, 18 Dec (dogma), after Cal35 eva01 broke rules that were written down:
"Can the Eva system make you check that before anything else?" It can, with gates
Claude Code runs itself (`scripts/eva/gate.mjs`, put in place by
`scripts/eva/install-hooks.mjs`):

- **Read gate.** App code (`app/`, `components/`, `lib/`, `scripts/`, `public/`)
  can't be written, by an edit or a shell command, until this file has been read
  in the session.
- **Publish gate.** An app's artifact can't go out until that exact file has
  passed `node scripts/eva/preflight.mjs <slug> <artifact.html>`.

**(script)** lines are checked by preflight. **(eye)** lines are Claude's: after
preflight passes, answer each in the message, one line each, before publishing.
A line that doesn't apply says so. The detail behind every line is in
`CLAUDE.md` and `docs/ux-playbook.md`.

## Before the first edit
1. (eye) New app, or new to this session: `docs/ux-playbook.md` read, at least
   Principles and Don'ts.
2. (eye) Mode and fit asked: dummy or unison, vvs or vvt.

## Corners
3. (script) harmonics on every nested corner, in every state. An app with
   menus, sheets or edits keeps `scripts/harmonics/states/<slug>.mjs` to drive
   them; without it only the first screen is checked.
4. (eye) No ring or shadow clipped by an `overflow: hidden` ancestor (3× crop).

## Touch
5. (eye) Taps act on the native click, never on pointerup: a touch that only
   stops a scroll starts nothing.
6. (script) Haptics through `lib/histok/haptic.ts`, never `navigator.vibrate`.
7. (eye) Every overlay closes by pull-down and right swipe; a scrolling one
   also by a push past its end.
8. (eye) A tap that dismisses only dismisses. The click that ends a long press
   does nothing.

## Motion
9. (eye) Anything that changes place or size moves on a spring
   (`lib/histok/springs.ts`), never a CSS timeline.
10. (eye) One thing, one element: nothing faked with a second copy laid over it.
11. (eye) Zero jerks: nothing jumps; the element at the middle of the screen
    holds still.
12. (eye) What flies (a picture, a dragged number, an arrow) passes under chrome,
    never over it.
13. (eye) Both ways: a correction to a motion applies to the way back.

## Canvas (things placed freely: Cal35)
14. (eye) Places, not coordinates: things sit on a grid and never overlap. One
    that grows pushes its neighbour on; one let go takes the nearest free place,
    on a spring.
15. (eye) One focus: one caret on screen, ever. An empty thing that loses focus
    goes.

## Look
16. (script) Icons are hairlines with square caps and mitred joins.
17. (script) No colours in code: tokens in the app's stylesheet.
18. (eye) No characters iOS turns into emoji (↘ ← →): drawn as SVG.
19. (eye) LCL: every odd shape, and every shape inside another, centred by
    volume (ink and the space around it), not by its box (`lib/lcl.ts`).
20. (eye) Wherever a scroll meets chrome on its own ground (a fixed bar, a
    footer), a line marks the cut.
21. (script) Strips: whatever scrolls sideways runs to the edges of the surface
    that clips it (card, frame, screen), its first item on the gutter by
    padding inside the scroller. That edge is the only cut: never a strip
    boxed in mid-layout, cut by a line, a fade or a mask.
22. (eye) The vvv fit as chosen; a keyboard never moves the frame.

## Release
23. (script) A live app (in `lib/apps.json`) keeps `CHANGELOG.md` and shows its
    version.
24. (eye) Tested in Chromium only? Say what still needs a real phone.
25. (eye) Motion changed? Checked frame by frame in a recording.
