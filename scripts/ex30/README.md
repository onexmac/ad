# EX30: how the body is traced

The car in `lib/ex30/model` is not modelled by eye. Its lines are measured on photographs whose cameras have been
solved, so a pixel can be read as millimetres on the car.

## The car's frame

Millimetres. `x` runs back from the front axle, `y` to the car's right, `z` up from the ground. Volvo's published
figures fix the box: 4233 long, 1836 wide (2032 with mirrors), 1549 high, 2650 between the axles, tracks 1590 / 1595.

## Solving a photograph's camera

`cam.py` is a pinhole camera in that frame (`Cam`: position, yaw, pitch, roll, focal length in pixels) with a small
Nelder-Mead fitter. A camera is solved from what is known on the car:

- **A square side view** (`cams/heico-side.json`): the two hubs and the two tyres' contact points, 2650 apart.
- **Three-quarter views** (`cams/dubai-front34.json`, `cams/dubai-rear34.json`): the bright edge of each wheel's rim,
  found as an ellipse (`ring.py`, `fitrings.py`), fitted as a circle of radius about 258 mm at hub height 340 on each
  axle. The roof line and the tailgate lettering were added as weak constraints where the rims alone left the
  height loose. Heights read from these are good to about ±2 to 3 cm.

## Reading and checking

- `mmgrid.py` draws a grid in car millimetres on a plane of the car (y = const for a flank) over a crop of the
  photograph: the profile, glass, doors and arches were read off these.
- `grid.py` draws a plain pixel grid, for tracing an outline in the photograph's own pixels.
- `overlay.py` and `edge.py` lay the model's edges, rendered from a solved camera, over the photograph.
- `vcam.mjs`, `cmp.py` and `crop.py` render the real viewer from a photograph's solved camera, lit like the
  photograph (`--sky=bearing,height` of the sun), and set it beside the photograph: whole, or a crop of both.
  `serve.mjs` (run from the repository's root) serves the page they open, `view.html`.

**A matching outline is not a matching body.** 0.1.0 was checked only by laying its outline over photographs, and
shipped a body that was "not even close" inside that outline. Every change to the body is now looked at shaded,
beside the photograph, from the photograph's own camera (`cmp.py`, `crop.py`), and in Onyx Black under the app's
own studio, before it ships.

## Tracing on the photograph itself

The nose and the tail are not traced in the car's millimetres at all. Their outlines (lamps, the black frame round
the shield, the bumpers' black, the tail's panel and lines, the tailgate's cut) are traced on the two three-quarter
photographs in pixels, and `lib/ex30/model/photo.js` holds those photographs' cameras: a region is "what that camera
sees inside this outline", and a line or a lamp's bar is cast from its pixels onto the skin. From those cameras the
model's graphics fall on the photographs' by construction; from elsewhere they are as right as the skin under them.
Both photographs show the car's right side; the left is its mirror image.

## The photographs

From Wikimedia Commons, category *Volvo EX30* (not committed here: each keeps its own licence and author):

- side, square on: *Heico EX30, EMS 2024, Essen (P1031597).jpg*. A tuned car on lowered suspension and 20-inch
  wheels: its body lines are stock, its ride height is not.
- three-quarters, stock: *Volvo EX30 Plus – f 08032025.jpg* and *Volvo EX30 Plus – h 08032025.jpg*
- front and rear, square on: *Volvo EX30 Ultra SEA Crystal White (4).jpg* and *(6).jpg*
- the 19-inch wheel: *Volvo EX30 Ultra SEA Crystal White (22).jpg* and *(23).jpg*

The scripts expect them as `ref/hi/NNN.jpg` (or wherever `EX30_REF` points), 1920 px wide.
