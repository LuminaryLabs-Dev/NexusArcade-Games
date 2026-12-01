export const slug = 'spill-kit';
export const title = 'Spill Kit';
export const seconds = 120;
export const controls = Object.freeze([
  'Arrow keys or WASD: tilt the tray toward the matching grate',
  'Space: begin the next measured pour',
  'Pointer drag: steer tray tilt (normalized surface coordinates)',
  'V: switch overhead and tabletop views',
  'R: restart the shift (career unlocks stay saved)',
]);
export const definition = Object.freeze({ slug, title, seconds, controls });

const DT = 1 / 60;
const GRID_N = 19;
const GRID_STEP = 0.5;
const GRID_EDGE = (GRID_N - 1) * GRID_STEP / 2;
const MAX_TILT = 0.34;
const FILL_MARK = 0.75;
const PAYLOAD = 1.05;
const FLOW_PER_SECOND = 0.94;
const GOAL = 850;
const TARGETS = Object.freeze([
  Object.freeze({ id: 'A', name: 'Drain A', grate: 'Grate A', color: 'jade', pattern: 'one bar', x: -2.45, z: 0 }),
  Object.freeze({ id: 'B', name: 'Drain B', grate: 'Grate B', color: 'blue', pattern: 'cross', x: 0, z: 0 }),
  Object.freeze({ id: 'C', name: 'Drain C', grate: 'Grate C', color: 'gold', pattern: 'three dots', x: 2.45, z: 0 }),
]);
const VARIANTS = new Set(['standard', 'crossed-channels', 'narrow-rim', 'mixed-liquid']);
const KEY_X = Object.freeze({ ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 });
const KEY_Z = Object.freeze({ ArrowDown: -1, KeyS: -1, ArrowUp: 1, KeyW: 1 });
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = v => Math.round(v * 1e6) / 1e6;
const copy = v => structuredClone(v);
const validNum = v => Number.isFinite(v);
const targetAt = (state, index = state.targetIndex) => TARGETS[state.order[index]] ?? null;

function offset(seed, slot, span) {
  const key = Math.abs((Number.isSafeInteger(seed) ? seed : 1) + slot * 37) % 101;
  return ((key / 100) * 2 - 1) * span;
}

function currentTrayVariant(state, index = state.trayIndex) {
  if (state.variant !== 'standard') return state.variant;
  if (index >= 2 && state.unlocks.includes('narrow-rim')) return 'narrow-rim';
  if (index >= 1 && state.unlocks.includes('crossed-channels')) return 'crossed-channels';
  return 'standard';
}

function orderFor(variant) {
  if (variant === 'crossed-channels') return [0, 2, 1];
  if (variant === 'mixed-liquid') return [2, 0, 1];
  return [0, 1, 2];
}

function initialState(seed, variant, saved = null) {
  const career = saved && Number.isFinite(saved.careerScore) ? Math.max(0, saved.careerScore) : 0;
  const best = saved && Number.isFinite(saved.bestScore) ? Math.max(0, saved.bestScore) : 0;
  const unlocks = [];
  if (career >= 250) unlocks.push('crossed-channels');
  if (career >= 550) unlocks.push('narrow-rim');
  if (career >= 1000) unlocks.push('mixed-liquid');
  let actualVariant = VARIANTS.has(variant) ? variant : 'standard';
  if (actualVariant !== 'standard' && !unlocks.includes(actualVariant)) actualVariant = 'standard';
  return {
    seed: Number.isSafeInteger(seed) ? seed : 1,
    variant: actualVariant,
    score: 0,
    bestScore: best,
    careerScore: career,
    status: 'playing',
    timeLeft: seconds,
    elapsed: 0,
    elapsedTicks: 0,
    event: actualVariant === variant ? 'Tilt toward the lit grate, then start a pour.' : 'Challenge locked · standard tray loaded.',
    unlocks,
    trayIndex: 0,
    currentTrayVariant: actualVariant === 'standard' ? 'standard' : actualVariant,
    order: orderFor(actualVariant),
    targetIndex: 0,
    drainsFilled: [false, false, false],
    drainFill: [0, 0, 0],
    trayClean: true,
    trayHistory: [],
    plateDropped: false,
    plate: { x: offset(seed, 1, 0.35), z: 1.575 + offset(seed, 2, 0.125), vx: 0, vz: 0, angle: 0, angleV: 0, visible: true },
    fluid: null,
    poursStarted: 0,
    tiltX: 0,
    tiltZ: 0,
    tiltVX: 0,
    tiltVZ: 0,
    view: 'overhead',
    cue: null,
    cueSerial: 0,
    pulse: 0,
    accumulator: 0,
    lastGrid: new Array(GRID_N * GRID_N).fill(0),
  };
}

