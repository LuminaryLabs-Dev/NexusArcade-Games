const DT = 1 / 60;
const SAVE_SCHEMA = 'nexus-arcade-engine-score-save/1';
const deepFreeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
};
const clone = value => structuredClone(value);

function readSavedState(saved, slug, mechanicId) {
  if (saved?.schema === SAVE_SCHEMA) {
    if (saved.slug !== slug || saved.mechanicId !== mechanicId || !saved.mechanic) return { mechanic: null, engineTick: null };
    return { mechanic: saved.mechanic, engineTick: saved.engineTick ?? null };
  }
  if (slug === 'loose-change' && saved?.schema === 'loose-change-engine-save/1') {
    return { mechanic: saved.mechanic ?? null, engineTick: saved.engineTick ?? null };
  }
  return { mechanic: saved ?? null, engineTick: null };
}

export function installArcadeScoreEngineKit(engine, { slug, mechanicId, createMechanic, initialSaved = null } = {}) {
  if (!engine || typeof engine.installKit !== 'function' || typeof engine.tick !== 'function' || typeof createMechanic !== 'function' || typeof slug !== 'string' || typeof mechanicId !== 'string') {
    throw new TypeError('Arcade score games require a pinned NexusEngine runtime and trusted mechanic module.');
  }
  const { mechanic: savedMechanic, engineTick } = readSavedState(initialSaved, slug, mechanicId);
  const create = saved => createMechanic({
    seed: saved?.state?.seed ?? saved?.seed ?? 1,
    variant: saved?.state?.variant ?? saved?.variant ?? 'standard',
    saved,
  });
  let mechanic = create(savedMechanic);
  const pendingCommands = [];
  const InputState = Object.freeze({ kind: 'resource', name: 'arcade.' + slug + '.input' });
  const GameSnapshot = Object.freeze({ kind: 'resource', name: 'arcade.' + slug + '.committed-snapshot' });
  const initialSnapshot = mechanic.snapshot();
  const kit = {
    id: 'arcade-score-runtime-kit/' + slug + '/1',
    resources: { InputState, GameSnapshot },
    components: {}, events: {}, shaders: [], materials: [], sequences: [], subscriptions: [],
    initWorld({ world }) {
      world.setResource(InputState, deepFreeze({ input: { held: [], pressed: [], released: [], pointer: null }, command: null }));
      world.setResource(GameSnapshot, deepFreeze({ snapshot: clone(initialSnapshot), tick: null }));
    },
    systems: [{ phase: 'simulate', name: 'arcadeScoreFixedTick:' + slug, system(world, tick) {
      if (Math.abs(tick.delta - DT) > 1e-10) throw new Error(slug + ' requires exactly a 1/60 second Engine tick.');
      const queued = world.getResource(InputState);
      if (queued.command?.type === 'challenge') mechanic.startChallenge?.(queued.command.variant);
      const snapshot = mechanic.step(queued.input, tick.delta);
      const committed = deepFreeze({ snapshot: clone(snapshot), tick: { frame: tick.frame, revision: tick.revision, delta: tick.delta, elapsed: tick.elapsed } });
      world.setResource(GameSnapshot, committed);
    } }],
    metadata: { purpose: 'Authoritative ' + slug + ' fixed-step score state with immutable committed snapshots.' },
  };
  engine.installKit(kit);
  engine.registerTickCheckpoint({
    id: 'arcade-score-mechanic:' + slug,
    capture: () => mechanic.save(),
    restore: saved => { mechanic = create(saved); },
  });
  if (engineTick) {
    engine.loadTickSnapshot(engineTick);
    // Restoring an Engine clock does not necessarily restore resources owned by
    // a newly versioned kit ID. Seed the committed resource from the restored
    // mechanic state and the clock the Engine actually accepted.
    const restoredTick = engine.getTickSnapshot();
    const frame = Number(restoredTick?.clock?.frame ?? 0);
    const revision = Number(restoredTick?.revision ?? frame);
    const elapsed = Number(restoredTick?.clock?.elapsed ?? frame * DT);
    engine.world.setResource(GameSnapshot, deepFreeze({
      snapshot: clone(mechanic.snapshot()),
      tick: frame > 0 ? { frame, revision, delta: DT, elapsed } : null,
    }));
  }

  return Object.freeze({
    InputState, GameSnapshot,
    queueChallenge(variant) { pendingCommands.push({ type: 'challenge', variant }); },
    advance(input) {
      const command = pendingCommands.shift() ?? null;
      engine.world.setResource(InputState, deepFreeze({ input: clone(input), command }));
      const started = performance.now();
      try { engine.tick(DT); }
      catch (error) { if (command) pendingCommands.unshift(command); throw error; }
      finally { window.__scoreTiming?.record?.('engineTick', performance.now() - started); }
      const resource = engine.world.getResource(GameSnapshot);
      if (!Object.isFrozen(resource) || !Object.isFrozen(resource.snapshot)) throw new Error(slug + ' presentation requires an immutable committed snapshot.');
      return resource.snapshot;
    },
    snapshot() { return engine.world.getResource(GameSnapshot).snapshot; },
    save() { return { schema: SAVE_SCHEMA, slug, mechanicId, mechanic: mechanic.save(), engineTick: engine.getTickSnapshot() }; },
    engine,
  });
}
