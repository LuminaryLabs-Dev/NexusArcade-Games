export const definition = Object.freeze({
  slug: 'third-bell',
  title: 'Third Bell',
  seconds: 120,
  controls: Object.freeze([
    'Choose a rope with Digit1, Digit2, or Digit3 (or press in the left, center, or right third of the scene).',
    'Press and hold Space (or pointer down) to pull; release on the cue pulse. A held control never rings by itself.',
    'Press R after a failed phrase to rehearse it. A rehearsal replaces that phrase result only when it improves it.'
  ])
});

const DT = 1 / 60;
const TICKS = 60;
const RUN_TICKS = definition.seconds * TICKS;
const CUES_PER_PHRASE = 8;
const PHRASES = 3;
const GOOD_WINDOW = 18;
const PERFECT_WINDOW = 6;
// Show the target two seconds before the strike; the scoring window remains
// fixed at ±18 ticks, so the earlier cue changes teaching time only.
const CUE_LEAD = 120;
const PULL_MIN = 12;
const PULL_MAX = 84;
const ROPE_NAMES = ['one', 'two', 'three'];
const BELL_NODE_NAMES = ROPE_NAMES.map(n => `Bell ${n}`);
const ROPE_NODE_NAMES = ROPE_NAMES.map(n => `Rope ${n}`);
const BASE_X = [-3, 0, 3];
const BASE_Y = 1.15;
const BASE_Z = -1;
const ROPE_TOP_Y = 2.65;
const CUE_INTERVAL = 168;
const FIRST_CUE_OFFSET = 120;
const MAX_FRAME_STEPS = RUN_TICKS;

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const finite = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;
const inputSet = value => new Set(Array.isArray(value) ? value.filter(v => typeof v === 'string') : []);
const deepClone = value => JSON.parse(JSON.stringify(value));

