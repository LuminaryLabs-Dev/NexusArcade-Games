const DT = 1 / 60;
const RUN_TICKS = 120 * 60;
const WET_TICKS = 3 * 60;
const COL_X = [-3.7, -1.85, 0, 1.85, 3.7];
const BAY_Z = [6, 0, -6];
const ROW_Z = [0.65, -0.65];
const EXIT_Z = [2.8, -3.2, -9.2];
const X_LIMIT = 4.95;
const Z_LIMIT = 9.8;
const MAX_SPEED = 5.1;
const TILE_NAMES = Array.from({ length: 3 }, (_, b) => Array.from({ length: 10 }, (_, i) => `Bay ${b + 1} Tile ${String(i + 1).padStart(2, '0')}`));
const PAINT_NAMES = Array.from({ length: 3 }, (_, b) => Array.from({ length: 10 }, (_, i) => `Bay ${b + 1} Paint ${String(i + 1).padStart(2, '0')}`));
const EDGE_NAMES = Array.from({ length: 3 }, (_, b) => Array.from({ length: 10 }, (_, i) => `Bay ${b + 1} Wet Edge ${String(i + 1).padStart(2, '0')}`));
const allowedVariants = new Set(['standard', 'asymmetric-shop']);
const validStatus = new Set(['playing', 'won', 'lost']);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
const round3 = v => Math.round(v * 1000) / 1000;

