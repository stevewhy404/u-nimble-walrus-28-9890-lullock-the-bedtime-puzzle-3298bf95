// Staged scenes for screenshots: ?shot=start|play|dim|breathe (with &seed=N) paints one
// moment of a session instead of running the loop, twice, then sets window.__shotReady.
// The screenshots are real renders of this game's own code, never edited or borrowed.

import { FIREFLIES_TO_SETTLE } from './config.js';
import { PHASE_BREATHE, PHASE_PLAY, PHASE_TITLE } from './world.js';

/** Settle a lantern of a hue for a staged scene, as if a firefly had found it. */
function settleLantern(world, hue) {
  const lantern = world.state.lanterns.find((item) => item.hue === hue && !item.lit);
  if (lantern) {
    lantern.lit = true;
    lantern.glow = 1;
    world.state.settled += 1;
  }
}

/**
 * Stage one named scene on the world and name the screen it paints:
 * start is the bright title, play is mid-session, dim is the last firefly's approach in
 * a nearly dark room, breathe is the closing cue halfway through a slow breath in.
 */
export function stageShot(name, world) {
  const state = world.state;
  if (name === 'start') {
    state.phase = PHASE_TITLE;
    state.dim = 1;
    return { screen: PHASE_TITLE, phase: PHASE_TITLE };
  }
  if (name === 'play') {
    state.phase = PHASE_PLAY;
    settleLantern(world, 0);
    settleLantern(world, 1);
    settleLantern(world, 2);
    settleLantern(world, 3);
    state.dim = 1 - (1 - 0.42) * (state.settled / FIREFLIES_TO_SETTLE);
    state.firefly = {
      hue: 0,
      angle: -0.5,
      radius: 0.42,
      wander: 0,
      returning: false,
      pulse: 1.2,
    };
    return { screen: PHASE_PLAY, phase: PHASE_PLAY };
  }
  if (name === 'dim') {
    state.phase = PHASE_PLAY;
    for (let i = 0; i < 7; i++) settleLantern(world, i % 4);
    state.dim = 1 - (1 - 0.42) * (state.settled / FIREFLIES_TO_SETTLE);
    state.firefly = {
      hue: 2,
      angle: 2.2,
      radius: 0.34,
      wander: 0,
      returning: false,
      pulse: 0.6,
    };
    return { screen: PHASE_PLAY, phase: PHASE_PLAY };
  }
  if (name === 'breathe') {
    state.phase = PHASE_BREATHE;
    for (let i = 0; i < FIREFLIES_TO_SETTLE; i++) settleLantern(world, i % 4);
    state.dim = 0.42;
    state.breathIndex = 1;
    state.breathIn = true;
    state.breathTime = 2;
    state.breathPhase = 0.5;
    return { screen: PHASE_BREATHE, phase: PHASE_BREATHE };
  }
  return { screen: PHASE_TITLE, phase: PHASE_TITLE };
}
