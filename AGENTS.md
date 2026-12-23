# ThreeJSASCIICoralReef Repository Instructions

## Scope

ThreeJSASCIICoralReef is a single static page, `index.html`, with no build step and no asset files. Node checks live in `checks/`, and the shared `threejs-sites` Worker answers `/api/visits` and holds the `DB` binding; `functions/api/visits.js` is the older Cloudflare Pages version of the visit counter, kept but not deployed. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version) and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- The simulation lives between `// SIM-START` and `// SIM-END`. It is plain JavaScript with no THREE or DOM use, so `checks/sim-check.mjs` can cut it out and run it. The Python terminal version (`PythonASCIICoralReefTerminal/coral_reef.py`) is a line-for-line port with the same constants, `rng`, `hash2`, `vnoise`, emitters, step order and order of random draws; keep the two in step.
- Flocking magnifies tiny differences, so everything that feeds back into the fish (steering, bounds, the turtle's path, drift) uses only `+ - * /` and `Math.sqrt`. Waves that feed back use `osc`, a sine-shaped curve built from two parabolas, not `Math.sin`. This keeps the two ports bit for bit the same. Do not add `Math.sin`, `Math.atan2`, `Math.pow` or `Math.exp` to that state; coral shapes and drawing code may use them, because nothing reads them back.
- The view is `WORLD_H` = 60 units tall with y up from the bottom edge; x runs across. Everything in `layout(W)` stands at a fraction of the view's width W (three reef mounds, two anemones at 0.3 W and 0.63 W, two bubble vents, seven kelp stalks, the sun at 0.32 W), so a resize that changes the aspect builds the reef again.
- The reef, back to front: open water lighter toward the wavy surface (`SURFACE` = 56.5) with slanting light rays, a hazy far reef wall with small far corals, sand with ripples and moving caustics, three rock mounds (`groundY`) and the near corals in four kinds: branching, brain, fan and tube. Far things fade toward `DEEP`. Kelp stalks sway with blades on alternate sides; sea grass grows on the open sand.
- Anemones: 30 tentacles each, with two clownfish circling above. A click within `HIDE_R` = 6 units of an anemone makes its clownfish hide for `HIDE_TIME` = 4 s while the tentacles close in.
- Schools (`SCHOOLS`): anthias (30, near), fusilier (40) and silver (46, far) flock as boids with `MAXV` = 7, `MINV` = 2.2, neighbour and separation radii `NEIGH2` = 30 and `SEP2` = 4.4. Each school swims toward a goal that changes every 6-14 s and is never inside the reef. Big fish (`BIG`: angel, parrot, tang, grouper) cruise at `CRUISE` = 3.2 to a new spot every 8-16 s. Schools steer clear of big fish and the turtle.
- A left click is `poke`: 14 bubbles burst out, the plankton within 8 units lights up, and either the clownfish hide (on an anemone) or every fish within `SCATTER_R` = 12 darts away, pushed by up to `SCATTER_PUSH` = 16 and scared (`fear` 1). Big fish in range swim off to a far spot.
- The turtle: the first comes after 12-20 s (`TURTLE_FIRST`), then every 40-60 s (`TURTLE_GAP`). It crosses at `TURTLE_V` = 3.4 units/s around `TURTLE_Y` = 33, from alternating sides, flippers stroking. `callTurtle` (T, or the panel button) sends it now unless it is already passing.
- Bubbles seep from the two vents every 0.12-0.8 s, wobble and rise to the surface; at most `MAX_BUBBLES` = 260.
- Light: `day` (default), `dusk` or `night` (`LIGHT` = tint r, g, b, light rays, night glow). The tint, rays and glow ease toward the new mode. At night the water is dark and the `N_PLANKTON` = 320 plankton glow where something moves: fish, the turtle, bubbles and clicks light them, and they fade at `GLOW_FADE` = 0.45 per second. Coral tips glow faintly too.
- Rendering is two passes, like the ASCII koi pond. Pass 1 draws into a render target with 2 texels per cell across and 3.5 down: the water shader (water, rays, surface, far reef, sand, caustics), then six point layers: 0 far corals, 1 kelp and far fish, 2 rocks and near corals, 3 anemones, clownfish, sea grass, near fish and the turtle, 4 bubbles and plankton (round), 5 additive glow. Layers 0 and 2 never move and are uploaded once per layout (`emitStatic`); the others every frame (`emitDynamic`). Layers 0-4 and the water are multiplied by the shared `uTint`; the glow is not. Every layer must fit its `LAYER_MAX` buffer; `sim-check` checks this. Pass 2 is the ASCII shader: glyph index `floor(clamp(pow(lum, 0.75) * 1.1, 0.0, 0.999) * uCount)` over ` .,:-~=+*vxo%#&W@`.
- The shaders are GLSL ES 3.00 (three.js r170 prepends `#version 300 es` to a `ShaderMaterial`). Do not name a variable `half` or another reserved word.
- Colour management is off before the first `THREE.Color`, and the output is linear, so shader colours are screen colours.
- Keys: `L` day / dusk / night, `T` call the turtle, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart. Keys and the panel (Light, Call the turtle, Cell size, Capture) change the same state and `syncPanel` copies it back. A focused panel button or slider keeps Space, Enter and the arrows for itself.
- URL option `light` (`day`, `dusk`, `night`) picks the starting light.
- The hamburger button opens and closes the settings with correct `aria-expanded`. Keep `[hidden] { display: none !important; }`, because `.panel` and `.nogl` set `display: grid`.
- `prefers-reduced-motion` starts paused. Clicks, keys and the panel still work.
- When WebGL is unavailable, the page shows the `#nogl` message instead of a blank screen.
- Keep the `window.__reef` test hook (`state`, `sim`, `setLight`, `poke`, `callTurtle`, `grid`, `drawAt`). `drawAt(t)` restarts the reef, runs it to t seconds in 1/30 s steps, pauses and draws that frame, because background tabs throttle `requestAnimationFrame`.
- The visit counter posts at most once per browser per day to `/api/visits` (site name `coralreef`, localStorage key `coralreef-visit-day`) and stays hidden when it cannot be reached or while recording.
- Change the look only when the project owner asks, one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/asciicoralreef-check.mjs && node --check /tmp/asciicoralreef-check.mjs
```

The Node checks live in `checks/`. Run everything below from `checks/`. First fetch the vendor file into `checks/vendor/` (ignored by Git):

```sh
curl --create-dirs -fsSLo vendor/three.module.js https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js
```

Then run each check and its control:

```sh
node sim-check.mjs      # exit 0: determinism, schools hold together, scatter, bubbles, turtle crossing, clownfish hide, light modes and plankton glow, drawing fits LAYER_MAX, status
node control-sim.mjs    # exit 1: same check with the scatter push removed, so a click scares the fish but never pushes them away
node api-check.mjs      # exit 0: import map pins three@0.170.0, vendor is r170, every THREE.* name the page uses exists in r170
node control-api.mjs    # exit 1: same check with a removed API (THREE.sRGBEncoding) added to the page
```

A shader or WebGL error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server -b 127.0.0.1`) and ask the owner to confirm the render. The bind address is not optional: without it `http.server` listens on every interface and serves the whole folder. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-05. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.
