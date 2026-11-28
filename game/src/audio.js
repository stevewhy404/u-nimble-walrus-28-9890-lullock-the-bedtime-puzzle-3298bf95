// Lullock's sound: nothing is a file. A soft pad hums underneath the whole session and
// quiets as fireflies settle; each settle rings one quiet chime; the closing breath swells a
// single low tone in and out with the breathing circle. Everything is made with oscillators,
// so the app loads no audio over the network and asks for no permission beyond a first click.

// The pad's two voices, a fifth apart, kept low enough to sit under thought.
const PAD_FREQUENCIES = [174.61, 261.63];
const PAD_TYPE = 'sine';
// The chime's three notes, struck soft and left to fade on their own.
const CHIME_FREQUENCIES = [523.25, 659.25, 783.99];
// The breath tone, one low voice that follows the breathing circle.
const BREATH_FREQUENCY = 196.0;

/**
 * A quiet soundscape that starts on the player's first gesture (browsers allow audio only
 * after one) and fades with the session's calm: the calmer the scene, the quieter the hum.
 */
export function createAudio() {
  let context = null;
  let padGain = null;
  let breathGain = null;
  let breathOscillator = null;
  let started = false;

  /** Build the context and the pad on the first user gesture; later calls do nothing. */
  function ensure() {
    if (started) {
      if (context && context.state === 'suspended') context.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 640;
      padGain = context.createGain();
      padGain.gain.value = 0.0;
      padGain.connect(filter);
      filter.connect(context.destination);
      for (const frequency of PAD_FREQUENCIES) {
        const voice = context.createOscillator();
        voice.type = PAD_TYPE;
        voice.frequency.value = frequency;
        // A slow, barely-there swell keeps the pad from sounding flat or looped.
        const swell = context.createOscillator();
        swell.frequency.value = 0.05 + Math.random() * 0.04;
        const swellGain = context.createGain();
        swellGain.gain.value = 0.012;
        swell.connect(swellGain);
        swellGain.connect(voice.detune);
        voice.connect(padGain);
        voice.start();
        swell.start();
      }
      breathGain = context.createGain();
      breathGain.gain.value = 0.0;
      breathGain.connect(context.destination);
      breathOscillator = context.createOscillator();
      breathOscillator.type = 'sine';
      breathOscillator.frequency.value = BREATH_FREQUENCY;
      breathOscillator.connect(breathGain);
      breathOscillator.start();
      started = true;
      padGain.gain.linearRampToValueAtTime(0.05, context.currentTime + 2.5);
    } catch {
      // No audio is a fine way to play: the game stays silent and nothing breaks.
      context = null;
    }
  }

  /** Ease the pad toward the session's calm: 0 is the opening hum, 1 is fully quieted. */
  function setCalm(calm) {
    if (!context || !padGain) return;
    const target = 0.05 * (1 - 0.7 * Math.min(1, Math.max(0, calm)));
    padGain.gain.linearRampToValueAtTime(target, context.currentTime + 1.5);
  }

  /** One soft chime when a firefly settles into its lantern. */
  function chime() {
    if (!context) return;
    const now = context.currentTime;
    for (let i = 0; i < CHIME_FREQUENCIES.length; i++) {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = CHIME_FREQUENCIES[i];
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.03 + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      voice.connect(gain);
      gain.connect(context.destination);
      voice.start(now);
      voice.stop(now + 2.5);
    }
  }

  /** Follow the breathing circle: phase 0 is empty lungs, 1 is a full slow breath in. */
  function breathe(phase) {
    if (!context || !breathGain) return;
    breathGain.gain.linearRampToValueAtTime(0.028 * phase, context.currentTime + 0.4);
  }

  /** Fade every voice out at the goodnight screen. */
  function hush() {
    if (!context) return;
    const now = context.currentTime;
    if (padGain) padGain.gain.linearRampToValueAtTime(0.0, now + 2.0);
    if (breathGain) breathGain.gain.linearRampToValueAtTime(0.0, now + 2.0);
  }

  return { ensure, setCalm, chime, breathe, hush };
}
