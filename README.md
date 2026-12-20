# ThreeJSASCIICoralReef

**Live demo:** https://coralreef-three.sudarshantechlabs.com

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js r170](https://img.shields.io/badge/three.js-r170-black) ![WebGL](https://img.shields.io/badge/platform-WebGL-blue)

> A coral reef drawn in coloured ASCII letters, rendered live with three.js. Schools of fish flock over the corals, clownfish hide in their anemones, light ripples across the sand, and now and then a sea turtle swims by.

ThreeJSASCIICoralReef is a single-page WebGL piece. Sunlight slants down through the water and moving caustics play over the sand. Branching, brain, fan and tube corals grow on three rock mounds, kelp and sea grass sway, and bubbles seep up from the rocks. Three schools of fish flock as boids while a few larger fish cruise past. Click the water and the fish nearby scatter in a burst of bubbles; click an anemone and its clownfish dive in. Switch the light to dusk, or to night, when the water goes dark and the plankton glows wherever something moves. Every pixel on screen is a letter from a 17-step ASCII ramp.

## Screenshots

![ThreeJSASCIICoralReef screenshot 1](screenshots/screenshot-1.jpg)
![ThreeJSASCIICoralReef screenshot 2](screenshots/screenshot-2.jpg)
![ThreeJSASCIICoralReef screenshot 3](screenshots/screenshot-3.jpg)
![ThreeJSASCIICoralReef screenshot 4](screenshots/screenshot-4.jpg)
![ThreeJSASCIICoralReef screenshot 5](screenshots/screenshot-5.jpg)

## Overview

The water, the light rays, the far reef wall and the sand with its caustics are painted by one fragment shader into a small off-screen image with two by three and a half texels per character cell. The corals, rocks, kelp, anemones, fish, the turtle, bubbles and plankton are drawn over it as points in six layers. A full-screen shader then reads each cell's colour, picks a letter by its brightness and draws that letter in the cell's colour. Everything that moves comes from a seeded simulation in plain JavaScript, shared line for line with the terminal version, [PythonASCIICoralReefTerminal](https://github.com/SUDARSHANCHAUDHARI/PythonASCIICoralReefTerminal), so both show the same reef. There is no model, no texture file, no npm install and no build step.

## Features

- **Corals** in four kinds: branching corals that fork at random, round brain corals with winding grooves, lace fans and clusters of tube corals, in orange, purple, gold, blue, red and green. Smaller, hazier corals line the far reef wall.
- **Schools of fish**: anthias, fusiliers and silversides, 116 fish in three schools at different depths, flocking as boids. Each school keeps together, swims to a new spot every 6 to 14 seconds and stays clear of the reef, the surface, the big fish and the turtle.
- **Bigger fish**: an angelfish, a parrotfish, a tang and a grouper cruise from spot to spot.
- **Anemones with clownfish**: two anemones with swaying tentacles and a pair of clownfish each. Click an anemone and the clownfish hide while the tentacles close, then come back out after 4 seconds.
- **The sea turtle** swims across every 40 to 60 seconds, from alternating sides, its flippers stroking. **Call the turtle** (or `T`) brings it now.
- **Click the water** and every fish within reach darts away from the spot as a burst of bubbles rises.
- **Light**: day, dusk (warm and dimmer, softer rays) and night. At night the water goes dark and 320 plankton glow wherever something moves: fish, the turtle, bubbles and your clicks light them up. Coral tips glow faintly too.
- Light rays slanting down from the surface, moving caustics on the sand, a wavy surface, swaying kelp and sea grass, bubbles from the rocks, and blue haze that grows with distance.
- A status line such as `coral reef · day · 124 fish · 58 bubbles · turtle in 12 s`.
- A cell size slider from 4 to 10 pixels: small cells give fine detail, big cells give chunky letters.
- **Screenshot** saves a PNG; **Record** saves a video (MP4 where the browser supports it, otherwise WebM).
- A hamburger button opens the settings: **Light**, **Call the turtle**, **Cell size** and **Capture**.
- Keyboard shortcuts: `L` day / dusk / night, `T` call the turtle, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart.
- URL option: `?light=night` (or `day`, `dusk`).
- Reduced-motion support: with `prefers-reduced-motion`, the reef starts paused. Clicks, keys and the panel still work.
- A plain message instead of a blank screen when WebGL is not available.

## Usage

Open the page through any static file server:

```sh
git clone https://github.com/SUDARSHANCHAUDHARI/ThreeJSASCIICoralReef.git
cd ThreeJSASCIICoralReef
python3 -m http.server -b 127.0.0.1 8080
# open http://127.0.0.1:8080
```

Requirements: a current browser with WebGL 2 and an internet connection. three.js and the fonts load from a CDN.

## How It Works

- **Two passes.** The reef renders into an off-screen target with 2 texels per character cell across and 3.5 down, so a texel is square on screen and round bubbles stay round. A full-screen shader samples each cell, takes its brightest colour channel as brightness and picks glyph `floor(clamp(lum^0.75 × 1.1, 0, 0.999) × 17)` from the ramp ` .,:-~=+*vxo%#&W@`. The letter comes from a glyph atlas drawn on a 2D canvas and is tinted with the cell's colour.
- **The water.** The view is 60 units tall and every part of the reef stands at a fraction of its width. The shader paints the water lighter toward the surface, slanting rays of light that drift and fade with depth, the wavy underside of the surface, the hazy far reef wall, and the sand with ripples and a moving net of caustic light. Everything far fades toward the same deep blue.
- **Six point layers.** Back to front: far corals, kelp and far fish, rocks and near corals, anemones with clownfish, sea grass, near fish and the turtle, bubbles and plankton, and a soft additive glow. The corals and rocks never move, so they are uploaded once; the rest is rebuilt every frame. The light mode tints the water and the first five layers; the glow is added on top untinted, so at night it shines.
- **Flocking.** Each fish steers toward the middle and heading of its neighbours, away from fish too close, toward its school's goal, and away from the rocks, the surface, the edges, the big fish and the turtle. Speed stays between 2.2 and 7 units a second, except right after a click.
- **Same reef in both versions.** Flocking magnifies the smallest rounding difference, so every number that feeds back into the fish is worked out with only adding, multiplying, dividing and square roots. Even the swaying uses a sine-shaped curve built from two parabolas. That keeps the browser and the terminal version identical, step for step.
- **Colour.** three.js colour management is off and the output is linear, so the colours in the code reach the screen unchanged.
- **Same reef every time.** All placement and every random choice use a seeded generator (mulberry32), so the corals, the fish and the timings start the same on every load.

## Tech Stack

- [three.js](https://threejs.org/) r170, loaded as ES modules from jsDelivr through an import map
- WebGL 2 and GLSL ES 3.00
- `MediaRecorder` for video capture
- HTML and CSS, no framework and no build step
- Fonts: Chakra Petch and IBM Plex Mono from Google Fonts
- Node checks: three.js r170 (MIT), fetched into `checks/vendor/` and not committed

## Deployment

Served by the shared **threejs-sites** Cloudflare Worker at
**https://coralreef-three.sudarshantechlabs.com**. A push to `main` does not deploy: after a change, redeploy from the `stl-edge` repo.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty, there is no build) |
| Build output directory | `/` |

`_headers` adds the security headers. There is no `_redirects`: it is one page with no routes.

**Visit counter.** `functions/api/visits.js` is a Cloudflare Pages Function at `/api/visits` (GET reads, POST adds one). The page counts one visit per browser per day and shows the total in the top-left corner; while a recording is running the `● REC` line shares that corner. The count is stored in the shared D1 database `sudarshantechlabs-visits`, bound to the Pages project as `DB`, in the row `coralreef`; the table creates itself. Without the binding, or on a local server, the counter simply stays hidden.

## License

MIT © 2026 Sudarshan Kishor Chaudhari (SudarshanTechLabs) — see [LICENSE](LICENSE).

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
