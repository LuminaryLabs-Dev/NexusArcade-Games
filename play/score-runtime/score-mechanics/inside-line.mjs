// mechanic.mjs
// Deterministic, fixed-step Inside Line simulation.
// Scoring comes only from a descending physical contact with a distinct ledge.
// Controls use KeyboardEvent.code names; no DOM or renderer state is read.

const DT = 1 / 60;
const G = 9.81;
const MAX_SPEED = 6.8;
const BANK_X = 32.5;
const COURSE_END = 33.1;
const BOWL_LIP_X = 12;
const SCORE = Object.freeze({
  "Low Ledge": 100,
  "High Ledge": 200,
  "Transfer Rail": 300,
});
const PLATFORMS = Object.freeze({
  "Low Ledge": { start: 14.4, end: 20.8, y: 3.2 },
  "High Ledge": { start: 22.45, end: 25.8, y: 3.6 },
  "Transfer Rail": { start: 27.5, end: COURSE_END, y: 4.0 },
});
function platformsFor(s) {
  return s.variant === "tight-bowl" ? {
    "Low Ledge": { start: 15.0, end: 19.7, y: 3.35 },
    "High Ledge": { start: 22.8, end: 24.9, y: 3.8 },
    "Transfer Rail": { start: 28.0, end: 31.8, y: 4.2 },
  } : PLATFORMS;
}
function bowlLipFor(s) { return s.variant === "tight-bowl" ? 10.5 : BOWL_LIP_X; }
function bankXFor(s) { return s.variant === "tight-bowl" ? 31.45 : BANK_X; }

export const definition = Object.freeze({
  slug: "inside-line",
  title: "Inside Line",
  seconds: 120,
  controls: Object.freeze({
    steer: "ArrowLeft / ArrowRight",
    pump: "Space (press on the rising right wall)",
    bank: "B (press while crossing the painted stripe)",
  }),
});

// Procedural scene binding table:
// Board         <- poses.Board
// Low Ledge     <- poses["Low Ledge"]
// High Ledge    <- poses["High Ledge"]
// Transfer Rail <- poses["Transfer Rail"]
// Bank Stripe   <- poses["Bank Stripe"]
//
// Geometry convention: x follows the single bowl-to-rails run; y is height;
// z is 0. The scene should render each ledge as a short deck spanning the
// corresponding PLATFORMS interval. Renderer output never affects simulation.

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const finite = (n, fallback) => Number.isFinite(n) ? n : fallback;
const copy = (v) => JSON.parse(JSON.stringify(v));

function bowlSurface(x, s) {
  const lip = bowlLipFor(s);
  // A smooth U-shaped transition: high at both walls, low at the center.
  return {
    id: "Bowl",
    y: ((x - 6) * (x - 6)) / 12,
    slope: (x - 6) / 6,
    start: 0,
    end: lip,
  };
}

function surfaceAt(s, x) {
  const platforms = platformsFor(s);
  const bowlLip = bowlLipFor(s);
  if (x >= 0 && x < bowlLip) return bowlSurface(x, s);

  // Elevated decks take precedence over the lower return runway.
  if (s.banked >= 650 &&
      x >= platforms["Transfer Rail"].start &&
      x <= platforms["Transfer Rail"].end) {
    return { id: "Transfer Rail", y: 4.0, slope: 0,
      start: platforms["Transfer Rail"].start,
      end: platforms["Transfer Rail"].end };
  }
  if (s.banked >= 250 &&
      x >= platforms["High Ledge"].start &&
      x <= platforms["High Ledge"].end) {
    return { id: "High Ledge", y: 3.6, slope: 0,
      start: platforms["High Ledge"].start,
      end: platforms["High Ledge"].end };
  }
  if (x >= platforms["Low Ledge"].start &&
      x <= platforms["Low Ledge"].end) {
    return { id: "Low Ledge", y: 3.2, slope: 0,
      start: platforms["Low Ledge"].start,
      end: platforms["Low Ledge"].end };
  }
  if (x >= 20.8 && x <= COURSE_END) {
    return { id: "Runway", y: 3.2, slope: 0, start: 20.8, end: COURSE_END };
  }
  return null;
}

