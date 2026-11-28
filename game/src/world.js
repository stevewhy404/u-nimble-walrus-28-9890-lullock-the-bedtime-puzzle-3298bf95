// Lullock's puzzle: a ring of twelve lanterns turns slowly around a crescent moon while
// fireflies drift in from the dark, one at a time. Turn the ring so the lantern of a
// firefly's own colour waits in its lane; when it settles, the night dims a little and the
// hum quiets a little. Eight settled fireflies close the session with a breathing cue.
// There is no score, no timer and no fail state: a firefly that finds the wrong lantern
// simply drifts back out and tries again, as patiently as the player.

import {
  BREATHS_TO_SLEEP,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
  DIM_AT_REST,
  DRIFT_SPEED_SHARE,
  FIREFLIES_TO_SETTLE,
  HUES,
  LANTERN_COUNT,
  REST_BETWEEN_FLIES,
  RING_DAMPING,
  RING_RADIUS_SHARE,
  RING_TURN_SPEED,
  SETTLE_ARC,
  SPAWN_RADIUS_SHARE,
} from './config.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATHE = 'breathe';
export const PHASE_GOODNIGHT = 'goodnight';

/** How far around the circle two angles sit, always in [0, PI]. */
function angleGap(a, b) {
  const d = Math.abs(a - b) % (Math.PI * 2);
  return d > Math.PI ? Math.PI * 2 - d : d;
}