function restoreState(seed, variant, saved) {
  if (saved && saved.schema === 'spill-kit-mechanic/1' && saved.state && saved.state.status !== 'playing') {
    return initialState(seed, variant, { careerScore: saved.state.careerScore, bestScore: saved.state.bestScore });
  }
  if (!saved || saved.schema !== 'spill-kit-mechanic/1' || saved.slug !== slug || !saved.state) return initialState(seed, variant, null);
  const s = copy(saved.state);
  const valid = s.status && ['playing', 'won', 'lost'].includes(s.status)
    && Array.isArray(s.drainFill) && s.drainFill.length === 3
    && Array.isArray(s.drainsFilled) && s.drainsFilled.length === 3
    && Array.isArray(s.order) && s.order.length === 3
    && s.plate && typeof s.plate === 'object'
    && (s.fluid === null || (s.fluid && Array.isArray(s.fluid.grid) && s.fluid.grid.length === GRID_N * GRID_N));
  if (!valid) return initialState(seed, variant, null);
  s.timeLeft = clamp(Number(s.timeLeft) || 0, 0, seconds);
  s.elapsed = clamp(Number(s.elapsed) || 0, 0, seconds);
  s.elapsedTicks = Number.isSafeInteger(s.elapsedTicks) ? clamp(s.elapsedTicks, 0, seconds * 60) : Math.round(s.elapsed / DT);
  s.score = Math.max(0, Number(s.score) || 0);
  s.careerScore = Math.max(0, Number(s.careerScore) || 0);
  s.bestScore = Math.max(s.score, Number(s.bestScore) || 0);
  s.accumulator = clamp(Number(s.accumulator) || 0, 0, DT);
  s.unlocks = Array.isArray(s.unlocks) ? [...new Set(s.unlocks.filter(x => typeof x === 'string'))] : [];
  return s;
}

function cue(s, kind, message) {
  s.event = message;
  s.cueSerial++;
  s.cue = { kind, serial: s.cueSerial };
}

function unlockProgress(s) {
  const before = s.unlocks.length;
  if (s.careerScore >= 250 && !s.unlocks.includes('crossed-channels')) s.unlocks.push('crossed-channels');
  if (s.careerScore >= 550 && !s.unlocks.includes('narrow-rim')) s.unlocks.push('narrow-rim');
  if (s.careerScore >= 1000 && !s.unlocks.includes('mixed-liquid')) s.unlocks.push('mixed-liquid');
  if (s.unlocks.length > before) cue(s, 'unlock', `Unlocked ${s.unlocks.slice(before).join(', ')}.`);
}

function resetTray(s) {
  const traySeed = s.seed + (s.trayIndex + 1) * 73;
  s.currentTrayVariant = currentTrayVariant(s);
  s.order = s.variant === 'standard' ? orderFor(s.currentTrayVariant) : orderFor(s.variant);
  s.targetIndex = 0;
  s.drainsFilled = [false, false, false];
  s.drainFill = [0, 0, 0];
  s.trayClean = true;
  s.plateDropped = false;
  s.plate = { x: offset(traySeed, 1, 0.4), z: 1.525 + offset(traySeed, 2, 0.175), vx: 0, vz: 0, angle: 0, angleV: 0, visible: true };
  s.fluid = null;
  s.pulse = 0;
}

function startShift(s) {
  const seed = s.seed;
  const variant = s.variant;
  const career = s.careerScore;
  const best = s.bestScore;
  const fresh = initialState(seed, variant, { careerScore: career, bestScore: best });
  Object.assign(s, fresh);
  cue(s, 'shift-start', 'Shift restarted. Banked career unlocks preserved.');
}

