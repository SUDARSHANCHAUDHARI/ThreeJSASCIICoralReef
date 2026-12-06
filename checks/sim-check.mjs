// Known-answer check for the coral reef simulation in ../index.html. It cuts the block between `// SIM-START` and
// `// SIM-END` out of the page itself, so it tests the code the page runs. Hand-worked answers:
// 1. rng(1) is deterministic and stays in 0..1; two reefs built from the same seed are identical after 20 s.
// 2. Schools: left alone for a minute, every school holds together (sampled each second, its mean distance to its
//    middle is under 8 units at least 3/4 of the time and under 6 at the median; a big fish or the turtle passing
//    through may split it for a moment), no two fish sit on top of each other (mean nearest neighbour over 0.6),
//    every fish stays in the water above the reef and inside the view, and no fish swims faster than MAXV or slower
//    than MINV.
// 3. Scatter: a click in a school sends every fish within SCATTER_R off faster than MAXV, scared (fear 1). A second
//    later they are on average more than 3 units further from the click than the same fish in an untouched twin.
// 4. Bubbles: the vents release bubbles within 2 s; a click adds 14 more; every bubble rises on every step, none is
//    left above the surface, there are never more than MAX_BUBBLES, and 20 s later the click's bubbles are gone.
// 5. The turtle: the first one is due in 12-20 s. Called, it sets off at once from the left, swims steadily right,
//    is "already here" while it swims, is gone after crossing ((W + 24) / TURTLE_V s) and the next is due in 40-60 s.
// 6. Anemones: a click on one makes its clownfish hide (circle under 0.6 units within 1 s); after HIDE_TIME they come
//    out again (over 2 units). Light: night darkens the tint below 0.5 and brings the night glow over 0.95 within
//    10 s; at night a click lights the plankton around it (more glow points); in the day the plankton never glows;
//    an unknown mode is ignored.
// 7. Drawing: static and moving points are finite, have a size, and every layer fits the page's LAYER_MAX buffers
//    for a 16:9 and a very wide view; the status line reads like "coral reef · day · 124 fish · N bubbles · turtle in N s".
// Usage: node sim-check.mjs           (checks the page)
//        control: node control-sim.mjs (same check with the scatter push removed, so a click never moves a fish; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const page = () => readFileSync(here('../index.html'), 'utf8');
export const pageSim = () => {
  const m = page().match(/\/\/ SIM-START[\s\S]*?\/\/ SIM-END/);
  assert.ok(m, 'SIM-START ... SIM-END block not found in index.html');
  return m[0];
};
const layerMax = () => {
  const m = page().match(/const LAYER_MAX = \[([\d,\s]+)\]/);
  assert.ok(m, 'LAYER_MAX not found in index.html');
  return m[1].split(',').map(Number);
};

const NAMES = ['rng', 'makeSim', 'stepSim', 'poke', 'callTurtle', 'setLight', 'emitStatic', 'emitDynamic', 'statusText',
               'groundY', 'SURFACE', 'MAXV', 'MINV', 'SCATTER_R', 'MAX_BUBBLES', 'TURTLE_V', 'HIDE_TIME', 'WORLD_H'];
const load = (code) => new Function(`${code}\nreturn { ${NAMES.join(', ')} };`)();
const run = (S, sim, seconds, each) => {
  for (let i = 0; i < Math.round(seconds * 30); i++) { S.stepSim(sim, 1 / 30); if (each) each(sim); }
};
const ASPECT = 16 / 9;
const allFish = (sim) => sim.schools.flatMap((s) => s.fish);