function landingSurfaces(s) {
  const platforms = platformsFor(s);
  const rows = [];
  rows.push({
    id: "Low Ledge",
    ...platforms["Low Ledge"],
    enabled: true,
  });
  rows.push({
    id: "High Ledge",
    ...platforms["High Ledge"],
    enabled: s.banked >= 250,
  });
  rows.push({
    id: "Transfer Rail",
    ...platforms["Transfer Rail"],
    enabled: s.banked >= 650,
  });
  rows.push({ id: "Runway", start: 20.8, end: COURSE_END, y: 3.2, enabled: true });
  return rows.filter((p) => p.enabled).sort((a, b) => b.y - a.y);
}

function newState(seed, variant, saved) {
  if (saved && saved.version === 1 && saved.game === definition.slug) {
    const s = copy(saved.state);
    s.banked = Math.max(0, Math.floor(finite(s.banked, 0)));
    s.highScore = Math.max(s.banked, Math.floor(finite(s.highScore, 0)));
    s.atRisk = Math.max(0, Math.floor(finite(s.atRisk, 0)));
    s.timeLeft = clamp(finite(s.timeLeft, 120), 0, 120);
    s.accumulator = Math.max(0, finite(s.accumulator, 0));
    s.landed = Array.isArray(s.landed) ? s.landed.filter((x) => x in SCORE) : [];
    s.event = null;
    s.cue = null;
    return s;
  }

  return {
    seed,
    variant,
    x: 0,
    y: 3,
    vx: 0,
    vy: 0,
    grounded: "Bowl",
    banked: 0,
    highScore: 0,
    atRisk: 0,
    landed: [],
    timeLeft: definition.seconds,
    status: "playing",
    cleared: false,
    pumpCooldown: 0,
    accumulator: 0,
    event: null,
    cue: null,
    serial: 0,
  };
}

