export const definition = Object.freeze({
  slug: 'loose-change',
  title: 'Loose Change',
  seconds: 90,
  controls: Object.freeze([
    'Pointer: drag from the coin toward your lane and release to flick.',
    'Keyboard: hold Space to charge; use Arrow keys to aim and tune power; release Space to flick.',
    'Bank off the enamel bumper into the fixed pocket; the sliding jackpot opens at 500.',
    'Press R to restart. Ten shots or 90 seconds ends the run.',
  ]),
});

const DT = 1 / 60;
const START = Object.freeze({ x: 0, z: 4.35 });
const BANK_FACE_X = 2.0;
const BANK_Z_MIN = -4.2;
const BANK_Z_MAX = 2.35;
const FIXED_CUP = Object.freeze({ x: 0, z: -4.35, radius: 0.62 });
const COIN_RADIUS = 0.18;
const TABLE_X = 5.2;
const TABLE_Z_MIN = -5.15;
const TABLE_Z_MAX = 5.15;
const MAX_SHOTS = 10;
const GOAL = 2000;
const MAX_TIME = 90;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const copy = value => structuredClone(value);

function validSaved(saved, seed, variant) {
  if (saved?.schemaVersion !== 1 || saved.slug !== definition.slug || !saved.state) return null;
  const state = saved.state;
  if (!Number.isFinite(state.best) || !Array.isArray(state.unlocks) || !Number.isFinite(state.seed)) return null;
  return copy(state);
}

function freshState(seed, variant, prior = null) {
  const best = prior?.best ?? 0;
  const unlocks = [...(prior?.unlocks ?? [])];
  if (best >= 3000 && !unlocks.includes('narrow-counter')) unlocks.push('narrow-counter');
  return {
    seed,
    variant,
    narrowLayout: unlocks.includes('narrow-counter'),
    score: 0,
    best,
    shots: 0,
    combo: 1,
    timeLeft: MAX_TIME,
    status: 'playing',
    event: 'Ready · flick the coin toward the fixed pocket',
    unlocks,
    elapsed: 0,
    inFlight: false,
    flightElapsed: 0,
    returnTime: 0,
    aimAngle: 0,
    power: 8.5,
    chargeSeconds: 0,
    charging: false,
    drag: null,
    ball: { x: START.x, z: START.z, vx: 0, vz: 0 },
    bankedThisCoin: false,
    scoredThisCoin: false,
    hitLatch: { bank: false, crossing: false },
    cue: null,
    cueSerial: 0,
    contactLog: [],
    scoreEvents: [],
    unlockSlideTime: null,
    unlockCrossTime: null,
    result: null,
  };
}

