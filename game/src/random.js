// A small seeded random source so a scene can be staged the same way every time:
// ?seed=N fixes the lantern hues, the star field and the fireflies' approach lanes.

/** Mulberry32: a tiny deterministic generator with a 32-bit seed. */
export function createRandom(seed) {
  let state = seed >>> 0;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    /** A float in [0, 1). */
    next,
    /** A float in [min, max). */
    range(min, max) {
      return min + (max - min) * next();
    },
    /** An integer in [0, count). */
    pick(count) {
      return Math.floor(next() * count);
    },
    /** A shuffled copy of an array, the original untouched. */
    shuffle(values) {
      const copy = values.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const held = copy[i];
        copy[i] = copy[j];
        copy[j] = held;
      }
      return copy;
    },
  };
}
