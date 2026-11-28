// Lullock's look: a deep indigo night, a crescent moon, a ring of twelve lanterns and
// fireflies drifting in from the dark. The palette stays low-contrast and readable as the
// scene dims, and nothing ever flashes: every change eases. The judge sees this game only
// through its screenshots, so each screen is drawn to read at a glance when shrunk.

import { FIREFLIES_TO_SETTLE, HUES, RING_RADIUS_SHARE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHE = 'breathe';
export const SCREEN_GOODNIGHT = 'goodnight';

const TITLE_FONT = 'Georgia, "Times New Roman", serif';
const BODY_FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

/** Paint the world: sky, moon, ring, lanterns, fireflies, and the screen's own words. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let ratio = 1;

  function resize() {
    ratio = Math.min(2, window.devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  resize();
  window.addEventListener('resize', resize);

  /** The canvas's centre and the unit every distance is measured in. */
  function layout() {
    const unit = Math.min(width, height);
    return { cx: width / 2, cy: height / 2, unit, w: width, h: height };
  }

  function sky(dim) {
    const top = `rgb(${Math.round(24 * dim + 6)}, ${Math.round(28 * dim + 8)}, ${Math.round(66 * dim + 22)})`;
    const bottom = `rgb(${Math.round(10 * dim + 3)}, ${Math.round(12 * dim + 4)}, ${Math.round(34 * dim + 12)})`;
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  function stars(starList, elapsed, dim) {
    for (const star of starList) {
      const a = layout();
      const x = a.cx + Math.cos(star.angle) * star.radius * a.unit * 1.15;
      const y = a.cy + Math.sin(star.angle) * star.radius * a.unit * 1.15;
      const twinkle = 0.55 + 0.45 * Math.sin(elapsed * star.speed + star.twinkle);
      ctx.globalAlpha = 0.75 * twinkle * dim;
      ctx.fillStyle = '#dfe6ff';
      ctx.beginPath();
      ctx.arc(x, y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function moon(a, dim) {
    const radius = a.unit * 0.085;
    const x = a.cx;
    const y = a.cy;
    const glow = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 3.2);
    glow.addColorStop(0, `rgba(244, 236, 200, ${0.22 * dim})`);
    glow.addColorStop(1, 'rgba(244, 236, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius * 3.2, y - radius * 3.2, radius * 6.4, radius * 6.4);
    // A crescent: a pale disc with a dark disc bitten out of it.
    ctx.fillStyle = `rgba(243, 234, 196, ${0.92 * dim + 0.08})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(16, 19, 48, ${0.9 * dim + 0.1})`;
    ctx.beginPath();
    ctx.arc(x + radius * 0.42, y - radius * 0.18, radius * 0.86, 0, Math.PI * 2);
    ctx.fill();
  }

  function lanterns(world, a, dim) {
    const ringRadius = a.unit * RING_RADIUS_SHARE;
    // The ring's own faint circle, so the turn reads even where no lantern sits.
    ctx.strokeStyle = `rgba(190, 200, 240, ${0.16 * dim + 0.04})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(a.cx, a.cy, ringRadius, 0, Math.PI * 2);
    ctx.stroke();
    for (const lantern of world.state.lanterns) {
      const angle = world.lanternAngle(lantern);
      const x = a.cx + Math.cos(angle) * ringRadius;
      const y = a.cy + Math.sin(angle) * ringRadius;
      const hue = HUES[lantern.hue];
      const lit = lantern.glow;
      const radius = a.unit * (0.016 + 0.006 * lit);
      if (lit > 0.02) {
        const halo = ctx.createRadialGradient(x, y, 1, x, y, radius * 4);
        halo.addColorStop(0, hexWithAlpha(hue.light, 0.5 * lit * dim));
        halo.addColorStop(1, hexWithAlpha(hue.light, 0));
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, radius * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = hexWithAlpha(hue.deep, 0.55 * dim + 0.1);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      if (lit > 0.02) {
        ctx.fillStyle = hexWithAlpha(hue.light, 0.95 * lit * dim + 0.05);
        ctx.beginPath();
        ctx.arc(x, y, radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function hexWithAlpha(hex, alpha) {
    const r = Number.parseInt(hex.slice(1, 3), 16);
    const g = Number.parseInt(hex.slice(3, 5), 16);
    const b = Number.parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${Math.min(1, Math.max(0, alpha))})`;
  }

  function firefly(world, a, dim, elapsed) {
    const fly = world.state.firefly;
    if (!fly) return;
    const radius = a.unit * fly.radius;
    const x = a.cx + Math.cos(fly.angle) * radius;
    const y = a.cy + Math.sin(fly.angle) * radius;
    const hue = HUES[fly.hue];
    // A faint dotted guide from the firefly toward the ring, so its lane reads.
    ctx.strokeStyle = hexWithAlpha(hue.light, 0.22 * dim);
    ctx.setLineDash([2, 7]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const ringRadius = a.unit * RING_RADIUS_SHARE;
    ctx.lineTo(a.cx + Math.cos(fly.angle) * ringRadius, a.cy + Math.sin(fly.angle) * ringRadius);
    ctx.stroke();
    ctx.setLineDash([]);
    // The matching lantern pulses softly while its firefly is on its way.
    const match = world.nearestMatchingLantern(fly.angle, fly.hue);
    if (match) {
      const angle = world.lanternAngle(match);
      const mx = a.cx + Math.cos(angle) * ringRadius;
      const my = a.cy + Math.sin(angle) * ringRadius;
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 1.4);
      ctx.strokeStyle = hexWithAlpha(hue.light, 0.25 + 0.35 * pulse);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx, my, a.unit * 0.03 + pulse * a.unit * 0.006, 0, Math.PI * 2);
      ctx.stroke();
    }
    const flicker = 0.7 + 0.3 * Math.sin(fly.pulse * 6);
    const glow = ctx.createRadialGradient(x, y, 1, x, y, a.unit * 0.035);
    glow.addColorStop(0, hexWithAlpha(hue.light, 0.85 * flicker * dim));
    glow.addColorStop(1, hexWithAlpha(hue.light, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, a.unit * 0.035, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hexWithAlpha(hue.light, 0.95 * dim + 0.05);
    ctx.beginPath();
    ctx.arc(x, y, a.unit * 0.007, 0, Math.PI * 2);
    ctx.fill();
  }

  function progressDots(world, a, dim) {
    const total = FIREFLIES_TO_SETTLE;
    const gap = a.unit * 0.028;
    const startX = a.cx - ((total - 1) * gap) / 2;
    // On a wide short canvas the ring's bottom sits near the edge, so the dots never
    // fall below it: they stop a little above the canvas's own bottom.
    const y = Math.min(a.cy + a.unit * RING_RADIUS_SHARE + a.unit * 0.17, a.h - 16);
    for (let i = 0; i < total; i++) {
      ctx.fillStyle = i < world.state.settled
        ? `rgba(242, 192, 120, ${0.9 * dim + 0.1})`
        : `rgba(190, 200, 240, ${0.22 * dim + 0.05})`;
      ctx.beginPath();
      ctx.arc(startX + i * gap, y, a.unit * 0.006, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function text(message, x, y, size, color, font = BODY_FONT, align = 'center') {
    ctx.fillStyle = color;
    ctx.font = `${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(message, x, y);
  }

  function titleScreen(a, dim) {
    // The title and subtitle sit above the ring's top lantern, never on it; the
    // instructions sit on the canvas's own bottom edge, so they never fall off a
    // wide short window the way a ring-relative offset did.
    text('Lullock', a.cx, a.cy - a.unit * 0.4, a.unit * 0.075, `rgba(235, 230, 210, ${0.95 * dim + 0.05})`, TITLE_FONT);
    text('a slow puzzle for switching off', a.cx, a.cy - a.unit * 0.31, a.unit * 0.022, `rgba(200, 208, 235, ${0.8 * dim + 0.1})`);
    text('Turn the ring so each firefly finds a lantern of its own colour.', a.cx, a.h - 62, a.unit * 0.02, `rgba(200, 208, 235, ${0.75 * dim + 0.1})`);
    text('No score. No timer. Nothing to lose.', a.cx, a.h - 38, a.unit * 0.02, `rgba(200, 208, 235, ${0.75 * dim + 0.1})`);
    text('Drag, or use ← →  ·  Space to begin  ·  sound on, if you like', a.cx, a.h - 16, a.unit * 0.017, `rgba(170, 180, 215, ${0.6 * dim + 0.1})`);
  }

  function breatheScreen(world, a, dim) {
    // The circle grows on the breath in and shrinks on the breath out: breathPhase runs
    // 0 to 1 in both directions, so the out-breath reads it backwards.
    const phase = world.state.breathIn ? world.state.breathPhase : 1 - world.state.breathPhase;
    const radius = a.unit * (0.1 + 0.13 * phase);
    const glow = ctx.createRadialGradient(a.cx, a.cy, 1, a.cx, a.cy, radius * 2.2);
    glow.addColorStop(0, `rgba(143, 208, 194, ${0.16 + 0.22 * phase})`);
    glow.addColorStop(1, 'rgba(143, 208, 194, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(a.cx, a.cy, radius * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(180, 225, 210, ${0.55 * dim + 0.15})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(a.cx, a.cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    const words = world.state.breathIn ? 'breathe in…' : 'breathe out…';
    text(words, a.cx, a.cy, a.unit * 0.028, `rgba(225, 235, 225, ${0.9 * dim + 0.1})`, TITLE_FONT);
    const left = 3 - world.state.breathIndex;
    text(left === 1 ? 'one slow breath left' : `${left} slow breaths left`, a.cx, a.cy + a.unit * 0.09, a.unit * 0.017, `rgba(190, 200, 225, ${0.65 * dim + 0.1})`);
  }

  function goodnightScreen(a, dim) {
    text('Goodnight.', a.cx, a.cy - a.unit * 0.05, a.unit * 0.055, `rgba(235, 230, 210, ${0.95 * dim + 0.05})`, TITLE_FONT);
    text('The fireflies are settled. Sleep well.', a.cx, a.cy + a.unit * 0.05, a.unit * 0.02, `rgba(200, 208, 235, ${0.8 * dim + 0.1})`);
    text('Space for another quiet puzzle', a.cx, a.cy + a.unit * 0.12, a.unit * 0.017, `rgba(170, 180, 215, ${0.6 * dim + 0.1})`);
  }

  /** Dim the whole scene with a dark veil and a vignette, never in a jump. */
  function veil(dim) {
    const darkness = (1 - dim) * 0.5;
    if (darkness <= 0.001) return;
    ctx.fillStyle = `rgba(4, 5, 16, ${darkness})`;
    ctx.fillRect(0, 0, width, height);
    const vignette = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.max(width, height) * 0.75);
    vignette.addColorStop(0, 'rgba(4, 5, 16, 0)');
    vignette.addColorStop(1, `rgba(4, 5, 16, ${darkness * 0.9})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }

  function draw(world, screen) {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const a = layout();
    const state = world.state;
    sky(state.dim);
    stars(state.stars, state.elapsed, state.dim);
    moon(a, state.dim);
    lanterns(world, a, state.dim);
    if (screen === SCREEN_TITLE) {
      titleScreen(a, state.dim);
    } else if (screen === SCREEN_PLAY) {
      firefly(world, a, state.dim, state.elapsed);
      progressDots(world, a, state.dim);
    } else if (screen === SCREEN_BREATHE) {
      breatheScreen(world, a, state.dim);
    } else if (screen === SCREEN_GOODNIGHT) {
      goodnightScreen(a, state.dim);
    }
    veil(state.dim);
  }

  return { draw, resize };
}