/** The world: the ring, its lanterns, the drifting firefly and the night's slow dimming. */
export function createWorld(random) {
  const hues = random.shuffle([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]);
  const lanterns = [];
  for (let i = 0; i < LANTERN_COUNT; i++) {
    lanterns.push({
      baseAngle: (i / LANTERN_COUNT) * Math.PI * 2,
      hue: hues[i],
      lit: false,
      glow: 0,
    });
  }
  // The night sky's stars, fixed by the seed so a staged scene never moves.
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      angle: random.range(0, Math.PI * 2),
      radius: random.range(0.12, 0.62),
      size: random.range(0.6, 1.9),
      twinkle: random.range(0, Math.PI * 2),
      speed: random.range(0.2, 0.7),
    });
  }

  const state = {
    phase: PHASE_TITLE,
    ringAngle: 0,
    ringVelocity: 0,
    lanterns,
    stars,
    firefly: null,
    settled: 0,
    restTimer: 0,
    breathIndex: 0,
    breathIn: true,
    breathTime: 0,
    breathPhase: 0,
    dim: 1,
    elapsed: 0,
  };

  /** The angle a lantern sits at right now, the ring's turn included. */
  function lanternAngle(lantern) {
    return lantern.baseAngle + state.ringAngle;
  }

  /** The lantern nearest an angle, and how far away it sits. */
  function nearestLantern(angle) {
    let best = null;
    let bestGap = Infinity;
    for (const lantern of lanterns) {
      const gap = angleGap(angle, lanternAngle(lantern));
      if (gap < bestGap) {
        bestGap = gap;
        best = lantern;
      }
    }
    return { lantern: best, gap: bestGap };
  }

  /** The lantern of a hue nearest an angle, for the soft pulse that guides the eye. */
  function nearestMatchingLantern(angle, hue) {
    let best = null;
    let bestGap = Infinity;
    for (const lantern of lanterns) {
      if (lantern.hue !== hue || lantern.lit) continue;
      const gap = angleGap(angle, lanternAngle(lantern));
      if (gap < bestGap) {
        bestGap = gap;
        best = lantern;
      }
    }
    return best;
  }

  /** Bring in the next firefly, on its own slow lane from the dark. */
  function spawnFirefly() {
    // Only a hue with a lantern still unlit may arrive: a firefly whose colour has
    // no lantern left could never settle, and the session would stall one firefly
    // short of the breathing cue. Three lanterns share each hue, eight fireflies
    // settle, so at least one hue is always open.
    const openHues = [];
    for (let hue = 0; hue < HUES.length; hue++) {
      if (lanterns.some((lantern) => lantern.hue === hue && !lantern.lit)) openHues.push(hue);
    }
    const hue = openHues[random.pick(openHues.length)];
    state.firefly = {
      hue,
      angle: random.range(0, Math.PI * 2),
      radius: SPAWN_RADIUS_SHARE,
      wander: random.range(-0.05, 0.05),
      returning: false,
      pulse: 0,
    };
  }

  /** Start a session from the title screen: a fresh ring, a fresh night. */
  function start() {
    for (const lantern of lanterns) {
      lantern.lit = false;
      lantern.glow = 0;
    }
    state.settled = 0;
    state.ringAngle = 0;
    state.ringVelocity = 0;
    state.restTimer = 0;
    state.breathIndex = 0;
    state.breathIn = true;
    state.breathTime = 0;
    state.breathPhase = 0;
    state.dim = 1;
    state.phase = PHASE_PLAY;
    spawnFirefly();
  }

  /**
   * Advance the world one fixed step. `turn` is the ring's turn this step from the player's
   * drag or keys, in radians per second; `events` names what the renderer should announce.
   */
  function step(dt, turn) {
    state.elapsed += dt;
    // The ring turns only as fast as a tired hand asks, and eases to a stop on its own.
    const targetVelocity = Math.max(-RING_TURN_SPEED, Math.min(RING_TURN_SPEED, turn));
    state.ringVelocity += (targetVelocity - state.ringVelocity) * Math.min(1, RING_DAMPING * dt);
    state.ringAngle += state.ringVelocity * dt;

    for (const lantern of lanterns) {
      const target = lantern.lit ? 1 : 0;
      lantern.glow += (target - lantern.glow) * Math.min(1, 1.2 * dt);
    }

    // The night dims with every settled firefly, never in a jump.
    const targetDim = 1 - (1 - DIM_AT_REST) * (state.settled / FIREFLIES_TO_SETTLE);
    state.dim += (targetDim - state.dim) * Math.min(1, 0.6 * dt);

    if (state.phase === PHASE_PLAY) {
      if (state.firefly === null) {
        state.restTimer -= dt;
        if (state.restTimer <= 0) spawnFirefly();
      } else {
        const fly = state.firefly;
        fly.pulse += dt;
        fly.angle += fly.wander * dt;
        if (fly.returning) {
          fly.radius += DRIFT_SPEED_SHARE * dt * 1.4;
          if (fly.radius >= SPAWN_RADIUS_SHARE * 0.82) {
            fly.returning = false;
            // The next approach comes down a slightly different lane, never the same twice.
            fly.angle += random.range(-0.35, 0.35);
          }
        } else {
          fly.radius -= DRIFT_SPEED_SHARE * dt;
          if (fly.radius <= RING_RADIUS_SHARE) {
            const { lantern, gap } = nearestLantern(fly.angle);
            if (lantern && gap <= SETTLE_ARC && lantern.hue === fly.hue && !lantern.lit) {
              lantern.lit = true;
              state.settled += 1;
              state.firefly = null;
              state.restTimer = REST_BETWEEN_FLIES;
              if (state.settled >= FIREFLIES_TO_SETTLE) {
                state.phase = PHASE_BREATHE;
                state.breathIndex = 0;
                state.breathIn = true;
                state.breathTime = 0;
                state.breathPhase = 0;
              }
              return { settled: true, hue: fly.hue };
            }
            // The wrong lantern: the firefly drifts back out, unhurried, and tries again.
            fly.returning = true;
          }
        }
      }
    } else if (state.phase === PHASE_BREATHE) {
      state.breathTime += dt;
      const span = state.breathIn ? BREATH_IN_SECONDS : BREATH_OUT_SECONDS;
      state.breathPhase = Math.min(1, state.breathTime / span);
      if (state.breathTime >= span) {
        state.breathTime = 0;
        if (state.breathIn) {
          state.breathIn = false;
        } else {
          state.breathIn = true;
          state.breathIndex += 1;
          if (state.breathIndex >= BREATHS_TO_SLEEP) {
            state.phase = PHASE_GOODNIGHT;
          }
        }
      }
    }
    return { settled: false };
  }

  return {
    state,
    start,
    step,
    lanternAngle,
    nearestMatchingLantern,
    /** How calm the session is, 0 at the opening, 1 when the last firefly settles. */
    calm() {
      return state.settled / FIREFLIES_TO_SETTLE;
    },
  };
}
