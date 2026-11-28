// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, the breathing cue and goodnight.
//
// ?seed=N fixes the lantern hues, the star field and the fireflies' lanes. ?shot=start|
// play|dim|breathe (with &seed=N) stages that scene instead of running the loop, paints
// it twice and sets window.__shotReady for a screenshot.
import { createRandom } from './random.js';
import { createWorld, PHASE_BREATHE, PHASE_GOODNIGHT, PHASE_PLAY, PHASE_TITLE } from './world.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_BREATHE, SCREEN_GOODNIGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;
/** The world's fixed step, in seconds. */
const STEP = 1 / 60;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.ensure();
    world.start();
    screen = SCREEN_PLAY;
    announce('Playing. Turn the ring so each firefly finds a lantern of its own colour.');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_GOODNIGHT) startGame();
    }

    if (screen === SCREEN_PLAY || screen === SCREEN_BREATHE) {
      while (accumulator >= STEP) {
        const events = world.step(STEP, screen === SCREEN_PLAY ? input.turn() : 0);
        if (events.settled) {
          audio.chime();
          audio.setCalm(world.calm());
        }
        if (world.state.phase === PHASE_BREATHE && screen === SCREEN_PLAY) {
          screen = SCREEN_BREATHE;
          announce('All eight fireflies are settled. Breathe in… breathe out…');
        } else if (world.state.phase === PHASE_GOODNIGHT && screen === SCREEN_BREATHE) {
          screen = SCREEN_GOODNIGHT;
          audio.hush();
          announce('Goodnight. The fireflies are settled.');
        }
        accumulator -= STEP;
      }
      // The breath tone follows the circle: it swells on the breath in and fades on
      // the breath out, so it never rises while the circle is shrinking.
      if (screen === SCREEN_BREATHE) {
        const phase = world.state.breathIn ? world.state.breathPhase : 1 - world.state.breathPhase;
        audio.breathe(phase);
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen);
  }

  // Leaving the tab pauses nothing — there is nothing to lose — but the hum quiets.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.setCalm(1);
    else audio.setCalm(world.calm());
  });

  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