function heldDirections(input) {
  const held = new Set(input.held.filter(x => typeof x === 'string'));
  let x = (held.has('ArrowRight') || held.has('KeyD') ? 1 : 0) - (held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0);
  let z = (held.has('ArrowUp') || held.has('KeyW') ? 1 : 0) - (held.has('ArrowDown') || held.has('KeyS') ? 1 : 0);
  if (input.pointer?.down === true) {
    x = clamp(input.pointer.x, -1, 1);
    z = clamp(input.pointer.y, -1, 1);
  }
  const m = Math.hypot(x, z);
  if (m > 1) { x /= m; z /= m; }
  return { x, z };
}

function makeGrid(x, z, mass) {
  const grid = new Array(GRID_N * GRID_N).fill(0);
  const gx = clamp((x + GRID_EDGE) / GRID_STEP, 0, GRID_N - 1);
  const gz = clamp((z + GRID_EDGE) / GRID_STEP, 0, GRID_N - 1);
  const x0 = Math.floor(gx), z0 = Math.floor(gz), x1 = Math.min(GRID_N - 1, x0 + 1), z1 = Math.min(GRID_N - 1, z0 + 1);
  const fx = gx - x0, fz = gz - z0;
  grid[z0 * GRID_N + x0] += mass * (1 - fx) * (1 - fz);
  grid[z0 * GRID_N + x1] += mass * fx * (1 - fz);
  grid[z1 * GRID_N + x0] += mass * (1 - fx) * fz;
  grid[z1 * GRID_N + x1] += mass * fx * fz;
  return grid;
}

function beginPour(s) {
  if (s.fluid || s.targetIndex >= 3) return;
  const sequence = s.seed + (s.trayIndex + 1) * 19 + s.poursStarted * 11;
  const startX = offset(sequence, 3, 0.15);
  const startZ = -3.55 + offset(sequence, 4, 0.11);
  s.fluid = { x: startX, z: startZ, vx: 0, vz: 0, mass: PAYLOAD, grid: makeGrid(startX, startZ, PAYLOAD), age: 0, lastContact: -1 };
  s.lastGrid = [...s.fluid.grid];
  s.poursStarted++;
  const t = targetAt(s);
  cue(s, 'pour-start', `Pour ${t.color} liquid with ${t.pattern} toward ${t.name}.`);
}

function targetCircleCollision(s, f) {
  for (let i = 0; i < TARGETS.length; i++) {
    const t = TARGETS[i];
    const dx = f.x - t.x, dz = f.z - t.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.86 && i !== s.order[s.targetIndex]) {
      if (f.lastContact !== i) cue(s, 'wrong-grate', `${t.name} has the wrong pattern for this pour.`);
      f.lastContact = i;
      const active = TARGETS[s.order[s.targetIndex]];
      const ax = active.x - t.x, az = active.z - t.z;
      let nx = d > 0.0001 ? dx / d : Math.hypot(ax, az) > 0.0001 ? ax : -f.vx;
      let nz = d > 0.0001 ? dz / d : Math.hypot(ax, az) > 0.0001 ? az : -f.vz;
      const nm = Math.hypot(nx, nz) || 1;
      nx /= nm; nz /= nm;
      f.x = t.x + nx * 0.67;
      f.z = t.z + nz * 0.67;
      const dot = f.vx * nx + f.vz * nz;
      if (dot < 0) { f.vx -= 1.35 * dot * nx; f.vz -= 1.35 * dot * nz; }
      return false;
    }
  }
  return true;
}

function fillDrain(s, f, dt) {
  const index = s.order[s.targetIndex];
  const t = TARGETS[index];
  if (!t) return false;
  const dx = f.x - t.x, dz = f.z - t.z;
  const d = Math.hypot(dx, dz);
  if (d > 0.86) return false;
  // A shallow funnel damps the puddle into the grate; fill remains causal and
  // accumulates from the simulated liquid mass crossing the grate each tick.
  const pull = Math.min(1, dt * 3.2);
  f.x -= dx * pull;
  f.z -= dz * pull;
  f.vx *= Math.exp(-7.2 * dt);
  f.vz *= Math.exp(-7.2 * dt);
  const was = s.drainFill[index];
  const drained = Math.min(f.mass, FLOW_PER_SECOND * dt);
  f.mass -= drained;
  s.drainFill[index] = Math.min(FILL_MARK, was + drained);
  if (was < FILL_MARK && s.drainFill[index] >= FILL_MARK && !s.drainsFilled[index]) {
    s.drainsFilled[index] = true;
    s.score += 100;
    s.careerScore += 100;
    s.bestScore = Math.max(s.bestScore, s.score);
    s.pulse = 0.3;
    s.targetIndex++;
    s.fluid = null;
    s.lastGrid = new Array(GRID_N * GRID_N).fill(0);
    unlockProgress(s);
    if (s.targetIndex === 3) {
      finishTray(s);
    } else cue(s, 'drain-filled', `${t.name} crossed its fill mark · +100. Next: ${targetAt(s).color} ${targetAt(s).pattern}.`);
    return true;
  }
  f.grid = makeGrid(f.x, f.z, Math.max(0, f.mass));
  s.lastGrid = f.grid;
  return true;
}

