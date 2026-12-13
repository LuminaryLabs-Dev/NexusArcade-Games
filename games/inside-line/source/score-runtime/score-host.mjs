import { definition as looseChangeDefinition, createMechanic as createLooseChangeMechanic, fixedStepSeconds } from './score-mechanics/loose-change.mjs';
import { definition as insideLineDefinition, createMechanic as createInsideLineMechanic } from './score-mechanics/inside-line.mjs';
import { definition as spillKitDefinition, createMechanic as createSpillKitMechanic } from './score-mechanics/spill-kit.mjs';
import { definition as thirdBellDefinition, createMechanic as createThirdBellMechanic } from './score-mechanics/third-bell.mjs';
import { definition as wetPaintDefinition, createMechanic as createWetPaintMechanic } from './score-mechanics/wet-paint.mjs';
import { mountScoreGame as mountLegacyScoreGame } from './score-host-legacy.mjs';
import { installArcadeScoreEngineKit } from './arcade-score-engine-kit.mjs';

// Trusted static registry: game data names a mechanic ID but never supplies a module path.
const MECHANICS = new Map([
  ['loose-change', { definition: looseChangeDefinition, createMechanic: createLooseChangeMechanic, id: 'loose-change/1' }],
  ['inside-line', { definition: insideLineDefinition, createMechanic: createInsideLineMechanic, id: 'inside-line/1' }],
  ['spill-kit', { definition: spillKitDefinition, createMechanic: createSpillKitMechanic, id: 'spill-kit/1' }],
  ['third-bell', { definition: thirdBellDefinition, createMechanic: createThirdBellMechanic, id: 'third-bell/1' }],
  ['wet-paint', { definition: wetPaintDefinition, createMechanic: createWetPaintMechanic, id: 'wet-paint/1' }],
]);
const heldInput = input => ({
  held: input.held,
  pressed: [],
  released: [],
  pointer: input.pointer?.down ? { ...input.pointer, pressed: false, released: false } : null,
});
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const CHALLENGES = Object.freeze({
  'loose-change': [{ unlock: 'narrow-counter', variant: 'narrow-counter', label: 'Narrow Counter' }],
  'inside-line': [{ unlock: 'tight-bowl', variant: 'tight-bowl', label: 'Tight Bowl' }],
  'spill-kit': [
    { unlock: 'crossed-channels', variant: 'crossed-channels', label: 'Crossed Channels' },
    { unlock: 'narrow-rim', variant: 'narrow-rim', label: 'Narrow Rim' },
    { unlock: 'mixed-liquid', variant: 'mixed-liquid', label: 'Mixed Liquid' },
  ],
  'third-bell': [
    { unlock: 'alternating-ropes', variant: 'alternating-ropes', label: 'Alternating Ropes' },
    { unlock: 'crossing-pattern', variant: 'crossing-pattern', label: 'Crossing Pattern' },
    { unlock: 'faster-meter', variant: 'faster-meter', label: 'Faster Meter' },
  ],
  'wet-paint': [{ unlock: 'asymmetric-shop', variant: 'asymmetric-shop', label: 'Asymmetric Shop' }],
});
const ACCESSIBLE_CONTROLS = Object.freeze({
  'loose-change': 'Drag from the coin toward a lane and release to flick; arrow keys aim and change power, Space charges, R restarts, Escape pauses.',
  'inside-line': 'Use left and right arrows to steer the board, Space to pump on the rising right wall, and B to bank at the stripe.',
  'spill-kit': 'Drag to tilt the tray; hold Space to start or pump a pour. Use V to change between overhead and tabletop views.',
  'third-bell': 'Watch the cue, press and hold on the matching left, center, or right rope, then release on the pulse. Digits 1 to 3 select a rope.',
  'wet-paint': 'Hold Space and steer with arrows or drag to move the roller across fresh tiles and toward the painted exit.',
});
const ARENA_POSE_KEYS = Object.freeze({
  'loose-change': ['Left rail', 'Right rail', 'Sliding cup', 'Crossing bumper'],
  'inside-line': ['Low Ledge', 'High Ledge', 'Transfer Rail', 'Bank Stripe'],
  'spill-kit': ['Rim Guide North', 'Cross Channel A', 'Cross Channel B', 'Cross Channel C'],
  'third-bell': ['Bell one', 'Bell two', 'Bell three'],
  'wet-paint': ['Bay 2 Tile 01', 'Bay 2 Tile 02', 'Buffer bay'],
});

