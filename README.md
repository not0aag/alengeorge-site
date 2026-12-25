# Toronto, in letters

One summer day over Toronto from above Centre Island, drawn live in characters. It opens at 8 AM, runs through day and night in 74.5 seconds, and loops. Nothing is a converted photo or video: every building is painted in code, then set in letters.

One camera gives every size. Buildings stand at their real places with their real heights; [SIZES.md](SIZES.md) lists each one with its source.

- `src/camera.js`: the viewpoint and the buildings' places and heights
- `src/towers/`: the buildings, by neighbourhood
- `src/parts/`: the quay, the water, and the light that falls from one thing onto another
- `src/isle/`: the island in front: trees, grass, sand
- `src/lake/`: the two sailboats, their reflections and wakes
- `src/life/`: the street along the lake and a small plane
- `src/day/`: the clock, sun, sky, clouds, daytime look of the buildings, lights going on and off, stars and moon
- `src/screen.js`: letters and glow onto the canvas; `src/main.js`: the player

The lake is a small ray tracer: every frame each letter of water looks back up at the city as it stands, so a window that goes dark goes dark in the water too.

Open `index.html` through any static server.

## Using the film as a background

**Files:** `fonts/ibm-plex-mono-latin-600-normal.woff2` and everything in `src/`, about 470 KB in all, no libraries. Load the 43 scripts in the order of `index.html` (the same order is in `src/files.json`), then your own player in place of `src/main.js`. Copy the `@font-face` rule too. The only global name is `SKY`.

**A small player:**

```html
<canvas id="film"></canvas>
<script>
(async () => {
  await document.fonts.load('600 116px "IBM Plex Mono"');            // the letters are measured once, so the font must be there first
  const cv = document.getElementById('film'), from = SKY.secondOf(8); // 8 AM
  const S = SKY.build(innerWidth, innerHeight, Math.min(devicePixelRatio, 3)), G = SKY.screen(cv, S);
  let fps = 30, at = 0, last = 0;                                     // at: seconds of film shown
  const show = () => { S.hour = SKY.hourAt(from + at); SKY.frame(S, at); G.draw(1); };
  const tick = now => { requestAnimationFrame(tick); if (!fps || now - last < 1000 / fps - 2) return; at += Math.min(now - last, 1000 / fps + 70) / 1000; last = now; show(); };
  show(); requestAnimationFrame(tick);
  window.film = { rate: n => { fps = n; }, hour: h => { at = SKY.secondOf(h) - from; show(); } };
})();
</script>
```

- **Pause:** `film.rate(0)`. The last picture stays. `film.rate(30)` goes on from there, without a jump.
- **Lower frame rate:** `film.rate(10)`. The film keeps its speed and only draws fewer pictures. Under a blur 8 to 12 is likely enough; that is a guess, not tried.
- **One still:** `film.hour(20.75)`, or any hour from 0 to 24. Good for reduced motion.
- **Resize:** make a fresh canvas and call `build` and `screen` again, as `src/main.js` does. It also leaves a phone alone when only the address bar moves, draws the first pictures while the screen is still dark, and stops in a hidden tab. Keep those three.
- **Only one film a page.** The parts keep the last scene that was built.
- **Blur:** a live CSS `filter: blur()` is worked out again for every new picture, on a canvas of up to 1176 x 2532 pixels on a phone. Cheaper: pause, or lower the rate, before the blur comes in; or draw the film into a small canvas (a quarter of the width), blur that one and let CSS stretch it. Fade between the sharp canvas and the blurred one for the transition.

**Cost of one picture** (`node cost.js`, milliseconds, hours 5, 12:30, 19:20 and 1):

| Screen | Working it out | Putting it on the canvas |
|---|---|---|
| Phone 390 x 844, 3x (147 x 211 letters) | 6 to 10 | 35 to 42 |
| Phone, built at 1x (65 x 94, coarser) | 1 to 2 | 4 |
| Laptop 1440 x 900, 2x (412 x 164) | 7 to 16 | 57 to 72 |
| Laptop, 1x (288 x 113) | 4 to 10 | 15 to 23 |

The second column was measured without a graphics chip, so take it as the worst case. In a desktop test browser a 500 x 992 window ran at 30 frames a second and 1440 x 900 at 24 to 30, both at 1x; one laptop run fell to about 20 by day while the test machine was busy. No real phone has been tried yet: measure there before adding a blur. The first picture takes longest, about 0.3 to 0.6 s after the scripts are in.

The letter pass (shape-matched edge letters, ink divided by coverage, the two glows) and the water's light paths are learned from `canal.py` and `hanriver.py` by [@leo.code.art](https://leo-code-art.vercel.app), used and changed with credit as his headers allow. Font: IBM Plex Mono, SIL Open Font License.

Island shorelines and paths: OpenStreetMap contributors, ODbL.