export function createMechanic({ seed = 1, variant = 'standard', saved = null } = {}) {
  const restored = validSaved(saved, seed, variant);
  const prior = restored ? { best: restored.best, unlocks: restored.unlocks } : null;
  const runSeed = restored?.seed ?? (Number.isSafeInteger(seed) ? seed : 1);
  let runVariant = restored?.variant ?? variant;
  let state = restored ? copy(restored) : freshState(runSeed, runVariant, prior);
  // Re-open the serialized run as playable only when it was saved mid-run.
  if (restored && (state.status === 'won' || state.status === 'lost')) state = freshState(runSeed, runVariant, prior);
  function cue(kind) { state.cueSerial += 1; state.cue = { kind, serial: state.cueSerial }; }
  function poseState() {
    const slideUnlocked = state.score >= 500 || state.unlocks.includes('sliding-cup');
    const crossUnlocked = state.score >= 1500 || state.unlocks.includes('crossing-bumper');
    const t = state.elapsed;
    const slideX = 1.4 + 0.1 * Math.sin((t + (state.seed % 11) * 0.17) * 1.05);
    const crossX = 0.85 * Math.sin((t + (state.seed % 7) * 0.11) * 1.6);
    const markerX = Math.sin(state.aimAngle) * 2.15;
    const markerZ = START.z - Math.cos(state.aimAngle) * 2.15;
    return {
      'Coin': { position: [state.ball.x, 0.68, state.ball.z], rotation: [0, 0, state.inFlight ? Math.atan2(state.ball.vx, Math.abs(state.ball.vz)) : 0], visible: true },
      'Fixed pocket': { position: [FIXED_CUP.x, 0.24, FIXED_CUP.z], visible: true },
      'Sliding cup': { position: [slideX, 0.24, FIXED_CUP.z], visible: slideUnlocked },
      'Bank bumper': { position: [BANK_FACE_X, 0.55, -0.925], visible: true },
      'Crossing bumper': { position: [crossX, 0.58, -1.75], visible: crossUnlocked },
      'Aim marker': { position: [markerX, 0.18, markerZ], visible: !state.inFlight && state.status === 'playing' },
      'Counter': { position: [0, -0.25, 0], visible: true },
      'Left rail': { position: [-(state.narrowLayout ? 3.8 : TABLE_X), 0.3, 0], visible: true },
      'Right rail': { position: [state.narrowLayout ? 3.8 : TABLE_X, 0.3, 0], visible: true },
      'Back rail': { position: [0, 0.3, -5.15], visible: true },
    };
  }
  function snapshot() {
    const s = state;
    return {
      score: s.score,
      variant: s.variant,
      status: s.status,
      timeLeft: Math.max(0, s.timeLeft),
      event: s.event,
      unlocks: [...s.unlocks],
      poses: poseState(),
      cue: s.cue ? { ...s.cue } : null,
      best: s.best,
      shots: s.shots,
      shotsRemaining: Math.max(0, MAX_SHOTS - s.shots),
      combo: s.combo,
      power: s.power,
      charge: s.chargeSeconds,
      aimAngle: s.aimAngle,
      inFlight: s.inFlight,
      flightElapsed: s.flightElapsed,
      returnTime: s.returnTime,
      bankedThisCoin: s.bankedThisCoin,
      slideTargetX: 1.4 + 0.1 * Math.sin((s.elapsed + (s.seed % 11) * 0.17) * 1.05),
      crossingBumperX: 0.85 * Math.sin((s.elapsed + (s.seed % 7) * 0.11) * 1.6),
      scoreMilestone: s.score >= GOAL,
      contactLog: copy(s.contactLog),
      scoreEvents: copy(s.scoreEvents),
    };
  }
  function finishShot(reason, points = 0, eventName = reason) {
    if (!state.inFlight || state.scoredThisCoin) return;
    state.scoredThisCoin = true;
    if (points > 0) {
      const gained = points * state.combo;
      const combo = state.combo;
      state.score += gained;
      state.best = Math.max(state.best, state.score);
      state.scoreEvents.push({ shot: state.shots, kind: reason, base: points, combo, gained, total: state.score, elapsed: state.elapsed });
      const opened = [];
      if (state.score >= 500 && !state.unlocks.includes('sliding-cup')) { state.unlocks.push('sliding-cup'); state.unlockSlideTime = state.elapsed; opened.push('sliding cup opened'); }
      if (state.score >= 1500 && !state.unlocks.includes('crossing-bumper')) { state.unlocks.push('crossing-bumper'); state.unlockCrossTime = state.elapsed; opened.push('crossing bumper opened'); }
      if (state.best >= 3000 && !state.unlocks.includes('narrow-counter')) { state.unlocks.push('narrow-counter'); opened.push('narrow counter earned for next run'); }
      state.event = `${eventName} · +${gained}${opened.length ? ` · ${opened.join(' · ')}` : ''}`;
      cue(reason === 'jackpot' ? 'jackpot' : reason === 'bank' ? 'bank-sink' : 'direct-sink');
      state.combo = clamp(state.combo + 1, 1, 3);
    } else {
      state.combo = 1;
      state.event = eventName;
      cue('miss');
    }
    state.inFlight = false;
    state.returnTime = 0.55;
    state.ball.vx = 0; state.ball.vz = 0;
    if (state.shots >= MAX_SHOTS || state.timeLeft <= 0) endRun();
  }
  function endRun() {
    if (state.status !== 'playing') return;
    state.status = state.score >= GOAL ? 'won' : 'lost';
    state.result = state.status;
    state.event = state.status === 'won' ? 'Clear · 10-shot / 90-second shift complete' : 'Missed the clear · shift over';
    cue(state.status === 'won' ? 'clear' : 'loss');
    if (state.best >= 3000 && !state.unlocks.includes('narrow-counter')) state.unlocks.push('narrow-counter');
  }
  function launch(angle, speed) {
    if (state.status !== 'playing' || state.inFlight || state.returnTime > 0 || state.shots >= MAX_SHOTS) return;
    state.aimAngle = clamp(angle, -0.78, 0.78);
    state.power = clamp(speed, 4, 15);
    state.shots += 1;
    state.inFlight = true;
    state.flightElapsed = 0;
    state.bankedThisCoin = false;
    state.scoredThisCoin = false;
    state.hitLatch = { bank: false, crossing: false };
    state.ball = { x: START.x, z: START.z, vx: Math.sin(state.aimAngle) * state.power, vz: -Math.cos(state.aimAngle) * state.power };
    state.event = `Shot ${state.shots} · coin released`;
    cue('flick');
  }
  function resetRun() {
    const best = state.best;
    const unlocks = [...state.unlocks];
    state = freshState(runSeed, runVariant, { best, unlocks });
    cue('restart');
  }
  function step(input, dtSeconds) {
    if (Math.abs(dtSeconds - DT) > 1e-10) throw new Error('Loose Change requires the fixed 1/60-second simulation step.');
    const held = new Set(input?.held ?? []);
    const pressed = new Set(input?.pressed ?? []);
    const released = new Set(input?.released ?? []);
    const pointer = input?.pointer ?? null;
    if (pressed.has('KeyR')) { resetRun(); return snapshot(); }
    if (state.status !== 'playing') return snapshot();
    state.elapsed += DT;
    if (state.elapsed + 1e-9 >= MAX_TIME) state.elapsed = MAX_TIME;
    state.timeLeft = Math.max(0, MAX_TIME - state.elapsed);
    if (held.has('ArrowLeft')) state.aimAngle -= DT * 0.95;
    if (held.has('ArrowRight')) state.aimAngle += DT * 0.95;
    if (held.has('ArrowUp')) state.power += DT * 6;
    if (held.has('ArrowDown')) state.power -= DT * 6;
    state.aimAngle = clamp(state.aimAngle, -0.78, 0.78);
    state.power = clamp(state.power, 4, 15);
    if (pressed.has('Space')) { state.charging = true; state.chargeSeconds = 0; }
    if (state.charging && held.has('Space')) state.chargeSeconds = Math.min(1, state.chargeSeconds + DT);
    if (released.has('Space') && state.charging) {
      const speed = state.power + 6 * state.chargeSeconds;
      state.charging = false; state.chargeSeconds = 0;
      launch(state.aimAngle, speed);
    }
    if (pointer?.pressed && !state.inFlight && state.returnTime <= 0) state.drag = { x: pointer.x, y: pointer.y, dx: 0, dy: 0 };
    if (pointer?.down && state.drag) {
      state.drag.dx = clamp(pointer.x - state.drag.x, -1.5, 1.5);
      state.drag.dy = clamp(pointer.y - state.drag.y, -1.5, 1.5);
      const length = Math.hypot(state.drag.dx, state.drag.dy);
      if (length > 0.02) {
        state.aimAngle = clamp(Math.atan2(state.drag.dx, state.drag.dy), -0.78, 0.78);
        state.power = clamp(4 + 11 * length, 4, 15);
      }
    }
    if (pointer?.released && state.drag) {
      const { dx, dy } = state.drag;
      const length = Math.hypot(dx, dy);
      state.drag = null;
      if (length >= 0.12) launch(Math.atan2(dx, dy), 4 + 11 * length);
    }
    if (state.inFlight) integrate();
    else if (state.returnTime > 0) {
      state.returnTime = Math.max(0, state.returnTime - DT);
      const t = 1 - state.returnTime / 0.55;
      state.ball.x += (START.x - state.ball.x) * Math.min(1, DT / Math.max(DT, state.returnTime));
      state.ball.z += (START.z - state.ball.z) * Math.min(1, DT / Math.max(DT, state.returnTime));
      if (state.returnTime === 0) { state.ball = { ...START, vx: 0, vz: 0 }; state.bankedThisCoin = false; state.scoredThisCoin = false; }
    }
    if (state.timeLeft <= 0 && !state.inFlight) endRun();
    return snapshot();
  }
  function integrate() {
    state.flightElapsed += DT;
    const prior = { x: state.ball.x, z: state.ball.z };
    state.ball.vz += 0.08 * DT;
    state.ball.vx *= Math.exp(-0.10 * DT);
    state.ball.vz *= Math.exp(-0.035 * DT);
    state.ball.x += state.ball.vx * DT;
    state.ball.z += state.ball.vz * DT;
    // Continuous side/back rail contacts keep the coin inside the physical counter.
    const tableX = state.narrowLayout ? 3.8 : TABLE_X;
    if (state.ball.x < -tableX + COIN_RADIUS) { state.ball.x = -tableX + COIN_RADIUS; state.ball.vx = Math.abs(state.ball.vx) * 0.78; }
    if (state.ball.x > tableX - COIN_RADIUS) { state.ball.x = tableX - COIN_RADIUS; state.ball.vx = -Math.abs(state.ball.vx) * 0.78; }
    if (state.ball.z < TABLE_Z_MIN + COIN_RADIUS) { state.ball.z = TABLE_Z_MIN + COIN_RADIUS; state.ball.vz = Math.abs(state.ball.vz) * 0.78; }
    if (state.ball.z > TABLE_Z_MAX - COIN_RADIUS) { state.ball.z = TABLE_Z_MAX - COIN_RADIUS; state.ball.vz = -Math.abs(state.ball.vz) * 0.78; }
    // The bank bumper is a solid face, not a selected lane or button reward.
    if (!state.hitLatch.bank && state.ball.vx > 0 && prior.x < BANK_FACE_X - COIN_RADIUS && state.ball.x >= BANK_FACE_X - COIN_RADIUS && state.ball.z >= BANK_Z_MIN && state.ball.z <= BANK_Z_MAX) {
      state.ball.x = BANK_FACE_X - COIN_RADIUS;
      state.ball.vx = -Math.abs(state.ball.vx) * 0.88;
      state.ball.vz *= 0.96;
      state.hitLatch.bank = true;
      state.bankedThisCoin = true;
      state.contactLog.push({ shot: state.shots, contact: 'Bank bumper', position: [state.ball.x, state.ball.z], elapsed: state.elapsed });
      state.event = 'Bank bumper contact · rebound';
      cue('bumper-contact');
    }
    if (!state.hitLatch.bank && state.ball.vx < 0 && prior.x > BANK_FACE_X + COIN_RADIUS && state.ball.x <= BANK_FACE_X + COIN_RADIUS && state.ball.z >= BANK_Z_MIN && state.ball.z <= BANK_Z_MAX) {
      state.ball.x = BANK_FACE_X + COIN_RADIUS;
      state.ball.vx = Math.abs(state.ball.vx) * 0.88;
      state.ball.vz *= 0.96;
      state.hitLatch.bank = true;
      state.bankedThisCoin = true;
      state.contactLog.push({ shot: state.shots, contact: 'Bank bumper', position: [state.ball.x, state.ball.z], elapsed: state.elapsed });
      state.event = 'Bank bumper contact · rebound';
      cue('bumper-contact');
    }
    if (Math.abs(state.ball.x - BANK_FACE_X) > 0.55) state.hitLatch.bank = false;
    const crossingUnlocked = state.score >= 1500 || state.unlocks.includes('crossing-bumper');
    if (crossingUnlocked) {
      const bx = 0.85 * Math.sin((state.elapsed + (state.seed % 7) * 0.11) * 1.6);
      const bz = -1.75;
      if (!state.hitLatch.crossing && Math.abs(state.ball.z - bz) <= 0.33 + COIN_RADIUS && Math.abs(state.ball.x - bx) <= 1.75) {
        state.ball.z = state.ball.vz < 0 ? bz + 0.33 + COIN_RADIUS : bz - 0.33 - COIN_RADIUS;
        state.ball.vz = -state.ball.vz * 0.82;
        state.hitLatch.crossing = true;
        state.bankedThisCoin = true;
        state.contactLog.push({ shot: state.shots, contact: 'Crossing bumper', position: [state.ball.x, state.ball.z], elapsed: state.elapsed });
        state.event = 'Crossing bumper contact · rebound';
        cue('crossing-contact');
      } else if (Math.abs(state.ball.z - bz) > 0.55) state.hitLatch.crossing = false;
    }
    const fixedDistance = Math.hypot(state.ball.x - FIXED_CUP.x, state.ball.z - FIXED_CUP.z);
    if (fixedDistance <= FIXED_CUP.radius) {
      const bank = state.bankedThisCoin;
      finishShot(bank ? 'bank' : 'direct', bank ? 250 : 100, bank ? 'Bank sink' : 'Direct sink');
      return;
    }
    const slideUnlocked = state.score >= 500 || state.unlocks.includes('sliding-cup');
    if (slideUnlocked) {
      const slideX = 1.4 + 0.1 * Math.sin((state.elapsed + (state.seed % 11) * 0.17) * 1.05);
      if (Math.hypot(state.ball.x - slideX, state.ball.z - FIXED_CUP.z) <= FIXED_CUP.radius) {
        if (state.bankedThisCoin) finishShot('jackpot', 500, 'Jackpot bank');
        else finishShot('graze', 0, 'Sliding cup graze · coin returned');
        return;
      }
    }
    if (state.ball.z <= TABLE_Z_MIN + 0.15 && !state.scoredThisCoin) {
      finishShot('miss', 0, 'Miss · coin returned · chain reset');
      return;
    }
    if (state.flightElapsed >= 2.5 && state.inFlight) finishShot('miss', 0, 'Miss · coin returned · recovery ready');
    if (Math.hypot(state.ball.x - prior.x, state.ball.z - prior.z) > 2) throw new Error('Physics integration exceeded stable step bounds.');
  }
  function save() {
    return { schemaVersion: 1, slug: definition.slug, state: copy(state) };
  }
  return {
    step, snapshot, save,
    startChallenge(challenge = 'narrow-counter') {
      if (challenge !== 'narrow-counter' || !state.unlocks.includes('narrow-counter')) return false;
      const best = state.best;
      const unlocks = [...state.unlocks];
      runVariant = challenge;
      state = freshState(runSeed, challenge, { best, unlocks });
      cue('challenge-start');
      state.event = 'Narrow counter challenge · rails close in. Ten shots, same scoring rules.';
      return true;
    },
  };
}

export const fixedStepSeconds = DT;