export function mountScoreGame(root, scene, slug, options = {}) {
  const mechanicEntry = MECHANICS.get(slug);
  if (!mechanicEntry) return mountLegacyScoreGame(root, scene, slug, options);
  if (scene.nativeScoreGame?.host !== 'score-mechanic-host/1' || scene.nativeScoreGame?.mechanicId !== mechanicEntry.id || scene.nativeScoreGame?.slug !== slug) {
    throw new Error('Scene mechanic descriptor does not match an approved host-side module.');
  }
  return mountMechanicGame(root, scene, mechanicEntry, options);
}

function mountMechanicGame(root, scene, entry, { saveKey = '', view = null, effectsToggle = null, engine = null } = {}) {
  const { definition, createMechanic } = entry;
  const nodeIds = new Map((scene.packet?.assembly?.nodes ?? []).map(node => [node.name, node.id]));
  let saved = null;
  try { saved = saveKey ? JSON.parse(localStorage.getItem(saveKey) || 'null') : null; } catch { saved = null; }
  const mechanicSave = saved?.schema === 'loose-change-engine-save/1' ? saved.mechanic : saved?.schema === 'nexus-arcade-engine-score-save/1' ? saved.mechanic : saved;
  const engineSimulation = engine
    ? installArcadeScoreEngineKit(engine, { slug: entry.definition.slug, mechanicId: entry.id, createMechanic, initialSaved: saved })
    : null;
  const mechanic = engineSimulation ? null : createMechanic({ seed: mechanicSave?.state?.seed ?? mechanicSave?.seed ?? 1, variant: mechanicSave?.state?.variant ?? mechanicSave?.variant ?? 'standard', saved: mechanicSave });
  let previous = engineSimulation?.snapshot() ?? mechanic.snapshot();
  let current = previous;
  for (const name of Object.keys(current.poses)) {
    if (!nodeIds.has(name)) throw new Error(`Mechanic pose has no scene node: ${name}`);
  }
  const objectById = new Map((view?.objects ?? []).map(object => [object.userData?.id, object]));
  const baseScaleById = new Map((view?.objects ?? []).map(object => [object.userData?.id, object.scale.toArray()]));
  const element = (tag, cls, content = '') => { const node = document.createElement(tag); node.className = cls; node.textContent = content; return node; };
  const panel = element('section', 'score-panel');
  panel.setAttribute('aria-label', `${definition.title} game status and controls`);
  const hud = element('div', 'score-hud');
  const score = element('strong', 'score-value');
  const clock = element('span', 'score-clock');
  const controlsText = formatControls(definition.controls);
  const event = element('p', 'score-event', controlsText);
  event.setAttribute('aria-live', 'polite');
  hud.append(score, clock, event);
  const actions = element('div', 'score-actions');
  const footer = element('div', 'score-footer');
  const replay = element('button', 'score-button', 'Overhead replay');
  const challenge = element('button', 'score-button', 'New Challenge locked');
  const sound = element('button', 'score-button', 'Sound: on');
  const lowCost = element('button', 'score-button', 'Low-cost effects: off');
  const cueNote = element('span', 'score-cues', 'Visual cues · sound off');
  replay.type = 'button'; challenge.type = 'button'; sound.type = 'button'; lowCost.type = 'button';
  footer.append(replay, challenge, sound, lowCost, cueNote);
  panel.append(hud, actions, footer);
  root.append(panel);

  const canvas = root.querySelector('canvas');
  if (!canvas) throw new Error('Pinned Engine renderer did not provide the shared Arcade canvas.');
  canvas.tabIndex = 0;
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'crosshair';
  canvas.setAttribute('aria-label', `${definition.title} play field. ${ACCESSIBLE_CONTROLS[entry.definition.slug] ?? formatControls(definition.controls)}`);
  canvas.setAttribute('aria-roledescription', 'interactive game field');
  const heldKeys = new Set();
  const pressedKeys = new Set();
  const releasedKeys = new Set();
  let pointer = null;
  let pointerPressed = false;
  let pointerReleased = false;
  let activePointerId = null;
  const soundPreferenceKey = 'nexus-arcade-score-sound-enabled';
  let soundEnabled = true;
  try { soundEnabled = localStorage.getItem(soundPreferenceKey) !== 'false'; } catch { soundEnabled = true; }
  let audioContext = null;
  let audioRecordDestination = null;
  let audioReady = false;
  let lastEventStamp = current.eventSerial ?? current.cue?.serial ?? 0;
  let lastAudibleThirdCue = null;
  const getAudioContext = () => {
    const Context = window.AudioContext ?? window.webkitAudioContext;
    if (!Context) return null;
    if (!audioContext) {
      audioContext = new Context();
      if (audioContext.createMediaStreamDestination) {
        audioRecordDestination = audioContext.createMediaStreamDestination();
        window.__arcadeScoreAudioStream = audioRecordDestination.stream;
      }
    }
    return audioContext;
  };
  const activateAudio = () => {
    if (!soundEnabled) return;
    const context = getAudioContext();
    if (!context) return;
    context.resume?.().then(() => { audioReady = true; }).catch(() => {});
  };
  const tone = (frequency, duration = 0.09, waveform = 'sine', delay = 0, volume = 0.055, glide = null) => {
    const context = getAudioContext();
    if (!context || !audioReady || !soundEnabled) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (glide) oscillator.frequency.exponentialRampToValueAtTime(glide, start + duration);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    envelope.connect(context.destination);
    if (audioRecordDestination) envelope.connect(audioRecordDestination);
    oscillator.connect(envelope);
    oscillator.start(start); oscillator.stop(start + duration + 0.01);
  };
  const playGameCue = (kind, details = {}) => {
    if (!soundEnabled || !audioReady) return;
    const slug = entry.definition.slug;
    if (slug === 'third-bell') {
      const bell = Number(details.bell ?? current.hud?.targetBell ?? 1);
      const hz = [392, 494, 587][clamp(bell - 1, 0, 2)];
      if (kind === 'perfect' || kind === 'good' || kind === 'bell-cue') {
        tone(hz, kind === 'perfect' ? 0.34 : 0.2, 'sine', 0, 0.075);
        if (kind === 'perfect') tone(hz * 1.5, 0.3, 'sine', 0.045, 0.035);
      } else tone(150, 0.12, 'triangle', 0, 0.045, 75);
      return;
    }
    if (slug === 'spill-kit') {
      if (/drain-filled|shift-won|clean-tray|challenge-start/.test(kind)) { tone(294, 0.16, 'sine'); tone(440, 0.21, 'sine', 0.1); }
      else if (/plate-dropped|liquid-rim|wrong-grate|shift-lost/.test(kind)) tone(118, 0.23, 'triangle', 0, 0.065, 62);
      else if (/pour-start/.test(kind)) { tone(190, 0.22, 'sine', 0, 0.045, 150); tone(165, 0.19, 'sine', 0.1, 0.035, 220); }
      else tone(250, 0.08, 'sine', 0, 0.035);
      return;
    }
    if (slug === 'inside-line') {
      if (/bank|run-clear/.test(kind)) { tone(230, 0.12, 'triangle'); tone(350, 0.16, 'triangle', 0.08); }
      else if (/wipeout|time-expired|lost/.test(kind)) tone(90, 0.18, 'triangle', 0, 0.055, 55);
      else tone(175, 0.075, 'square', 0, 0.025);
      return;
    }
    if (slug === 'wet-paint') {
      if (/bay-open|clean-bonus|won|unlock/.test(kind)) { tone(370, 0.09, 'sine'); tone(554, 0.12, 'sine', 0.07); }
      else if (/skid|lost|gate-closed/.test(kind)) tone(125, 0.13, 'sawtooth', 0, 0.035, 82);
      else tone(445, 0.045, 'triangle', 0, 0.028);
      return;
    }
    if (/jackpot|clear/.test(kind)) { tone(440, 0.1, 'sine'); tone(660, 0.15, 'sine', 0.07); tone(880, 0.2, 'sine', 0.14); }
    else if (/bank|sink/.test(kind)) { tone(330, 0.09, 'sine'); tone(494, 0.13, 'sine', 0.06); }
    else if (/miss|loss/.test(kind)) tone(130, 0.15, 'triangle', 0, 0.045, 68);
    else tone(650, 0.065, 'sine', 0, 0.035);
  };
  const renderSoundState = () => {
    sound.textContent = `Sound: ${soundEnabled ? 'on' : 'off'}`;
    sound.setAttribute('aria-pressed', String(soundEnabled));
    sound.setAttribute('aria-label', soundEnabled ? 'Mute game sound' : 'Enable game sound');
    cueNote.textContent = soundEnabled ? 'Visual + sound cues · mute anytime' : 'Visual cues · sound muted';
    panel.dataset.muted = String(!soundEnabled);
  };
  function pointerPoint(eventObject, { down, pressed, released }) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp(((eventObject.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1),
      y: clamp(1 - ((eventObject.clientY - rect.top) / Math.max(1, rect.height)) * 2, -1, 1),
      down, pressed, released,
    };
  }
  const keyCodes = new Set(['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyB', 'KeyD', 'KeyR', 'KeyS', 'KeyV', 'KeyW', 'Digit1', 'Digit2', 'Digit3']);
  if (engineSimulation) keyCodes.add('Escape');
  let paused = false;
  const keyDown = e => {
    if (!keyCodes.has(e.code)) return;
    e.preventDefault(); e.stopPropagation();
    activateAudio();
    if (engineSimulation && e.code === 'Escape') {
      if (!e.repeat) {
        paused = !paused;
        accumulator = 0;
        lastFrame = performance.now();
        root.dataset.paused = String(paused);
        if (paused) {
          heldKeys.clear(); pressedKeys.clear(); releasedKeys.clear();
          pointer = null; pointerPressed = false; pointerReleased = false; activePointerId = null;
        }
      }
      return;
    }
    if (!e.repeat && !heldKeys.has(e.code)) pressedKeys.add(e.code);
    heldKeys.add(e.code);
  };
  const keyUp = e => {
    if (!keyCodes.has(e.code)) return;
    e.preventDefault(); e.stopPropagation();
    heldKeys.delete(e.code); releasedKeys.add(e.code);
  };
  const pointerDown = e => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    activateAudio();
    activePointerId = e.pointerId;
    canvas.setPointerCapture?.(e.pointerId);
    pointer = pointerPoint(e, { down: true, pressed: true, released: false });
    pointerPressed = true;
  };
  const pointerMove = e => {
    if (activePointerId !== e.pointerId) return;
    pointer = pointerPoint(e, { down: true, pressed: false, released: false });
  };
  const pointerUp = e => {
    if (activePointerId !== e.pointerId) return;
    e.preventDefault(); e.stopPropagation();
    pointer = pointerPoint(e, { down: false, pressed: false, released: true });
    pointerReleased = true;
    activePointerId = null;
  };
  const pointerCancel = e => {
    if (activePointerId !== e.pointerId) return;
    pointer = pointerPoint(e, { down: false, pressed: false, released: true });
    pointerReleased = true;
    activePointerId = null;
  };
  const takeInput = () => {
    const input = {
      held: [...heldKeys], pressed: [...pressedKeys], released: [...releasedKeys],
      pointer: pointer ? { ...pointer, pressed: pointerPressed || pointer.pressed, released: pointerReleased || pointer.released } : null,
    };
    pressedKeys.clear(); releasedKeys.clear(); pointerPressed = false; pointerReleased = false;
    if (pointer && !pointer.down) pointer = null;
    else if (pointer) pointer = { ...pointer, pressed: false, released: false };
    return input;
  };
  window.addEventListener('keydown', keyDown, true);
  window.addEventListener('keyup', keyUp, true);
  window.addEventListener('blur', () => { for (const code of heldKeys) releasedKeys.add(code); heldKeys.clear(); });
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerCancel);

  const cameraProfiles = {
    'loose-change': { position: [-8, 5, 9], target: [0, 0, 0] },
    'inside-line': { position: [16, 18, 45], target: [16, 2, 0] },
    'spill-kit': { position: [0, 14, 0], target: [0, 0, 0] },
    'third-bell': { position: [0, 3.2, 10], target: [0, 1.25, 0] },
    'wet-paint': { position: [0, 11, 14], target: [0, 0, 0] },
  };
  let replayMode = false;
  const setCamera = () => {
    if (!view?.camera) return;
    const roleName = current.cameraRole ?? current.view;
    const role = !replayMode && Array.isArray(scene.cameraRoles)
      ? scene.cameraRoles.find(candidate => candidate.id === roleName)
      : null;
    const boardPosition = current.poses?.Board?.position;
    const profile = role
      ? { position: role.position, target: role.target, up: role.up }
      : replayMode
        ? { position: [0, 16, 0.01], target: [0, 0, 0], up: [0, 0, -1] }
        : entry.definition.slug === 'inside-line' && boardPosition
          ? { position: [boardPosition[0] + 8, boardPosition[1] + 8, 24], target: [boardPosition[0] + 5, 2, 0] }
        : cameraProfiles[entry.definition.slug] ?? { position: [0, 10, 14], target: [0, 0, 0] };
    root.dataset.cameraView = replayMode ? 'overhead-replay' : (role?.id ?? current.cameraRole ?? current.view ?? `${entry.definition.slug}-play`);
    view.camera.position.set(...profile.position);
    view.camera.up.set(...(profile.up ?? [0, 1, 0]));
    view.camera.lookAt(...profile.target);
    view.camera.updateProjectionMatrix(); view.camera.updateMatrixWorld(true);
    replay.textContent = replayMode ? 'Return to play view' : 'Overhead replay';
    replay.setAttribute('aria-pressed', String(replayMode));
    replay.setAttribute('aria-label', replayMode ? 'Return to active play camera' : 'Switch to overhead replay camera');
  };
  setCamera();
  replay.addEventListener('click', () => { replayMode = !replayMode; setCamera(); });
  const availableChallenge = snapshot => {
    const unlocked = new Set(snapshot.unlocks ?? []);
    const choices = (CHALLENGES[entry.definition.slug] ?? []).filter(item => unlocked.has(item.unlock));
    return choices.at(-1) ?? null;
  };
  const updateChallengeButton = () => {
    const option = availableChallenge(current);
    challenge.disabled = !option || !(engineSimulation || typeof mechanic?.startChallenge === 'function');
    challenge.textContent = option ? `New Challenge: ${option.label}` : 'New Challenge locked';
    challenge.title = option ? `Start the earned ${option.label} layout.` : 'Earn a challenge unlock in a run to enable this control.';
    challenge.setAttribute('aria-label', challenge.disabled ? 'New Challenge locked; earn a game unlock first' : `Start new ${option.label} challenge`);
    challenge.classList.toggle('primary', Boolean(option));
  };
  challenge.addEventListener('click', () => {
    activateAudio();
    const option = availableChallenge(current);
    if (!option) return;
    if (engineSimulation) {
      engineSimulation.queueChallenge(option.variant);
      replayMode = false;
      setCamera();
      return;
    }
    if (!mechanic?.startChallenge?.(option.variant)) return;
    replayMode = false;
    previous = current;
    current = mechanic.snapshot();
    playGameCue('challenge-start', { variant: option.variant });
    lastEventStamp = current.eventSerial ?? current.cue?.serial ?? lastEventStamp;
    setCamera();
    save();
    renderHud();
  });
  sound.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    try { localStorage.setItem(soundPreferenceKey, String(soundEnabled)); } catch { /* Sound preference is optional. */ }
    if (soundEnabled) activateAudio();
    renderSoundState();
  });
  let reduced = false;
  lowCost.addEventListener('click', () => {
    effectsToggle?.click(); reduced = !reduced;
    lowCost.textContent = `Low-cost effects: ${reduced ? 'on' : 'off'}`;
    lowCost.setAttribute('aria-pressed', String(reduced));
  });
  renderSoundState();
  updateChallengeButton();

  function applyPoses(alpha) {
    for (const [name, pose] of Object.entries(current.poses)) {
      const id = nodeIds.get(name);
      const object = objectById.get(id);
      if (!object) throw new Error(`Engine scene object was not mounted for pose: ${name}`);
      const from = previous.poses[name] ?? pose;
      if (pose.position) {
        const a = from.position ?? pose.position;
        object.position.set(...pose.position.map((value, i) => a[i] + (value - a[i]) * alpha));
      }
      if (pose.rotation) {
        const a = from.rotation ?? pose.rotation;
        object.rotation.set(...pose.rotation.map((value, i) => a[i] + (value - a[i]) * alpha));
      }
      if (pose.scale) object.scale.set(...pose.scale);
      if (pose.scaleMultiplier) {
        const base = baseScaleById.get(id) ?? object.scale.toArray();
        object.scale.set(...base.map((value, i) => value * (pose.scaleMultiplier[i] ?? 1)));
      }
      if (pose.visible !== undefined) object.visible = pose.visible;
      object.updateMatrixWorld?.(true);
    }
  }
  function renderHud() {
    const best = current.best ?? current.careerBest ?? current.bestScore ?? current.highScore ?? 0;
    const context = current.shots === undefined ? '' : ` · Shots ${current.shots}`;
    const streak = current.combo === undefined ? '' : ` · Combo ×${current.combo}`;
    const objective = Number.isFinite(scene.nativeScoreGame?.objective) ? ` / ${scene.nativeScoreGame.objective} clear` : '';
    const mode = current.variant && current.variant !== 'standard' ? ` · Challenge: ${current.variant.replaceAll('-', ' ')}` : '';
    score.textContent = `Score ${current.score}${objective} · Best ${best}${streak}${context}${mode}`;
    const seconds = Math.max(0, Math.ceil(current.timeLeft ?? definition.seconds));
    clock.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    event.textContent = [eventLabel(current.event) || controlsText, current.hud?.phrase ? `Phrase ${current.hud.phrase}/3 · cue ${current.hud.cueNumber}/8` : '', current.hud?.targetBell ? `Bell ${current.hud.targetBell} · ${current.hud.ticksToStrike} ticks to strike` : '', current.power === undefined ? '' : `Power ${Math.round(current.power * 10) / 10}`, current.status === 'won' ? 'CLEAR' : current.status === 'lost' ? 'SHIFT OVER' : ''].filter(Boolean).join(' · ');
    panel.dataset.status = current.status;
    panel.dataset.score = String(current.score);
    panel.dataset.shots = String(current.shots);
    panel.dataset.unlocks = current.unlocks.join(',');
    panel.dataset.inFlight = String(Boolean(current.inFlight));
    panel.dataset.returning = String(Boolean(current.returnTime > 0));
    panel.dataset.lastContact = current.contactLog?.at(-1)?.contact ?? '';
    panel.dataset.cue = current.cue?.kind ?? '';
    panel.dataset.targetBell = String(current.hud?.targetBell ?? '');
    panel.dataset.ticksToStrike = String(current.hud?.ticksToStrike ?? '');
    panel.dataset.pullTicks = String(current.hud?.pullTicks ?? 0);
    panel.dataset.pullingBell = String(current.hud?.pullingBell ?? '');
    const targetRope = Number(current.hud?.targetBell) - 1;
    panel.dataset.targetRopeReady = String(current.hud?.ropes?.[targetRope]?.returned ?? false);
    panel.dataset.cameraRole = current.cameraRole ?? current.view ?? '';
    panel.dataset.targetDrain = current.targetDrain ?? '';
    panel.dataset.activeBay = String(current.activeBay ?? '');
    panel.dataset.coverage = current.coverage?.counts?.join(',') ?? '';
    panel.dataset.position = Array.isArray(current.position) ? current.position.join(',') : current.poses?.Board?.position?.join(',') ?? '';
    panel.dataset.velocity = Array.isArray(current.velocity) ? current.velocity.join(',') : Number.isFinite(current.vx) ? `${current.vx},${current.vy ?? 0}` : '';
    panel.dataset.surface = current.surface ?? '';
    panel.dataset.fluid = current.fluid ? `${current.fluid.position?.join(',') ?? ''}:${current.fluid.mass ?? ''}` : '';
    panel.dataset.fluidVelocity = current.fluid?.velocity?.join(',') ?? '';
    panel.dataset.targetPosition = current.target?.position?.join(',') ?? '';
    panel.dataset.bankTargetX = String(current.bankTargetX ?? '');
    panel.dataset.slidingCupX = String(current.slideTargetX ?? '');
    panel.dataset.atRisk = String(current.atRisk ?? 0);
    panel.dataset.eventKind = current.event?.kind ?? '';
    panel.dataset.onGround = String(Boolean(current.onGround));
    panel.dataset.pumpCooldown = String(current.pumpCooldown ?? '');
    panel.dataset.variant = String(current.variant ?? 'standard');
    panel.dataset.arenaSignature = JSON.stringify([current.variant ?? 'standard', ...(ARENA_POSE_KEYS[entry.definition.slug] ?? []).map(name => {
      const pose = current.poses?.[name];
      return [name, pose?.position ?? null, pose?.scale ?? null, pose?.scaleMultiplier ?? null, pose?.visible ?? null];
    })]);
    updateChallengeButton();
    const eventStamp = current.eventSerial ?? current.cue?.serial ?? 0;
    if (eventStamp !== lastEventStamp) {
      lastEventStamp = eventStamp;
      const eventKind = current.event?.kind ?? current.hud?.lastOutcome?.kind ?? current.cue?.kind ?? '';
      playGameCue(eventKind, current.event ?? current.hud?.lastOutcome ?? {});
    }
    if (entry.definition.slug === 'third-bell' && current.hud?.targetBell && current.hud.ticksToStrike <= 60) {
      const cueKey = `${current.hud.targetBell}:${current.hud.cueTargetTick}`;
      if (cueKey !== lastAudibleThirdCue) { lastAudibleThirdCue = cueKey; playGameCue('bell-cue', { bell: current.hud.targetBell }); }
    }
  }
  let accumulator = 0;
  let lastFrame = performance.now();
  let rafId = 0;
  let disposed = false;
  function advance(realSeconds) {
    accumulator += Math.max(0, realSeconds);
    const input = takeInput();
    if (engineSimulation && paused && !input.pressed.includes('KeyR')) {
      accumulator = 0;
      root.dataset.paused = 'true';
      applyPoses(0);
      setCamera();
      renderHud();
      return;
    }
    if (engineSimulation && paused) {
      paused = false;
      root.dataset.paused = 'false';
      lastFrame = performance.now();
    }
    let first = true;
    let steps = 0;
    const stepLimit = Math.ceil(definition.seconds * 60) + 1;
    while (accumulator >= fixedStepSeconds && steps < stepLimit) {
      previous = current;
      current = engineSimulation
        ? engineSimulation.advance(first ? input : heldInput(input))
        : mechanic.step(first ? input : heldInput(input), fixedStepSeconds);
      if (engineSimulation && current.cue?.kind === 'challenge-start') save();
      accumulator -= fixedStepSeconds;
      first = false; steps += 1;
    }
    if (engineSimulation) {
      const engineState = engineSimulation.engine.getTickSnapshot();
      const resource = engineSimulation.engine.world.getResource(engineSimulation.GameSnapshot);
      root.dataset.simulationOwner = 'nexusengine-runtime-kit';
      root.dataset.engineFrame = String(engineState.clock.frame);
      root.dataset.engineRevision = String(engineState.revision);
      root.dataset.engineCommitted = String(engineSimulation.engine.getLastTickCommit()?.committed === true);
      root.dataset.resourceFrame = String(resource.tick?.frame ?? 0);
      root.dataset.resourceScore = String(resource.snapshot.score);
    }
    if (steps >= stepLimit) accumulator = Math.min(accumulator, fixedStepSeconds);
    applyPoses(clamp(accumulator / fixedStepSeconds, 0, 1));
    setCamera();
    renderHud();
  }
  function frame(now) {
    if (disposed) return;
    const elapsed = Math.max(0, (now - lastFrame) / 1000);
    lastFrame = now;
    advance(elapsed);
    rafId = requestAnimationFrame(frame);
  }
  rafId = requestAnimationFrame(frame);
  const save = () => { const record = engineSimulation?.save() ?? mechanic.save(); if (saveKey) { try { localStorage.setItem(saveKey, JSON.stringify(record)); } catch { /* storage is optional */ } } return record; };
  const saveTimer = setInterval(save, 1000);
  const visibility = () => {
    if (!document.hidden) {
      lastFrame = performance.now();
      // The next animation frame catches up in fixed neutral simulation steps, expiring a hidden run by its 90s timer.
      const hiddenAt = root.dataset.hiddenAt;
      if (hiddenAt) { advance((performance.now() - Number(hiddenAt)) / 1000); delete root.dataset.hiddenAt; lastFrame = performance.now(); }
    } else root.dataset.hiddenAt = String(performance.now());
    for (const code of heldKeys) releasedKeys.add(code);
    heldKeys.clear();
  };
  document.addEventListener('visibilitychange', visibility);
  renderHud();
  return {
    mechanic: engineSimulation ?? mechanic,
    snapshot: () => engineSimulation?.snapshot() ?? mechanic.snapshot(),
    save,
    dispose() {
      if (disposed) return;
      disposed = true; cancelAnimationFrame(rafId); clearInterval(saveTimer); save();
      window.removeEventListener('keydown', keyDown, true); window.removeEventListener('keyup', keyUp, true);
      canvas.removeEventListener('pointerdown', pointerDown); canvas.removeEventListener('pointermove', pointerMove);
      canvas.removeEventListener('pointerup', pointerUp); canvas.removeEventListener('pointercancel', pointerCancel);
      document.removeEventListener('visibilitychange', visibility);
      panel.remove();
    },
  };
}

function formatControls(value) {
  const flatten = item => {
    if (typeof item === 'string') return item;
    if (Array.isArray(item)) return item.map(flatten).filter(Boolean).join(' / ');
    if (item && typeof item === 'object') return Object.entries(item).map(([key, child]) => `${key}: ${flatten(child)}`).join(' · ');
    return '';
  };
  return flatten(value);
}

function eventLabel(value) {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return '';
  const text = value.message ?? value.text ?? value.label;
  if (text) return text;
  if (value.node) return `${value.node} · ${value.points ?? 0} points`;
  return value.kind ?? '';
}

export const mechanicHostContract = Object.freeze({
  fixedStepSeconds,
  input: 'KeyboardEvent.code plus normalized pointer in [-1,1]',
  status: Object.freeze(['playing', 'won', 'lost']),
});