function finishTray(s) {
  const complete = s.drainsFilled.every(Boolean);
  if (complete && !s.plateDropped) {
    s.score += 75;
    s.careerScore += 75;
    s.bestScore = Math.max(s.bestScore, s.score);
    s.trayHistory.push({ tray: s.trayIndex + 1, clean: true, score: 375, plateDropped: false });
    unlockProgress(s);
    cue(s, 'clean-tray', `Clean tray · +75. Banked ${s.score}.`);
  } else {
    s.trayHistory.push({ tray: s.trayIndex + 1, clean: false, score: 300, plateDropped: s.plateDropped });
    cue(s, s.plateDropped ? 'tray-complete' : 'tray-complete', `Tray ${s.trayIndex + 1} complete · drain scores stay banked.`);
  }
  s.trayIndex++;
  if (s.trayIndex >= 3) {
    s.status = s.score >= GOAL ? 'won' : 'lost';
    cue(s, s.status === 'won' ? 'shift-won' : 'shift-lost', s.status === 'won' ? `Shift clear · ${s.score} points.` : `Three trays complete · ${s.score} points; 850 needed.`);
    return;
  }
  resetTray(s);
  cue(s, 'next-tray', `Tray ${s.trayIndex + 1} · ${s.currentTrayVariant}. Follow the lit color and pattern.`);
}

