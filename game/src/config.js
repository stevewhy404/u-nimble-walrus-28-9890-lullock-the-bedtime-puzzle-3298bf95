// Lullock's tuning: every number that shapes how slow, dim and quiet a session feels.
// One session is a single slow rotating puzzle: eight fireflies settle, one at a time, then
// the breathing cue closes the night. Nothing here counts, times or fails the player.

/** Lanterns on the ring. */
export const LANTERN_COUNT = 12;
/** Fireflies that must settle before the breathing cue begins. */
export const FIREFLIES_TO_SETTLE = 8;
/** Seconds a breath takes in, then out, during the closing cue. */
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
/** Breaths in the closing cue before the goodnight screen. */
export const BREATHS_TO_SLEEP = 3;
/** How far the scene darkens once every firefly has settled (1 = opening brightness). */
export const DIM_AT_REST = 0.42;
/** How far the hum quiets once every firefly has settled (1 = opening volume). */
export const QUIET_AT_REST = 0.3;
/** Slowest and fastest the ring may turn, radians per second, by drag or keys. */
export const RING_TURN_SPEED = 0.55;
/** How quickly a dragged ring eases to a stop instead of halting dead. */
export const RING_DAMPING = 3.2;
/** Radius of the lantern ring, as a share of the smaller canvas side. */
export const RING_RADIUS_SHARE = 0.27;
/** How far out a firefly begins its drift, as a share of the smaller canvas side. */
export const SPAWN_RADIUS_SHARE = 0.52;
/** A firefly's drift speed, as a share of the smaller canvas side per second. */
export const DRIFT_SPEED_SHARE = 0.028;
/** A settle counts when a firefly comes this close to its lantern, in radians of arc. */
export const SETTLE_ARC = 0.24;
/** Seconds of stillness after a settle before the next firefly drifts in. */
export const REST_BETWEEN_FLIES = 2.2;

/** The four soft hues a lantern and a firefly can share. */
export const HUES = [
  { name: 'amber', light: '#f2c078', deep: '#b97f2e' },
  { name: 'rose', light: '#efa8b8', deep: '#a8546e' },
  { name: 'teal', light: '#8fd0c2', deep: '#3f8a7c' },
  { name: 'violet', light: '#b3a6e8', deep: '#6d5fb0' },
];