export function check(code) {
  const S = load(code);

  // 1. determinism
  const r1 = S.rng(1), r2 = S.rng(1);
  for (let i = 0; i < 1000; i++) { const v = r1(); assert.ok(v >= 0 && v < 1, `rng value ${v} outside 0..1`); assert.equal(v, r2()); }
  const d1 = S.makeSim(ASPECT, 3), d2 = S.makeSim(ASPECT, 3);
  run(S, d1, 5); run(S, d2, 5);
  S.poke(d1, d1.schools[1].cx, d1.schools[1].cy); S.poke(d2, d2.schools[1].cx, d2.schools[1].cy);
  run(S, d1, 15); run(S, d2, 15);
  const snap = (d) => [allFish(d), d.big, d.turtle, d.bubbles, d.plankton, d.anemones, d.tint, d.rays, d.night];
  assert.deepEqual(snap(d1), snap(d2), 'same seed gave different reefs');

  // 2. schools
  const s2 = S.makeSim(ASPECT, 1);
  let fastest = 0, slowest = Infinity, step = 0;
  const spreads = s2.schools.map(() => []);
  const spreadOf = (s) => s.fish.reduce((m, a) => m + Math.hypot(a.x - s.cx, a.y - s.cy), 0) / s.fish.length;
  run(S, s2, 60, (sim) => {
    if (++step % 30 === 0) sim.schools.forEach((s, i) => spreads[i].push(spreadOf(s)));
    for (const a of allFish(sim)) {
      const sp = Math.hypot(a.vx, a.vy);
      fastest = Math.max(fastest, sp); slowest = Math.min(slowest, sp);
      assert.ok(a.x > -3 && a.x < sim.Wu + 3, `a fish left the view at x ${a.x.toFixed(2)}`);
      assert.ok(a.y > S.groundY(sim.L, a.x) - 1.5 && a.y < S.SURFACE, `a fish left the water at ${a.x.toFixed(2)}, ${a.y.toFixed(2)}`);
    }
  });
  assert.ok(fastest <= S.MAXV + 1e-9, `a calm fish swam at ${fastest.toFixed(3)}, over MAXV`);
  assert.ok(slowest >= S.MINV - 1e-9, `a fish slowed to ${slowest.toFixed(3)}, under MINV`);
  for (const [i, s] of s2.schools.entries()) {
    const sp = spreads[i].slice().sort((a, b) => a - b), together = sp.filter((v) => v < 8).length / sp.length;
    assert.ok(together >= 0.75, `the ${s.kind} school was together only ${(together * 100).toFixed(0)}% of the minute`);
    assert.ok(sp[sp.length >> 1] < 6, `the ${s.kind} school's median spread is ${sp[sp.length >> 1].toFixed(2)}`);
    const nn = s.fish.reduce((m, a) => m + Math.min(...s.fish.filter((b) => b !== a).map((b) => Math.hypot(a.x - b.x, a.y - b.y))), 0) / s.fish.length;
    assert.ok(nn > 0.6, `the ${s.kind} fish crowd on top of each other (nearest neighbour ${nn.toFixed(2)})`);
  }

  // 3. scatter
  const A = S.makeSim(ASPECT, 1), B = S.makeSim(ASPECT, 1);
  run(S, A, 10); run(S, B, 10);
  const cx = A.schools[1].cx, cy = A.schools[1].cy;
  const near = (sim) => allFish(sim).map((a, i) => [a, i]).filter(([a]) => Math.hypot(a.x - cx, a.y - cy) < S.SCATTER_R).map(([, i]) => i);
  const idx = near(A);
  assert.ok(idx.length >= 10, `only ${idx.length} fish near the click`);
  assert.match(S.poke(A, cx, cy), /^\d+ fish scatter$/);
  const fa = allFish(A), fb = allFish(B);
  const meanSp = idx.reduce((m, i) => m + Math.hypot(fa[i].vx, fa[i].vy), 0) / idx.length;
  assert.ok(meanSp > S.MAXV, `the scattered fish swim at only ${meanSp.toFixed(2)} on average`);
  for (const i of idx) assert.equal(fa[i].fear, 1, 'a scattered fish is not scared');
  run(S, A, 1); run(S, B, 1);
  const dist = (f) => idx.reduce((m, i) => m + Math.hypot(f[i].x - cx, f[i].y - cy), 0) / idx.length;
  assert.ok(dist(fa) > dist(fb) + 3, `scattered fish are ${dist(fa).toFixed(2)} from the click, untouched ones ${dist(fb).toFixed(2)}`);

  // 4. bubbles
  const b4 = S.makeSim(ASPECT, 1);
  run(S, b4, 2);
  assert.ok(b4.bubbles.length > 0, 'the vents released no bubbles in 2 s');
  const before = b4.bubbles.length;
  S.poke(b4, b4.Wu / 2, 30);
  assert.equal(b4.bubbles.length, Math.min(S.MAX_BUBBLES, before + 14), 'a click did not add 14 bubbles');
  const clicked = b4.bubbles.slice(-14);
  run(S, b4, 20, (sim) => {
    assert.ok(sim.bubbles.length <= S.MAX_BUBBLES, `${sim.bubbles.length} bubbles, over MAX_BUBBLES`);
    for (const b of sim.bubbles) {
      assert.ok(b.y < S.SURFACE + 0.3, 'a bubble is above the surface');
      if (b.lastY !== undefined) assert.ok(b.y > b.lastY, 'a bubble sank');
      b.lastY = b.y;
    }
  });
  for (const b of clicked) assert.ok(!b4.bubbles.includes(b), 'a bubble from the click is still there after 20 s');

  // 5. the turtle
  const t5 = S.makeSim(ASPECT, 1);
  assert.ok(t5.turtle.timer >= 12 && t5.turtle.timer <= 20, `first turtle due in ${t5.turtle.timer} s`);
  assert.equal(S.callTurtle(t5), 'turtle called');
  S.stepSim(t5, 1 / 30);
  assert.equal(t5.turtle.state, 'swim', 'a called turtle did not set off');
  assert.equal(t5.turtle.dir, 1, 'the first turtle does not come from the left');
  assert.ok(t5.turtle.x < -11, `the turtle started at x ${t5.turtle.x}`);
  assert.equal(S.callTurtle(t5), 'the turtle is already here');
  let lastX = t5.turtle.x, gone = -1;
  for (let i = 2; i <= 60 * 30; i++) {
    S.stepSim(t5, 1 / 30);
    if (t5.turtle.state === 'gone') { gone = i / 30; break; }
    assert.ok(t5.turtle.x > lastX, 'the turtle swam backwards');
    lastX = t5.turtle.x;
  }
  const crossing = (t5.Wu + 24) / S.TURTLE_V;
  assert.ok(Math.abs(gone - crossing) < 0.1, `the turtle took ${gone} s to cross, not ${crossing.toFixed(2)}`);
  assert.ok(t5.turtle.timer >= 39.9 && t5.turtle.timer <= 60, `next turtle due in ${t5.turtle.timer} s`);

  // 6. anemones and light
  const a6 = S.makeSim(ASPECT, 1);
  const an = a6.anemones[0];
  assert.equal(S.poke(a6, an.x, an.y + 3), 'the clownfish hide in the anemone');
  run(S, a6, 1);
  assert.ok(an.rad < 0.6, `the clownfish still circle at ${an.rad.toFixed(2)} after 1 s`);
  run(S, a6, S.HIDE_TIME + 3);
  assert.ok(an.rad > 2, `the clownfish did not come out (circle ${an.rad.toFixed(2)})`);
  // plankton glow: the 2.6-unit halos in the glow layer
  const glow = (sim) => { let n = 0; S.emitDynamic(sim, (x, y, r, g, b, size, layer) => { if (layer === 5 && size === 2.6) n++; }); return n; };
  const dayGlow = glow(a6);
  S.poke(a6, a6.Wu / 2, 30);
  assert.equal(glow(a6), dayGlow, 'plankton glowed in the day');
  S.setLight(a6, 'night');
  run(S, a6, 10);
  assert.ok(Math.max(...a6.tint) < 0.5, `night tint still ${a6.tint.map((v) => v.toFixed(2))}`);
  assert.ok(a6.night > 0.95, `night glow only ${a6.night.toFixed(2)}`);
  const quiet = glow(a6);
  S.poke(a6, a6.Wu / 2, 30);
  assert.ok(glow(a6) > quiet + 5, 'a click at night did not light the plankton');
  S.setLight(a6, 'storm');
  assert.equal(a6.light, 'night', 'an unknown light mode was accepted');

  // 7. drawing and status
  const max = layerMax();
  for (const aspect of [ASPECT, 3.2]) {
    const s7 = S.makeSim(aspect, 1, 'night');
    S.callTurtle(s7);
    run(S, s7, 8);
    S.poke(s7, s7.Wu / 2, 30);
    const stat = [0, 0, 0, 0, 0, 0], dyn = [0, 0, 0, 0, 0, 0];
    const ok = (x, y, r, g, bl, size) => assert.ok(size > 0 && Number.isFinite(x + y + r + g + bl + size), 'a point is not finite');
    S.emitStatic(s7, (x, y, r, g, bl, size, layer) => { stat[layer]++; ok(x, y, r, g, bl, size); });
    S.emitDynamic(s7, (x, y, r, g, bl, size, layer) => { dyn[layer]++; ok(x, y, r, g, bl, size); });
    assert.ok(stat[0] > 300 && stat[2] > 3000, `static layers drew too little: ${stat}`);
    assert.ok(dyn[1] > 1000 && dyn[3] > 1500 && dyn[4] > 300 && dyn[5] > 100, `moving layers drew too little: ${dyn}`);
    for (let i = 0; i < 6; i++) {
      assert.ok(stat[i] + dyn[i] <= max[i], `layer ${i} needs ${stat[i] + dyn[i]} points but LAYER_MAX holds ${max[i]}`);
    }
  }
  const s8 = S.makeSim(ASPECT, 1);
  assert.match(S.statusText(s8), /^coral reef · day · 124 fish · \d+ bubbles · turtle in \d+ s$/);
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  check(pageSim());
  console.log('sim-check passed: determinism, schools hold together, scatter, bubbles, turtle crossing, clownfish hide, light modes and plankton glow, drawing and status');
}