export function createMechanic({ seed = 1, variant = "standard", saved = null } = {}) {
  let s = newState(seed, variant, saved);
  let runVariant = s.variant;

  function unlocks() {
    const result = [];
    if (s.banked >= 250) result.push("opposite-wall");
    if (s.banked >= 650) result.push("transfer-rail");
    if (s.highScore >= 1800) result.push("tight-bowl");
    return result;
  }

  function emit(kind, details = {}) {
    s.serial += 1;
    s.event = { kind, ...details };
    s.cue = { kind, serial: s.serial };
  }

  function resetAtStart() {
    s.x = 0;
    s.y = 3;
    s.vx = 0;
    s.vy = 0;
    s.grounded = "Bowl";
    s.atRisk = 0;
    s.landed = [];
  }

  function wipeout(reason) {
    const lost = s.atRisk;
    resetAtStart();
    emit("wipeout", { reason, lost });
  }

  function awardLanding(node) {
    if (!(node in SCORE)) return;
    if (!s.landed.includes(node)) {
      const multiplier = Math.min(3, s.landed.length + 1);
      const points = SCORE[node] * multiplier;
      s.landed.push(node);
      s.atRisk += points;
      emit("landing", { node, base: SCORE[node], multiplier, points });
    } else {
      // Contact is still physically resolved, but a rail cannot score twice
      // in one unbanked line.
      emit("repeat-contact", { node, points: 0 });
    }
  }

  function bank() {
    if (s.atRisk <= 0) return;
    const oldUnlocks = unlocks();
    s.banked += s.atRisk;
    s.atRisk = 0;
    s.highScore = Math.max(s.highScore, s.banked);
    s.cleared = s.banked >= 1200;
    const opened = unlocks().filter((id) => !oldUnlocks.includes(id));
    const points = s.landed.reduce((sum, id, i) =>
      sum + SCORE[id] * Math.min(3, i + 1), 0);
    resetAtStart();
    emit("bank", { points, banked: s.banked, opened });
  }

  function attemptAirContact(oldX, oldY, newX, newY) {
    if (newY >= oldY) return false;
    const dx = newX - oldX;
    if (Math.abs(dx) < 1e-9) return false;

    for (const p of landingSurfaces(s)) {
      if (oldY < p.y || newY > p.y) continue;
      const t = (oldY - p.y) / (oldY - newY);
      const hitX = oldX + dx * t;
      if (hitX < p.start || hitX > p.end) continue;

      s.x = hitX;
      s.y = p.y;
      s.vy = 0;
      s.grounded = p.id;
      if (p.id in SCORE) awardLanding(p.id);
      else emit("runway-contact", { x: hitX });
      return true;
    }
    return false;
  }

  function fixedStep(input, pressed) {
    if (s.status !== "playing") return;
    s.event = null;
    s.cue = null;
    s.pumpCooldown = Math.max(0, s.pumpCooldown - DT);

    const held = input.held;
    const steer =
      (held.has("ArrowRight") ? 1 : 0) -
      (held.has("ArrowLeft") ? 1 : 0);

    if (s.grounded) {
      const support = surfaceAt(s, s.x);
      if (!support) {
        s.grounded = null;
      } else {
        const oldX = s.x;
        const onBowl = support.id === "Bowl";
        s.vx += (-G * support.slope + steer * 1.5) * DT;
        s.vx = clamp(s.vx, -MAX_SPEED, MAX_SPEED);

        if (pressed.has("Space")) {
          if (onBowl && s.x >= 8.0 && s.x <= bowlLipFor(s) - 1.0 && s.vx > 0 &&
              s.pumpCooldown <= DT) {
            // Pump impulse adds speed on the uphill wall, not points.
            s.vx = Math.min(MAX_SPEED, s.vx + 1.15);
            s.pumpCooldown = 0.42;
            emit("pump", { quality: "timed", speed: s.vx });
          } else {
            emit("pump", { quality: "missed", speed: s.vx });
          }
        }

        s.x += s.vx * DT;

        if (support.id === "Bowl" && s.x >= bowlLipFor(s)) {
          const bowlLip = bowlLipFor(s);
          if (s.vx >= 2.2) {
            s.x = bowlLip;
            s.y = 3;
            s.vy = Math.min(MAX_SPEED, s.vx) * 0.72;
            s.grounded = null;
            emit("launch", { speed: s.vx });
          } else {
            s.x = bowlLip - 0.001;
            s.vx = -Math.abs(s.vx) * 0.35;
            emit("lip-reject", { speed: s.vx });
          }
        } else if (support.id !== "Bowl" &&
                   s.vx > 0 && s.x >= support.end) {
          s.x = support.end;
          s.y = support.y;
          s.vy = Math.min(MAX_SPEED, s.vx) * 0.5;
          s.grounded = null;
          emit("kicker", { node: support.id, speed: s.vx });
        } else if (support.id !== "Bowl" &&
                   s.vx < 0 && s.x < support.start) {
          s.grounded = null;
          s.vy = 0;
        } else {
          s.y = support.y;
          s.vy = support.slope * s.vx;
          // Prevent walking off the left bowl rim without a fall response.
          if (onBowl && s.x < 0) s.grounded = null;
        }

        // Banking requires a real stripe contact, a fresh B press, and points
        // already earned by a ledge landing.
        if (pressed.has("KeyB") && s.grounded &&
            Math.abs(s.x - bankXFor(s)) <= 0.2) {
          bank();
        }

        // `oldX` is intentionally retained for trace/debug inspection through
        // events only; score never depends on buttons or renderer positions.
        void oldX;
      }
    } else {
      const oldX = s.x;
      const oldY = s.y;
      s.vx = clamp(s.vx + steer * 0.65 * DT, -MAX_SPEED, MAX_SPEED);
      s.vy -= G * DT;
      s.x += s.vx * DT;
      s.y += s.vy * DT;

      const touched = attemptAirContact(oldX, oldY, s.x, s.y);
      if (!touched && (s.y < -1.0 || s.x > COURSE_END + 0.8 || s.x < -2)) {
        wipeout(s.y < -1 ? "missed-transition" : "course-edge");
      }
    }

    s.timeLeft = Math.max(0, s.timeLeft - DT);
    if (s.timeLeft <= 0) {
      s.status = s.banked >= 1200 ? "won" : "lost";
      emit(s.status === "won" ? "run-clear" : "time-expired", {
        banked: s.banked,
        required: 1200,
      });
    }
  }

  function snapshot() {
    const platforms = platformsFor(s);
    const transferOpen = s.banked >= 650;
    const highOpen = s.banked >= 250;
    const angle = s.grounded
      ? (s.grounded === "Bowl"
          ? Math.atan((s.x - 6) / 6)
          : 0)
      : Math.atan2(s.vy, Math.max(0.001, s.vx));
    return {
      score: s.banked,
      banked: s.banked,
      atRisk: s.atRisk,
      highScore: s.highScore,
      status: s.status,
      variant: s.variant,
      cleared: s.cleared,
      timeLeft: s.timeLeft,
      event: s.event ? copy(s.event) : null,
      unlocks: unlocks(),
      cue: s.cue ? copy(s.cue) : null,
      poses: {
        "Board": {
          position: [s.x, s.y, 0],
          rotation: [0, 0, angle],
          visible: true,
        },
        "Low Ledge": {
          position: [(platforms["Low Ledge"].start + platforms["Low Ledge"].end) / 2, platforms["Low Ledge"].y, 0],
          scaleMultiplier: [s.variant === "tight-bowl" ? 0.72 : 1, 1, 1],
          visible: true,
        },
        "High Ledge": {
          position: [(platforms["High Ledge"].start + platforms["High Ledge"].end) / 2, platforms["High Ledge"].y, 0],
          scaleMultiplier: [s.variant === "tight-bowl" ? 0.68 : 1, 1, 1],
          visible: highOpen,
        },
        "Transfer Rail": {
          position: [(platforms["Transfer Rail"].start + platforms["Transfer Rail"].end) / 2, platforms["Transfer Rail"].y, 0],
          scaleMultiplier: [s.variant === "tight-bowl" ? 0.64 : 1, 1, 1],
          visible: transferOpen,
        },
        "Bank Stripe": {
          position: [bankXFor(s), transferOpen ? platforms["Transfer Rail"].y : platforms["Low Ledge"].y, 0],
          visible: true,
        },
      },
      // Useful non-renderer state for the HUD, tests, and save/reopen.
      x: s.x,
      bankTargetX: bankXFor(s),
      y: s.y,
      vx: s.vx,
      vy: s.vy,
      onGround: Boolean(s.grounded),
      surface: s.grounded,
      lineLandings: [...s.landed],
      pumpCooldown: s.pumpCooldown,
      gates: {
        oppositeWall: highOpen,
        transfer: transferOpen,
      },
    };
  }

  return {
    step(input = {}, dtSeconds = DT) {
      const held = new Set(Array.isArray(input.held) ? input.held : []);
      const pressed = new Set(Array.isArray(input.pressed) ? input.pressed : []);
      if (pressed.has("KeyR")) {
        const highScore = s.highScore;
        s = newState(seed, runVariant, null);
        s.highScore = highScore;
        pressed.delete("KeyR");
      }
      // released and pointer are accepted by the contract but do not control
      // this keyboard-first game.
      const _released = input.released;
      const _pointer = input.pointer;
      void _released;
      void _pointer;

      const dt = Math.max(0, finite(dtSeconds, 0));
      s.accumulator += dt;
      let first = true;
      while (s.accumulator + 1e-10 >= DT) {
        fixedStep({ held }, first ? pressed : new Set());
        s.accumulator -= DT;
        first = false;
      }
      return snapshot();
    },

    snapshot,

    startChallenge(challenge = "tight-bowl") {
      if (challenge !== "tight-bowl" || !unlocks().includes("tight-bowl")) return false;
      const highScore = s.highScore;
      runVariant = challenge;
      s = newState(seed, challenge, null);
      s.highScore = highScore;
      emit("challenge-start", { variant: challenge });
      return true;
    },

    save() {
      return {
        version: 1,
        game: definition.slug,
        state: copy(s),
      };
    },
  };
}