function physicsStep(s, input, dt) {
  if (s.status !== 'playing') return;
  s.elapsedTicks++;
  s.elapsed = Math.min(seconds, s.elapsedTicks * DT);
  s.timeLeft = Math.max(0, seconds - s.elapsed);
  if (s.timeLeft <= 0) {
    s.status = s.score >= GOAL && s.trayIndex >= 3 ? 'won' : 'lost';
    cue(s, s.status === 'won' ? 'shift-won' : 'time-up', s.status === 'won' ? 'Shift clear.' : '120 seconds · shift over.');
    return;
  }
  s.pulse = Math.max(0, s.pulse - dt);
  const dir = heldDirections(input);
  const targetTiltX = dir.z * MAX_TILT;
  const targetTiltZ = dir.x * MAX_TILT;
  s.tiltVX += (targetTiltX - s.tiltX) * 43 * dt;
  s.tiltVZ += (targetTiltZ - s.tiltZ) * 43 * dt;
  s.tiltVX *= Math.exp(-9 * dt);
  s.tiltVZ *= Math.exp(-9 * dt);
  s.tiltX = clamp(s.tiltX + s.tiltVX * dt, -MAX_TILT, MAX_TILT);
  s.tiltZ = clamp(s.tiltZ + s.tiltVZ * dt, -MAX_TILT, MAX_TILT);

  // Plate motion is a separate low-mass rigid body. Counter-tilt brakes it;
  // only a high-speed outward rim strike actually drops it.
  if (s.plate.visible) {
    const plateAX = Math.sin(s.tiltZ) * 4.2;
    const plateAZ = Math.sin(s.tiltX) * 4.2;
    s.plate.vx = clamp((s.plate.vx + plateAX * dt) * Math.exp(-2.25 * dt), -3.5, 3.5);
    s.plate.vz = clamp((s.plate.vz + plateAZ * dt) * Math.exp(-2.25 * dt), -3.5, 3.5);
    s.plate.x += s.plate.vx * dt;
    s.plate.z += s.plate.vz * dt;
    s.plate.angleV += (s.plate.vx - s.plate.vz - s.plate.angleV * 4) * dt;
    s.plate.angle += s.plate.angleV * dt;
    const rim = s.currentTrayVariant === 'narrow-rim' ? 3.8 : 4.42;
    for (const axis of ['x','z']) {
      if (Math.abs(s.plate[axis]) > rim) {
        const outward = Math.sign(s.plate[axis]) * s.plate[`v${axis}`];
        if (outward > 0 && Math.hypot(s.plate.vx, s.plate.vz) > 0.58) {
          s.plate.visible = false;
          s.plateDropped = true;
          s.trayClean = false;
          cue(s, 'plate-dropped', 'Plate over the rim · clean-tray bonus lost, drain points kept.');
          break;
        }
        s.plate[axis] = Math.sign(s.plate[axis]) * rim;
        s.plate[`v${axis}`] = -Math.sign(s.plate[axis]) * Math.abs(s.plate[`v${axis}`]) * 0.25;
        cue(s, 'rim-catch', 'Rim caught the plate · counter-tilt to steady it.');
      }
    }
  }

  if (s.fluid) {
    const f = s.fluid;
    f.age += dt;
    f.vx = clamp((f.vx + Math.sin(s.tiltZ) * 9.81 * dt) * Math.exp(-1.55 * dt), -4.5, 4.5);
    f.vz = clamp((f.vz + Math.sin(s.tiltX) * 9.81 * dt) * Math.exp(-1.55 * dt), -4.5, 4.5);
    f.x += f.vx * dt;
    f.z += f.vz * dt;
    const edge = 4.32;
    for (const axis of ['x','z']) {
      if (Math.abs(f[axis]) > edge) {
        f[axis] = Math.sign(f[axis]) * edge;
        f[`v${axis}`] = -Math.sign(f[axis]) * Math.abs(f[`v${axis}`]) * 0.42;
        if (f.lastContact !== 99) cue(s, 'liquid-rim', 'Liquid reached the rim · counter-tilt to send it back across the tray.');
        f.lastContact = 99;
      }
    }
    const canFill = targetCircleCollision(s, f);
    if (canFill && fillDrain(s, f, dt)) return;
    if (s.fluid === f) {
      f.grid = makeGrid(f.x, f.z, Math.max(0, f.mass));
      s.lastGrid = f.grid;
    }
  }

  if (input.pressed.includes('KeyV')) {
    s.view = s.view === 'overhead' ? 'tabletop' : 'overhead';
    cue(s, 'view-change', `View: ${s.view}.`);
  }
  if (input.pressed.includes('Space')) beginPour(s);
  if (input.pressed.includes('KeyR')) startShift(s);
}

function normalizeInput(input) {
  const v = input && typeof input === 'object' ? input : {};
  const held = Array.isArray(v.held) ? v.held : [];
  const pressed = Array.isArray(v.pressed) ? v.pressed : [];
  const released = Array.isArray(v.released) ? v.released : [];
  let pointer = null;
  if (v.pointer && typeof v.pointer === 'object' && v.pointer.down === true && validNum(v.pointer.x) && validNum(v.pointer.y)) {
    pointer = { x: clamp(v.pointer.x, -1, 1), y: clamp(v.pointer.y, -1, 1), down: true, pressed: v.pointer.pressed === true, released: v.pointer.released === true };
  }
  return { held, pressed, released, pointer };
}

function poses(s) {
  const fills = ['A', 'B', 'C'];
  const result = {
    'Tray': { position: [0, 0, 0], rotation: [-s.tiltX, 0, -s.tiltZ] },
    'Plate': { position: [s.plate.x, 0.24, s.plate.z], rotation: [0, s.plate.angle, 0], visible: s.plate.visible },
  };
  for (let i = 0; i < fills.length; i++) {
    const label = fills[i], target = TARGETS[i], value = clamp(s.drainFill[i] / FILL_MARK, 0, 1), pulsing = s.cue?.kind === 'drain-filled' && s.pulse > 0;
    const factor = pulsing ? 1 + 0.08 * Math.sin((0.3 - s.pulse) * 52) : 1;
    result[`Drain ${label}`] = { position: [target.x, 0.05, target.z], rotation: [0, 0, 0], visible: true };
    result[`Grate ${label}`] = { position: [target.x, 0.13, target.z], rotation: [0, 0, 0], scale: [1.05 * factor, 0.06, 1.05 * factor], visible: true };
    result[`Fill ${label}`] = { position: [target.x - 0.45 + 0.45 * value, 0.24, target.z + 0.82], rotation: [0, 0, 0], scale: [Math.max(0.01, value * 0.9), 0.045, 0.13], visible: value > 0 };
    const liquidScale = s.fluid ? 0.18 + Math.sqrt(s.fluid.mass) * 0.35 : 0.001;
    result[`Liquid ${target.color}`] = { position: [s.fluid?.x ?? 0, 0.04, s.fluid?.z ?? 0], rotation: [0, 0, 0], scale: [liquidScale, 0.045, liquidScale], visible: !!s.fluid && targetAt(s)?.color === target.color };
  }
  for (const edge of ['North', 'South', 'East', 'West']) result[`Rim Guide ${edge}`] = { visible: s.currentTrayVariant === 'narrow-rim' };
  for (const path of ['A', 'B', 'C']) result[`Cross Channel ${path}`] = { visible: s.currentTrayVariant === 'crossed-channels' };
  return result;
}

