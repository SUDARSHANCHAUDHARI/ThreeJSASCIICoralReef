// Control for sim-check.mjs: the same check on the page with the scatter push removed, so a click scares the fish
// but never pushes them away. It must fail.
import { check, pageSim } from './sim-check.mjs';

const broken = pageSim().replace('const push = SCATTER_PUSH * (1 - d / SCATTER_R)', 'const push = 0');
if (broken === pageSim()) throw new Error('control could not find the scatter push to break');
check(broken);
console.log('control passed: sim-check cannot tell fish that ignore a click');
