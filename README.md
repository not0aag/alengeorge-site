# Toronto, in letters

A summer night over Toronto from above Centre Island, drawn live in characters. Nothing is a converted photo or video: every building is painted in code, then set in letters.

One camera gives every size. Buildings stand at their real places with their real heights; [SIZES.md](SIZES.md) lists each one with its source.

- `src/camera.js`: the viewpoint and the buildings' places and heights
- `src/towers/`: the buildings, by neighbourhood
- `src/parts/`: the quay, the islands, the water, and the light that falls from one thing onto another
- `src/life/`: what moves: rooms, streetcars, the ferry, people, the wheel

The lake is a small ray tracer: every frame each letter of water looks back up at the city as it stands, so a window that goes dark goes dark in the water too.

Open `index.html` through any static server.

The letter pass (shape-matched edge letters, ink divided by coverage, the two glows) and the water's light paths are learned from `canal.py` and `hanriver.py` by [@leo.code.art](https://leo-code-art.vercel.app), used and changed with credit as his headers allow. Font: IBM Plex Mono, SIL Open Font License.

Island shorelines and paths: OpenStreetMap contributors, ODbL.