function stableSeed(value) {
  const text = String(value);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const cueIntervalFor = state => state.variant === 'faster-meter' ? 138 : CUE_INTERVAL;

function seededSequence(seed, phrase, variant = 'standard') {
  const offset = stableSeed(`${seed}:${phrase}`) % 3;
  if (phrase === 1 && variant === 'alternating-ropes') return [0, 2, 0, 2, 0, 2, 0, 2];
  if (phrase === 1 && (variant === 'crossing-pattern' || variant === 'faster-meter')) return [1, 0, 2, 1, 2, 0, 1, 2].map((n, i) => (n + offset + (i % 2)) % 3);
  if (phrase === 1) return Array(CUES_PER_PHRASE).fill(0);
  if (phrase === 2) return Array.from({ length: CUES_PER_PHRASE }, (_, i) => ((i % 2) ? 2 : 0) ^ (offset === 2 ? 2 : 0));
  const crossing = [1, 0, 2, 1, 2, 0, 1, 2];
  return crossing.map((n, i) => (n + offset + (i % 2)) % 3);
}

function initialRopes(seed) {
  const h = stableSeed(seed);
  return ROPE_NAMES.map((_, i) => ({
    angle: [0.075, -0.105, 0.135][i] + (((h >>> (i * 3)) & 7) - 3) * 0.004,
    velocity: [0.22, -0.17, 0.11][i],
    slack: [0.18, 0.42, 0.63][i],
    recovery: 0,
    lastPull: 0
  }));
}

function freshState(seed, variant, careerUnlocks = []) {
  return {
    schemaVersion: 1,
    slug: definition.slug,
    seed,
    variant,
    careerUnlocks: [...careerUnlocks],
    tick: 0,
    phraseAttemptStart: FIRST_CUE_OFFSET,
    accumulator: 0,
    status: 'playing',
    phrase: 1,
    cueIndex: 0,
    cueSerial: 0,
    phraseAttempt: 0,
    attemptScore: 0,
    attemptStreak: 0,
    bestPhraseScores: [0, 0, 0],
    phraseRecorded: [false, false, false],
    ropes: initialRopes(seed),
    selectedBell: 0,
    activePull: null,
    event: 'Listen for the first cue · pull then release.',
    eventSerial: 0,
    lastOutcome: null,
    pendingPressed: [],
    pendingReleased: [],
    pendingPointer: null
  };
}

function validSaved(saved, seed, variant) {
  if (!saved || saved.schemaVersion !== 1 || saved.slug !== definition.slug || saved.seed !== seed || saved.variant !== variant) return false;
  if (!Number.isInteger(saved.tick) || saved.tick < 0 || saved.tick > RUN_TICKS) return false;
  if (!Number.isInteger(saved.phrase) || saved.phrase < 1 || saved.phrase > PHRASES) return false;
  if (!Number.isInteger(saved.cueIndex) || saved.cueIndex < 0 || saved.cueIndex > CUES_PER_PHRASE) return false;
  if (!Array.isArray(saved.bestPhraseScores) || saved.bestPhraseScores.length !== 3 || saved.bestPhraseScores.some(n => !Number.isInteger(n) || n < 0 || n > 950)) return false;
  if (!Array.isArray(saved.phraseRecorded) || saved.phraseRecorded.length !== 3 || saved.phraseRecorded.some(v => typeof v !== 'boolean')) return false;
  if (!Array.isArray(saved.ropes) || saved.ropes.length !== 3 || !['playing', 'won', 'lost'].includes(saved.status)) return false;
  if (saved.ropes.some(r => !r || !['angle', 'velocity', 'slack', 'recovery', 'lastPull'].every(k => Number.isFinite(r[k])) || r.recovery < 0 || r.slack < 0 || r.slack > 1)) return false;
  if (!Number.isInteger(saved.selectedBell) || saved.selectedBell < 0 || saved.selectedBell > 2) return false;
  if (saved.activePull !== null && (!saved.activePull || !Number.isInteger(saved.activePull.bell) || saved.activePull.bell < 0 || saved.activePull.bell > 2 || !Number.isInteger(saved.activePull.startTick) || saved.activePull.startTick > saved.tick || !Number.isInteger(saved.activePull.ticks) || !['keyboard', 'pointer'].includes(saved.activePull.source))) return false;
  if (!Number.isInteger(saved.phraseAttemptStart) || !Number.isInteger(saved.attemptScore) || saved.attemptScore < 0 || !Number.isInteger(saved.attemptStreak) || saved.attemptStreak < 0) return false;
  return true;
}

function getCueTarget(state) {
  if (state.phrase > PHRASES || state.cueIndex >= CUES_PER_PHRASE) return null;
  const phraseStart = state.phraseAttemptStart ?? (FIRST_CUE_OFFSET + (state.phrase - 1) * CUES_PER_PHRASE * cueIntervalFor(state));
  return phraseStart + state.cueIndex * cueIntervalFor(state);
}

function pointerBell(pointer) {
  if (!pointer || !Number.isFinite(pointer.x)) return null;
  return pointer.x < -1 / 3 ? 0 : pointer.x > 1 / 3 ? 2 : 1;
}

export function createMechanic({ seed = 1, variant = 'standard', saved = null } = {}) {
  const normalizedSeed = typeof seed === 'number' && Number.isFinite(seed) ? Math.trunc(seed) : String(seed);
  const normalizedVariant = ['standard', 'muted', 'alternating-ropes', 'crossing-pattern', 'faster-meter'].includes(variant) ? variant : 'standard';
  let state = validSaved(saved, normalizedSeed, normalizedVariant) ? deepClone(saved) : freshState(normalizedSeed, normalizedVariant);
  if (!Array.isArray(state.careerUnlocks)) state.careerUnlocks = [];
  state.careerUnlocks = state.careerUnlocks.filter(x => ['alternating-ropes', 'crossing-pattern', 'faster-meter'].includes(x));
  if (!Number.isFinite(state.accumulator) || state.accumulator < 0 || state.accumulator >= DT) state.accumulator = 0;
  if (!Number.isInteger(state.phraseAttemptStart)) state.phraseAttemptStart = FIRST_CUE_OFFSET + (state.phrase - 1) * CUES_PER_PHRASE * cueIntervalFor(state);

  const bankedScore = () => state.bestPhraseScores.reduce((a, b) => a + b, 0);
  const unlocks = () => {
    const result = new Set(state.careerUnlocks);
    if (state.bestPhraseScores[0] >= 400) result.add('alternating-ropes');
    if (state.phraseRecorded[1] && state.bestPhraseScores[0] + state.bestPhraseScores[1] >= 900) result.add('crossing-pattern');
    if (bankedScore() >= 2400) result.add('faster-meter');
    return [...result];
  };
  const currentCue = () => {
    const targetTick = getCueTarget(state);
    if (targetTick === null) return null;
    const bells = seededSequence(normalizedSeed, state.phrase, state.variant);
    const bell = bells[state.cueIndex];
    const delta = targetTick - state.tick;
    if (delta > CUE_LEAD || delta < -GOOD_WINDOW) return null;
    return {
      kind: delta > PERFECT_WINDOW ? 'anticipation' : 'strike',
      serial: state.cueSerial + 1,
      targetTick,
      bell: bell + 1,
      ticksToStrike: delta
    };
  };
  const setEvent = (event, outcome = null) => {
    state.event = event;
    state.lastOutcome = outcome;
    state.eventSerial++;
  };
  const beginPhrase = (phrase, tick, rehearsal = false) => {
    state.phrase = phrase;
    state.phraseAttempt++;
    state.cueIndex = 0;
    state.cueSerial++;
    state.phraseAttemptStart = tick + FIRST_CUE_OFFSET;
    state.attemptScore = 0;
    state.attemptStreak = 0;
    state.activePull = null;
    setEvent(rehearsal ? `Rehearsal · phrase ${phrase} · replace your score only with a better result.` : `Phrase ${phrase} · watch the swinging ropes.`, { kind: rehearsal ? 'rehearsal' : 'phrase' });
  };
  const finishPhrase = () => {
    const index = state.phrase - 1;
    state.phraseRecorded[index] = true;
    const previous = state.bestPhraseScores[index];
    const improved = state.attemptScore > previous;
    if (improved) state.bestPhraseScores[index] = state.attemptScore;
    const score = bankedScore();
    const phraseScore = state.bestPhraseScores[index];
    if (state.bestPhraseScores[0] >= 400 && !state.careerUnlocks.includes('alternating-ropes')) state.careerUnlocks.push('alternating-ropes');
    if (state.phraseRecorded[1] && state.bestPhraseScores[0] + state.bestPhraseScores[1] >= 900 && !state.careerUnlocks.includes('crossing-pattern')) state.careerUnlocks.push('crossing-pattern');
    if (bankedScore() >= 2400 && !state.careerUnlocks.includes('faster-meter')) state.careerUnlocks.push('faster-meter');
    state.cueIndex = CUES_PER_PHRASE;
    state.activePull = null;
    if (state.phrase === 1 && phraseScore < 400) {
      setEvent(`Phrase 1 banked ${phraseScore}; 400 is required to unlock alternating ropes. Press R to rehearse.`, { kind: 'gate', improved });
      return;
    }
    if (state.phrase === 2 && state.bestPhraseScores[0] + state.bestPhraseScores[1] < 900) {
      setEvent(`Phrases 1–2 total ${score}; 900 is required to unlock the crossing pattern. Press R to rehearse phrase 2.`, { kind: 'gate', improved });
      return;
    }
    if (state.phrase === 3) {
      if (score >= 1600) {
        state.status = 'won';
        setEvent(`Three phrases complete · ${score} banked · Third Bell clear.`, { kind: 'won', improved });
      } else {
        setEvent(`Three phrases banked ${score}; 1,600 clears the run. Press R to rehearse phrase 3.`, { kind: 'gate', improved });
      }
      return;
    }
    const next = state.phrase + 1;
    setEvent(`Phrase ${state.phrase} banked ${phraseScore}${improved ? ' · new best' : ' · best retained'} · phrase ${next} begins.`, { kind: 'phrase-complete', improved });
    beginPhrase(next, state.tick);
  };
  const missCue = reason => {
    if (state.cueIndex >= CUES_PER_PHRASE || state.phrase > PHRASES) return;
    state.attemptStreak = 0;
    state.activePull = null;
    state.cueIndex++;
    state.cueSerial++;
    setEvent(`Miss · ${reason} · no points.`, { kind: 'miss', reason });
    if (state.cueIndex >= CUES_PER_PHRASE) finishPhrase();
  };
  const strike = (bell, errorTicks, pullTicks) => {
    const target = seededSequence(normalizedSeed, state.phrase, state.variant)[state.cueIndex];
    const targetTick = getCueTarget(state);
    const rope = state.ropes[bell];
    const recovered = rope.recovery <= 0 && Math.abs(rope.angle) <= 0.16 && Math.abs(rope.velocity) <= 0.35;
    const impact = () => {
      rope.velocity += (bell === 1 ? -1 : 1) * Math.min(0.9, pullTicks / 90);
      rope.slack = clamp(rope.slack + 0.45, 0, 1);
    };
    if (bell !== target) { impact(); return missCue(`wrong rope; Bell ${target + 1} was cued`); }
    if (!recovered) { impact(); return missCue(`Bell ${bell + 1} had not returned`); }
    if (pullTicks < PULL_MIN || pullTicks > PULL_MAX) { impact(); return missCue('pull was too short or held too long'); }
    const absError = Math.abs(errorTicks);
    if (absError > GOOD_WINDOW) { impact(); return missCue('release was outside the cue window'); }
    let points;
    let kind;
    if (absError <= PERFECT_WINDOW) {
      state.attemptStreak++;
      const bonus = state.attemptStreak > 0 && state.attemptStreak % 5 === 0 ? 150 : 0;
      points = 100 + bonus;
      kind = 'perfect';
    } else {
      state.attemptStreak = 0;
      points = 50;
      kind = 'good';
    }
    state.attemptScore += points;
    impact();
    state.cueIndex++;
    state.cueSerial++;
    rope.velocity += (bell === 1 ? -1 : 1) * Math.min(1.9, 0.55 + pullTicks / 60);
    rope.recovery = 28;
    rope.lastPull = pullTicks;
    setEvent(`${kind === 'perfect' ? 'Perfect' : 'Good'} · Bell ${bell + 1} · +${points}${points === 250 ? ' · fifth-perfect bonus' : ''}.`, { kind, points, bell: bell + 1, errorTicks, targetTick });
    if (state.cueIndex >= CUES_PER_PHRASE) finishPhrase();
  };
  const selectedByKeys = pressed => {
    if (pressed.has('Digit1')) state.selectedBell = 0;
    else if (pressed.has('Digit2')) state.selectedBell = 1;
    else if (pressed.has('Digit3')) state.selectedBell = 2;
  };
  const startPull = bell => {
    if (state.status !== 'playing' || state.activePull) return;
    const cue = currentCue();
    if (!cue) {
      setEvent('No live cue · wait for the visual pulse before pulling.', { kind: 'idle-pull' });
      return;
    }
    const rope = state.ropes[bell];
    if (rope.recovery > 0 || Math.abs(rope.angle) > 0.4) {
      setEvent(`Bell ${bell + 1} is still swinging back · wait for the rope to return.`, { kind: 'recovering', bell: bell + 1 });
      return;
    }
    state.selectedBell = bell;
    state.activePull = { bell, startTick: state.tick, ticks: 0, direction: bell === 1 ? -1 : 1, source: 'keyboard' };
    setEvent(`Pulling Bell ${bell + 1} · release on the pulse.`, { kind: 'pull' });
  };
  const startPointerPull = pointer => {
    const bell = pointerBell(pointer);
    if (bell === null) return;
    state.selectedBell = bell;
    if (pointer.pressed) startPull(bell);
    if (state.activePull && pointer.down) state.activePull.source = 'pointer';
  };
  const resolveRelease = () => {
    if (!state.activePull) return;
    const pull = state.activePull;
    const elapsed = state.tick - pull.startTick;
    const target = getCueTarget(state);
    const error = target === null ? Infinity : state.tick - target;
    const rope = state.ropes[pull.bell];
    state.activePull = null;
    if (target === null || error < -GOOD_WINDOW || error > GOOD_WINDOW) {
      rope.velocity += pull.direction * Math.min(0.9, elapsed / 90);
      rope.slack = clamp(rope.slack + 0.45, 0, 1);
      if (target !== null && error > GOOD_WINDOW) missCue('release was outside the cue window');
      else setEvent('Rope released · no live strike, no points.', { kind: 'early-release' });
      return;
    }
    strike(pull.bell, error, elapsed);
  };
  const rehearse = () => {
    if (state.status !== 'playing' || state.cueIndex < CUES_PER_PHRASE) return;
    let phrase = state.phrase;
    if (phrase === 1 && state.bestPhraseScores[0] >= 400) phrase = 2;
    else if (phrase === 2 && state.bestPhraseScores[0] + state.bestPhraseScores[1] >= 900) phrase = 3;
    else if (phrase === 3 && state.bestPhraseScores[0] + state.bestPhraseScores[1] + state.bestPhraseScores[2] >= 1600) {
      setEvent('Run already cleared · rehearsal cannot change the banked result.', { kind: 'locked' });
      return;
    }
    beginPhrase(phrase, state.tick, true);
  };
  const applyEdges = (pressed, released, pointer) => {
    selectedByKeys(pressed);
    if (pressed.has('KeyR')) rehearse();
    if (pointer?.pressed) startPointerPull(pointer);
    if (pressed.has('Space')) startPull(state.selectedBell);
    if (pointer?.released && state.activePull?.source === 'pointer') resolveRelease();
    if (released.has('Space') && state.activePull?.source === 'keyboard') resolveRelease();
  };
  const tickOne = (pressed, released, held, pointer) => {
    if (state.status !== 'playing') return;
    if (pressed.size || released.size || pointer?.pressed || pointer?.released) applyEdges(pressed, released, pointer);
    if (state.activePull) {
      const stillHeld = state.activePull.source === 'pointer' ? Boolean(pointer?.down) : held.has('Space');
      if (!stillHeld) {
        state.activePull = null;
        setEvent('Pull canceled · no release event, no points.', { kind: 'canceled-pull' });
      } else if (stillHeld) {
        state.activePull.ticks++;
        const rope = state.ropes[state.activePull.bell];
        const acceleration = state.activePull.direction * 1.35;
        rope.velocity += acceleration * DT;
        rope.slack = Math.max(0, rope.slack - DT * 1.5);
      }
    }
    for (let i = 0; i < state.ropes.length; i++) {
      const rope = state.ropes[i];
      const omega = [2.5, 2.85, 3.15][i];
      const damping = [2.5, 2.8, 3.1][i];
      const acceleration = -(omega * omega) * rope.angle - damping * rope.velocity;
      rope.velocity += acceleration * DT;
      rope.angle += rope.velocity * DT;
      rope.angle = clamp(rope.angle, -0.58, 0.58);
      if (rope.recovery > 0) rope.recovery--;
      rope.slack = clamp(rope.slack + (0.5 - rope.slack) * DT * 0.35 + Math.abs(rope.angle) * DT * 0.15, 0, 1);
    }
    state.tick++;
    if (state.tick >= RUN_TICKS) {
      state.status = bankedScore() >= 1600 ? 'won' : 'lost';
      setEvent(state.status === 'won' ? '120-second run · score goal reached.' : '120 seconds · run over.', { kind: state.status });
      state.activePull = null;
      return;
    }
    const target = getCueTarget(state);
    if (target !== null && state.tick > target + GOOD_WINDOW) missCue('cue passed without a clean release');
  };

  const step = (input = {}, dtSeconds = DT) => {
    if (state.status !== 'playing' && inputSet(input.pressed).has('KeyR')) {
      const bestPhraseScores = [...state.bestPhraseScores];
      const phraseRecorded = [...state.phraseRecorded];
      state = freshState(normalizedSeed, normalizedVariant);
      state.bestPhraseScores = bestPhraseScores;
      state.phraseRecorded = phraseRecorded;
      input = { ...input, pressed: (Array.isArray(input.pressed) ? input.pressed : []).filter(code => code !== 'KeyR') };
    }
    const held = inputSet(input.held);
    const pressed = inputSet(input.pressed);
    const released = inputSet(input.released);
    state.pendingPressed = [...new Set([...state.pendingPressed, ...pressed])];
    state.pendingReleased = [...new Set([...state.pendingReleased, ...released])];
    const p = input.pointer && typeof input.pointer === 'object' ? {
      x: clamp(finite(input.pointer.x), -1, 1),
      y: clamp(finite(input.pointer.y), -1, 1),
      down: Boolean(input.pointer.down),
      pressed: Boolean(input.pointer.pressed),
      released: Boolean(input.pointer.released)
    } : null;
    if (p?.pressed || p?.released) state.pendingPointer = p;
    else if (p && state.pendingPointer) state.pendingPointer = { ...state.pendingPointer, x: p.x, y: p.y, down: p.down };
    const dt = clamp(finite(dtSeconds), 0, definition.seconds);
    state.accumulator += dt;
    let count = Math.min(MAX_FRAME_STEPS, Math.floor((state.accumulator + 1e-10) / DT));
    if (count > 0) {
      const pressEdges = new Set(state.pendingPressed);
      const releaseEdges = new Set(state.pendingReleased);
      const pointerEdges = state.pendingPointer;
      state.pendingPressed = [];
      state.pendingReleased = [];
      state.pendingPointer = null;
      state.accumulator -= count * DT;
      state.accumulator = Math.max(0, state.accumulator);
      for (let i = 0; i < count; i++) tickOne(i === 0 ? pressEdges : new Set(), i === 0 ? releaseEdges : new Set(), held, i === 0 ? (pointerEdges ?? p) : p);
    }
    return snapshot();
  };
  const poseFor = (index, bell) => {
    const x0 = BASE_X[index];
    const angle = bell.angle;
    const length = 0.9;
    const x = x0 + Math.sin(angle) * length;
    const y = BASE_Y + Math.cos(angle) * length;
    return {
      position: [x, y, BASE_Z],
      rotation: [0, 0, angle],
      visible: true
    };
  };
  const ropePoseFor = (index, bell) => {
    const angle = bell.angle;
    const length = 0.75;
    return {
      position: [BASE_X[index] + Math.sin(angle) * length * 0.5, ROPE_TOP_Y - Math.cos(angle) * length * 0.5, BASE_Z],
      rotation: [0, 0, angle],
      visible: true
    };
  };
  const snapshot = () => {
    const cue = currentCue();
    const poses = {};
    for (let i = 0; i < 3; i++) {
      poses[BELL_NODE_NAMES[i]] = poseFor(i, state.ropes[i]);
      poses[ROPE_NODE_NAMES[i]] = ropePoseFor(i, state.ropes[i]);
    }
    return {
      score: bankedScore(),
      variant: state.variant,
      status: state.status,
      timeLeft: Math.max(0, definition.seconds - state.tick / TICKS),
      event: state.event,
      eventSerial: state.eventSerial,
      unlocks: unlocks(),
      poses,
      cue: cue ? { kind: cue.kind, serial: cue.serial } : null,
      hud: {
        tick: state.tick,
        phrase: state.phrase,
        cueNumber: state.cueIndex + 1,
        targetBell: cue?.bell ?? null,
        ticksToStrike: cue?.ticksToStrike ?? null,
        cueTargetTick: cue?.targetTick ?? null,
        attemptScore: state.attemptScore,
        attemptStreak: state.attemptStreak,
        bestPhraseScores: [...state.bestPhraseScores],
        selectedBell: state.selectedBell + 1,
        pullingBell: state.activePull ? state.activePull.bell + 1 : null,
        pullTicks: state.activePull?.ticks ?? 0,
        ropes: state.ropes.map((r, i) => ({ bell: i + 1, angle: r.angle, velocity: r.velocity, slack: r.slack, recoveryTicks: r.recovery, returned: r.recovery <= 0 && Math.abs(r.angle) <= 0.16 && Math.abs(r.velocity) <= 0.35 })),
        lastOutcome: state.lastOutcome ? { ...state.lastOutcome } : null,
        muted: state.variant === 'muted'
      }
    };
  };
  const startChallenge = (challenge) => {
    if (!['alternating-ropes', 'crossing-pattern', 'faster-meter'].includes(challenge) || !unlocks().includes(challenge)) return false;
    const earned = unlocks();
    state = freshState(normalizedSeed, challenge, earned);
    setEvent(`New challenge · ${challenge.replaceAll('-', ' ')} pattern.`, { kind: 'challenge-start', variant: challenge });
    return true;
  };
  const save = () => deepClone({
    schemaVersion: 1, slug: definition.slug, seed: normalizedSeed, variant: state.variant,
    tick: state.tick, accumulator: state.accumulator, status: state.status, phrase: state.phrase,
    cueIndex: state.cueIndex, cueSerial: state.cueSerial, phraseAttempt: state.phraseAttempt,
    phraseAttemptStart: state.phraseAttemptStart, attemptScore: state.attemptScore,
    attemptStreak: state.attemptStreak, bestPhraseScores: [...state.bestPhraseScores], phraseRecorded: [...state.phraseRecorded],
    careerUnlocks: [...state.careerUnlocks],
    ropes: state.ropes.map(r => ({ ...r })), selectedBell: state.selectedBell,
    activePull: state.activePull ? { ...state.activePull } : null, event: state.event,
    eventSerial: state.eventSerial, lastOutcome: state.lastOutcome ? { ...state.lastOutcome } : null,
    pendingPressed: [...state.pendingPressed], pendingReleased: [...state.pendingReleased],
    pendingPointer: state.pendingPointer ? { ...state.pendingPointer } : null
  });
  return Object.freeze({ step, snapshot, save, startChallenge });
}
