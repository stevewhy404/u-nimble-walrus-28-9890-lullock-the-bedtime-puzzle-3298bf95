// Lullock's input: drag the ring with the mouse or a finger, or turn it slowly with the
// arrow keys (or A and D). Space, Enter or a click confirms: begin on the title screen,
// begin again on the goodnight screen. Nothing here is timed or scored; a held key turns
// the ring at the same unhurried pace as a drag.

import { RING_TURN_SPEED } from './config.js';

export const ACTION_CONFIRM = 1;

/** Read the player's drag and keys, and hand the loop a turn rate and any confirm. */
export function createInput(canvas) {
  let turnKeys = 0;
  let actions = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let dragTurn = 0;
  let pointerSeen = false;

  function angleOf(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.atan2(clientY - cy, clientX - cx);
  }

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    pointerSeen = true;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    // The turn is the change in angle around the canvas centre, so a circular drag
    // feels natural and a straight drag still turns the ring.
    const now = angleOf(event.clientX, event.clientY);
    const before = angleOf(lastX, lastY);
    let delta = now - before;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    dragTurn = delta * 60;
    lastX = event.clientX;
    lastY = event.clientY;
  });
  function endDrag() {
    dragging = false;
    dragTurn = 0;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  // A click without a drag is a confirm, not a turn.
  canvas.addEventListener('click', () => {
    if (!pointerSeen) return;
    actions |= ACTION_CONFIRM;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') turnKeys -= 1;
    else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') turnKeys += 1;
    else if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') turnKeys += 1;
    else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') turnKeys -= 1;
  });

  return {
    /** The ring's turn this frame, radians per second, from drag or keys. */
    turn() {
      if (dragging && dragTurn !== 0) {
        const held = dragTurn;
        dragTurn = 0;
        return Math.max(-RING_TURN_SPEED * 2, Math.min(RING_TURN_SPEED * 2, held));
      }
      return turnKeys * RING_TURN_SPEED;
    },
    /** The actions pressed since the last read, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