export const definition = Object.freeze({
  slug: 'wet-paint',
  title: 'Wet Paint',
  seconds: 120,
  controls: Object.freeze({
    keyboard: Object.freeze({ steer: ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'], pump: 'Space', restart: 'KeyR' }),
    pointer: 'Hold and drag to steer and pump the roller toward the normalized pointer position.',
    objective: 'Paint ten tiles in each bay; reach the painted exit before 120 seconds.'
  })
});

function freshRun(variant, seed, career = {}) {
  return {
    version: 1, seed, variant, ticks: 0, score: 0, status: 'playing', activeBay: 0,
    position: [0, 0.52, 9.15], velocity: [0, 0], heading: 0,
    covered: Array.from({ length: 3 }, () => Array(10).fill(false)),
    wet: Array.from({ length: 3 }, () => Array(10).fill(0)),
    baySkid: [false, false, false], cleanBonus: [false, false, false],
    skidTicks: 0, skidCount: 0, lastTile: -1, bufferCooldown: 0,
    blockedBay: -1,
    event: 'Hold Space and steer across a tile to paint it.', cue: { kind: 'start', serial: 1 },
    cueSerial: 1, accumulator: 0,
    careerBest: Math.max(0, Math.trunc(finite(career.best, 0))),
    careerRuns: Math.max(0, Math.trunc(finite(career.runs, 0))),
    careerUnlocks: Array.isArray(career.unlocks) ? career.unlocks.filter(x => x === 'asymmetric-shop') : [],
    resolved: false
  };
}

function tileCenter(bay, index, variant) {
  const row = Math.floor(index / 5);
  const col = index % 5;
  let x = COL_X[col];
  let z = BAY_Z[bay] + ROW_Z[row];
  if (variant === 'asymmetric-shop' && bay > 0) {
    x += (col % 2 ? 0.38 : -0.22) * (bay === 2 ? 1 : 0.65);
    z += row === 0 ? 0.16 : -0.12;
  }
  return [x, z];
}

function validSaved(saved) {
  return saved && typeof saved === 'object' && saved.version === 1 &&
    Number.isInteger(saved.ticks) && saved.ticks >= 0 && saved.ticks <= RUN_TICKS &&
    Array.isArray(saved.covered) && saved.covered.length === 3 && saved.covered.every(a => Array.isArray(a) && a.length === 10 && a.every(v => typeof v === 'boolean')) &&
    Array.isArray(saved.wet) && saved.wet.length === 3 && saved.wet.every(a => Array.isArray(a) && a.length === 10 && a.every(v => Number.isInteger(v) && v >= 0 && v <= WET_TICKS)) &&
    Array.isArray(saved.position) && saved.position.length === 3 && saved.position.every(Number.isFinite) &&
    Array.isArray(saved.velocity) && saved.velocity.length === 2 && saved.velocity.every(Number.isFinite) &&
    Array.isArray(saved.baySkid) && saved.baySkid.length === 3 && saved.baySkid.every(v => typeof v === 'boolean') &&
    Array.isArray(saved.cleanBonus) && saved.cleanBonus.length === 3 && saved.cleanBonus.every(v => typeof v === 'boolean') &&
    validStatus.has(saved.status);
}

function countCovered(s, bay) { return s.covered[bay].reduce((n, v) => n + Number(v), 0); }
function totalCovered(s) { return s.covered.reduce((sum, _, b) => sum + countCovered(s, b), 0); }
function earnedScore(s) {
  const tiles = totalCovered(s) * 20;
  const bonuses = s.cleanBonus.reduce((n, v) => n + (v ? 100 : 0), 0);
  return tiles + bonuses;
}
function hazardX(s) {
  const seconds = s.ticks / 60;
  const seedPhase = ((Math.abs(s.seed) % 997) / 997) * Math.PI * 2;
  const speed = s.variant === 'asymmetric-shop' ? 1.72 : 1.22;
  return 3.75 * Math.sin(seconds * speed + seedPhase);
}

function clonePlain(value) { return JSON.parse(JSON.stringify(value)); }

export function createMechanic({ seed = 1, variant = 'standard', saved = null } = {}) {
  seed = Math.trunc(finite(seed, 1));
  if (!allowedVariants.has(variant)) variant = 'standard';
  let state;
  if (validSaved(saved)) {
    const career = { best: saved.careerBest, runs: saved.careerRuns, unlocks: saved.careerUnlocks };
    const asymUnlocked = career.unlocks?.includes('asymmetric-shop') === true;
    if (saved.status !== 'playing' && variant === 'asymmetric-shop' && asymUnlocked) {
      state = freshRun('asymmetric-shop', Math.trunc(finite(saved.seed, seed)), career);
      state.runUnlocks = ['asymmetric-shop'];
    } else {
    const restoredVariant = saved.variant === 'asymmetric-shop' && asymUnlocked ? 'asymmetric-shop' : 'standard';
    state = { ...freshRun(restoredVariant, Math.trunc(finite(saved.seed, seed)), career), ...clonePlain(saved) };
    state.variant = restoredVariant;
    state.score = earnedScore(state);
    state.activeBay = clamp(Math.trunc(finite(state.activeBay)), 0, 2);
    state.ticks = clamp(state.ticks, 0, RUN_TICKS);
    state.cueSerial = Math.max(0, Math.trunc(finite(state.cueSerial)));
    state.careerUnlocks = state.careerUnlocks.filter(x => x === 'asymmetric-shop');
    }
  } else {
    const career = saved && typeof saved === 'object' ? saved : {};
    const careerUnlocks = Array.isArray(career.careerUnlocks) ? career.careerUnlocks : [];
    const allowedVariant = variant === 'asymmetric-shop' && careerUnlocks.includes('asymmetric-shop') ? 'asymmetric-shop' : 'standard';
    state = freshRun(allowedVariant, seed, { best: career.careerBest, runs: career.careerRuns, unlocks: careerUnlocks });
  }

  function cue(kind, message) {
    state.cueSerial++;
    state.cue = { kind, serial: state.cueSerial };
    state.event = message;
  }

  function unlock(name, message) {
    if (state.runUnlocks.includes(name) || state.careerUnlocks.includes(name)) return;
    state.runUnlocks.push(name);
    if (name === 'asymmetric-shop') state.careerUnlocks.push(name);
    cue('unlock', message);
  }

  state.runUnlocks ??= [];
  state.runUnlocks = state.runUnlocks.filter(x => ['bay-two', 'moving-buffer', 'asymmetric-shop'].includes(x));
  if (!state.careerUnlocks.includes('asymmetric-shop')) state.runUnlocks = state.runUnlocks.filter(x => x !== 'asymmetric-shop');
  state.score = earnedScore(state);
  state.accumulator = clamp(finite(state.accumulator), 0, DT);

  function refreshThresholdUnlocks() {
    if (countCovered(state, 0) >= 9 && state.score >= 180) unlock('bay-two', 'Bay Two open · 9 tiles painted.');
    if (countCovered(state, 1) >= 9 && state.score >= 360) unlock('moving-buffer', 'Buffer bay moving · watch its crossing.');
    if (state.score >= 850) unlock('asymmetric-shop', 'Asymmetric shop unlocked for the next shift.');
  }

  function skid(kind, message, hitDirection = 1) {
    if (state.status !== 'playing') return;
    state.baySkid[state.activeBay] = true;
    state.skidCount++;
    state.skidTicks = 48;
    const sign = hitDirection === 0 ? (state.velocity[0] >= 0 ? 1 : -1) : Math.sign(hitDirection);
    state.velocity[0] += sign * 1.7;
    state.velocity[1] -= Math.sign(state.velocity[1] || 1) * 0.7;
    cue(kind, message);
  }

  function finishRun(status, message) {
    if (state.status !== 'playing') return;
    state.status = status;
    state.position[1] = 0.52;
    if (!state.resolved) {
      state.resolved = true;
      state.careerRuns++;
      if (state.score > state.careerBest) state.careerBest = state.score;
    }
    cue(status, message);
  }

  function unlockConditions() {
    refreshThresholdUnlocks();
    return state.activeBay === 0
      ? countCovered(state, 0) >= 9 && state.score >= 180
      : state.activeBay === 1
        ? countCovered(state, 1) >= 9 && state.score >= 360
        : state.covered.every((_, b) => countCovered(state, b) >= 9) && state.score >= 650;
  }

  function leaveBay() {
    const bay = state.activeBay;
    const painted = countCovered(state, bay);
    if (painted === 10 && !state.baySkid[bay] && !state.cleanBonus[bay]) {
      state.cleanBonus[bay] = true;
      state.score = earnedScore(state);
      cue('clean-bonus', `Clean bay! +100 · all ten tiles, no skid.`);
      refreshThresholdUnlocks();
    }
    if (!unlockConditions()) {
      state.position[2] = EXIT_Z[bay] + 0.16;
      state.velocity[1] = Math.max(0, state.velocity[1]);
      if (state.blockedBay !== bay) {
        state.blockedBay = bay;
        cue('gate-closed', bay < 2
          ? `Exit closed · paint ${Math.max(0, 9 - painted)} more tile${9 - painted === 1 ? '' : 's'} to open the next bay.`
          : 'Shop exit closed · reach 650 points and paint at least nine tiles in every bay.');
      }
      return;
    }
    state.blockedBay = -1;
    if (bay < 2) {
      state.activeBay++;
      state.lastTile = -1;
      cue('bay-open', state.activeBay === 1 ? 'Bay Two open · keep the line moving.' : 'Moving buffer bay open · read its crossing.');
      return;
    }
    finishRun('won', `Shop clear! ${state.score} points · ${totalCovered(state)}/30 tiles.`);
  }

  function pointerTarget(pointer) {
    if (!pointer?.down) return null;
    const x = clamp(finite(pointer.x), -1, 1) * X_LIMIT;
    const z = -clamp(finite(pointer.y), -1, 1) * Z_LIMIT;
    return [x, z];
  }

  function steering(input) {
    const held = new Set(input.held);
    const pointer = pointerTarget(input.pointer);
    let dx = 0, dz = 0;
    if (pointer) {
      dx = pointer[0] - state.position[0];
      dz = pointer[1] - state.position[2];
      const distance = Math.hypot(dx, dz);
      if (distance < 0.12) {
        const ax = -state.velocity[0] / 0.22;
        const az = -state.velocity[1] / 0.22;
        const mag = Math.hypot(ax, az);
        const scale = mag > 10 ? 10 / mag : 1;
        return { ax: ax * scale, az: az * scale, pump: true };
      }
      const desiredSpeed = Math.min(MAX_SPEED, Math.sqrt(2 * 8 * distance));
      const desiredX = dx / distance * desiredSpeed;
      const desiredZ = dz / distance * desiredSpeed;
      const accelX = (desiredX - state.velocity[0]) / 0.34;
      const accelZ = (desiredZ - state.velocity[1]) / 0.34;
      const mag = Math.hypot(accelX, accelZ);
      const limit = state.skidTicks > 0 ? 4.2 : 10;
      const scale = mag > limit ? limit / mag : 1;
      return { ax: accelX * scale, az: accelZ * scale, pump: true };
    }
    if (held.has('KeyA') || held.has('ArrowLeft')) dx -= 1;
    if (held.has('KeyD') || held.has('ArrowRight')) dx += 1;
    if (held.has('KeyW') || held.has('ArrowUp')) dz -= 1;
    if (held.has('KeyS') || held.has('ArrowDown')) dz += 1;
    const mag = Math.hypot(dx, dz);
    if (!mag) return { ax: 0, az: 0, pump: held.has('Space') };
    const scale = (state.skidTicks > 0 ? 5.0 : 9.5) / mag;
    return { ax: dx * scale, az: dz * scale, pump: held.has('Space') };
  }

  function currentTile() {
    const bay = state.activeBay;
    for (let i = 0; i < 10; i++) {
      const [x, z] = tileCenter(bay, i, state.variant);
      if (Math.abs(state.position[0] - x) <= 0.84 && Math.abs(state.position[2] - z) <= 0.58) return i;
    }
    return -1;
  }

  function fixedStep(input, pressed) {
    if (state.status !== 'playing') {
      if (pressed.has('KeyR')) restartRun();
      return;
    }
    const controls = steering(input);
    const speedBefore = Math.hypot(...state.velocity);
    state.velocity[0] += controls.ax * DT;
    state.velocity[1] += controls.az * DT;
    if (!input.pointer?.down && controls.ax === 0 && controls.az === 0) {
      const drag = Math.max(0, 1 - 2.2 * DT);
      state.velocity[0] *= drag;
      state.velocity[1] *= drag;
    }
    const speed = Math.hypot(...state.velocity);
    if (speed > MAX_SPEED) { state.velocity[0] *= MAX_SPEED / speed; state.velocity[1] *= MAX_SPEED / speed; }
    if (state.skidTicks > 0) state.skidTicks--;
    state.position[0] = clamp(state.position[0] + state.velocity[0] * DT, -X_LIMIT, X_LIMIT);
    state.position[2] = clamp(state.position[2] + state.velocity[1] * DT, -Z_LIMIT, Z_LIMIT);
    const movingSpeed = Math.hypot(...state.velocity);
    if (movingSpeed > 0.08) state.heading = Math.atan2(state.velocity[0], -state.velocity[1]);

    const tile = currentTile();
    if (tile >= 0 && tile !== state.lastTile && state.covered[state.activeBay][tile] && state.wet[state.activeBay][tile] > 0) {
      const dir = state.position[0] - tileCenter(state.activeBay, tile, state.variant)[0];
      skid('wet-skid', 'Skid! That tile is still wet · recover and swing wide.', dir);
    }
    state.lastTile = tile;

    const elapsed = state.ticks / 60;
    const hazardActive = state.activeBay === 2 && state.runUnlocks.includes('moving-buffer');
    const hx = hazardX(state);
    const hz = BAY_Z[2];
    if (hazardActive && state.bufferCooldown === 0 && Math.abs(state.position[0] - hx) < 1.25 && Math.abs(state.position[2] - hz) < 0.48) {
      state.bufferCooldown = 72;
      skid('buffer-hit', 'Buffer hit! The moving roller knocks your line aside.', state.position[0] - hx);
    }
    if (state.bufferCooldown > 0) state.bufferCooldown--;

    if (controls.pump && movingSpeed >= 0.42 && tile >= 0 && !state.covered[state.activeBay][tile]) {
      state.covered[state.activeBay][tile] = true;
      state.wet[state.activeBay][tile] = WET_TICKS;
      state.blockedBay = -1;
      state.score = earnedScore(state);
      cue('paint', `Tile painted · +20 · Bay ${state.activeBay + 1} ${countCovered(state, state.activeBay)}/10.`);
      refreshThresholdUnlocks();
    }
    for (let b = 0; b < 3; b++) for (let i = 0; i < 10; i++) if (state.wet[b][i] > 0) state.wet[b][i]--;
    // Pumping can refresh wetness on a previously painted tile, but never awards it again.
    if (controls.pump && movingSpeed >= 0.42 && tile >= 0 && state.covered[state.activeBay][tile]) state.wet[state.activeBay][tile] = WET_TICKS;

    const gate = EXIT_Z[state.activeBay];
    if (state.position[2] <= gate) leaveBay();
    state.ticks++;
    if (state.status === 'playing' && state.ticks >= RUN_TICKS) finishRun('lost', `Time! ${state.score}/650 · ${totalCovered(state)}/30 tiles painted.`);
    // Avoid a stale wet-edge index when the roller is parked or a new bay opens.
    if (speedBefore < 0.05 && movingSpeed < 0.05) state.lastTile = tile;
  }

  function restartRun() {
    state = Object.assign(freshRun(state.variant, state.seed, { best: state.careerBest, runs: state.careerRuns, unlocks: state.careerUnlocks }), {
      runUnlocks: state.careerUnlocks.includes('asymmetric-shop') ? ['asymmetric-shop'] : []
    });
  }

  function poseForScene() {
    const [x, y, z] = state.position;
    const yaw = state.heading;
    const result = {
      'Paint roller': { position: [round3(x), y, round3(z)], rotation: [0, round3(yaw), 0], visible: true },
      'Roller handle': { position: [round3(x), 1.16, round3(z)], rotation: [0, round3(yaw), 0], visible: true },
      'Bay floor': { position: [0, -0.3, 0], visible: true },
      'Wet edge': { position: [round3(x), 0.16, round3(z)], visible: state.wet.some(a => a.some(v => v > 0)) },
      'Exit': { position: [0, 0.2, EXIT_Z[state.activeBay]], visible: state.status === 'playing' },
      'Buffer bay': { position: [round3(hazardX(state)), 0.26, BAY_Z[2]], visible: state.activeBay === 2 && state.runUnlocks.includes('moving-buffer') }
    };
    for (let b = 0; b < 3; b++) for (let i = 0; i < 10; i++) {
      const [tx, tz] = tileCenter(b, i, state.variant);
      result[TILE_NAMES[b][i]] = { position: [tx, 0.02, tz], visible: true };
      result[PAINT_NAMES[b][i]] = { position: [tx, 0.105, tz], visible: state.covered[b][i] };
      result[EDGE_NAMES[b][i]] = { position: [tx, 0.16, tz + 0.40], visible: state.covered[b][i] && state.wet[b][i] > 0 };
    }
    return result;
  }

  function snapshot() {
    const counts = [0, 1, 2].map(b => countCovered(state, b));
    return {
      score: state.score,
      status: state.status,
      timeLeft: Math.max(0, round3((RUN_TICKS - state.ticks) / 60)),
      event: state.event,
      unlocks: [...new Set([...state.careerUnlocks, ...state.runUnlocks])].sort(),
      poses: poseForScene(),
      cue: state.cue ? { ...state.cue } : null,
      variant: state.variant,
      activeBay: state.activeBay + 1,
      position: state.position.map(round3),
      velocity: state.velocity.map(round3),
      coverage: { counts, tiles: clonePlain(state.covered) },
      cleanBonuses: [...state.cleanBonus],
      baySkids: [...state.baySkid],
      skidCount: state.skidCount,
      wetSeconds: state.wet.map(row => row.map(ticks => round3(ticks / 60))),
      careerBest: state.careerBest,
      careerRuns: state.careerRuns
    };
  }

  function step(input = {}, dtSeconds = DT) {
    const held = Array.isArray(input.held) ? [...new Set(input.held.filter(x => typeof x === 'string'))] : [];
    const pressed = Array.isArray(input.pressed) ? new Set(input.pressed.filter(x => typeof x === 'string')) : new Set();
    const pointer = input.pointer && typeof input.pointer === 'object'
      ? { x: clamp(finite(input.pointer.x), -1, 1), y: clamp(finite(input.pointer.y), -1, 1), down: Boolean(input.pointer.down), pressed: Boolean(input.pointer.pressed), released: Boolean(input.pointer.released) }
      : null;
    const safeInput = { held, pointer };
    const delta = clamp(finite(dtSeconds), 0, RUN_TICKS * DT);
    state.accumulator += delta;
    while (state.accumulator + 1e-10 >= DT) {
      fixedStep(safeInput, pressed);
      state.accumulator = Math.max(0, state.accumulator - DT);
      // A pressed edge belongs to the first fixed step of the host frame only.
      pressed.clear();
    }
    return snapshot();
  }

  function save() {
    return clonePlain({
      version: 1, seed: state.seed, variant: state.variant, ticks: state.ticks, score: earnedScore(state), status: state.status,
      activeBay: state.activeBay, position: state.position, velocity: state.velocity, heading: state.heading,
      covered: state.covered, wet: state.wet, baySkid: state.baySkid, cleanBonus: state.cleanBonus,
      skidTicks: state.skidTicks, skidCount: state.skidCount, lastTile: state.lastTile, bufferCooldown: state.bufferCooldown,
      blockedBay: state.blockedBay,
      event: state.event, cue: state.cue, cueSerial: state.cueSerial, accumulator: state.accumulator,
      runUnlocks: state.runUnlocks, careerBest: state.careerBest, careerRuns: state.careerRuns,
      careerUnlocks: state.careerUnlocks, resolved: state.resolved
    });
  }

  function startChallenge(challenge = 'asymmetric-shop') {
    if (challenge !== 'asymmetric-shop' || !state.careerUnlocks.includes(challenge)) return false;
    const { careerBest: best, careerRuns: runs, careerUnlocks: unlocks, seed } = state;
    state = freshRun(challenge, seed, { best, runs, unlocks });
    state.runUnlocks = [challenge];
    cue('challenge-start', 'Asymmetric shop challenge · tile rows shift and the buffer moves faster.');
    return true;
  }
  return Object.freeze({ step, snapshot, save, startChallenge });
}