function snapshot(s) {
  const target = s.status === 'playing' ? targetAt(s) : null;
  return {
    score: Math.floor(s.score),
    status: s.status,
    timeLeft: round(s.timeLeft),
    event: s.event,
    unlocks: [...s.unlocks],
    variant: s.variant,
    poses: poses(s),
    cue: s.cue ? { ...s.cue } : null,
    trayIndex: Math.min(3, s.trayIndex),
    trayVariant: s.currentTrayVariant,
    cameraRole: s.view,
    targetDrain: target?.id ?? null,
    target: target ? { color: target.color, pattern: target.pattern, position: [target.x, target.z] } : null,
    drains: TARGETS.map((t, i) => ({ id: t.id, color: t.color, pattern: t.pattern, fill: round(s.drainFill[i]), filled: s.drainsFilled[i] })),
    fluid: s.fluid ? { position: [round(s.fluid.x), round(s.fluid.z)], velocity: [round(s.fluid.vx), round(s.fluid.vz)], mass: round(s.fluid.mass), grid: [...s.lastGrid] } : null,
    liquidGrid: [...s.lastGrid],
    plate: { position: [round(s.plate.x), round(s.plate.z)], velocity: [round(s.plate.vx), round(s.plate.vz)], visible: s.plate.visible, dropped: s.plateDropped },
    trayClean: s.trayClean,
    trayHistory: copy(s.trayHistory),
    careerScore: s.careerScore,
    bestScore: s.bestScore,
  };
}

export function createMechanic({ seed = 1, variant = 'standard', saved = null } = {}) {
  const s = restoreState(seed, variant, saved);
  function step(rawInput, dtSeconds = DT) {
    let input = normalizeInput(rawInput);
    if (s.status !== 'playing' && input.pressed.includes('KeyR')) {
      startShift(s);
      input = { ...input, pressed: input.pressed.filter(code => code !== 'KeyR') };
    }
    if (s.status !== 'playing') return snapshot(s);
    if (!validNum(dtSeconds) || dtSeconds <= 0) return snapshot(s);
    s.accumulator = Math.min(seconds, s.accumulator + dtSeconds);
    const steps = Math.min(7200, Math.floor((s.accumulator + 1e-10) / DT));
    if (steps <= 0) return snapshot(s);
    s.accumulator -= steps * DT;
    for (let i = 0; i < steps && s.status === 'playing'; i++) {
      const frameInput = i === 0 ? input : { ...input, pressed: [], released: [], pointer: input.pointer ? { ...input.pointer, pressed: false, released: false } : null };
      physicsStep(s, frameInput, DT);
    }
    return snapshot(s);
  }
  function save() {
    return { schema: 'spill-kit-mechanic/1', slug, state: copy(s) };
  }
  function startChallenge(challenge) {
    if (!VARIANTS.has(challenge) || challenge === 'standard' || !s.unlocks.includes(challenge)) return false;
    const fresh = initialState(s.seed, challenge, { careerScore: s.careerScore, bestScore: s.bestScore });
    Object.assign(s, fresh);
    cue(s, 'challenge-start', `New challenge · ${challenge}. Earned career progress retained.`);
    return true;
  }
  return Object.freeze({ step, snapshot: () => snapshot(s), save, startChallenge });
}
