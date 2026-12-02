// Small synthesized stingers and a speed-following engine. No samples.

export function createAudio() {
  let ctx = null;
  let engine = null;
  let filter = null;
  let gain = null;

  function tone(freq, duration, type, volume) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.value = volume;
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  }

  return {
    unlock() {
      if (ctx) {
        if (ctx.state === 'suspended') ctx.resume();
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
      engine = ctx.createOscillator();
      engine.type = 'sawtooth';
      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 280;
      gain = ctx.createGain();
      gain.gain.value = 0;
      engine.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      engine.start();
    },
    blip(step) {
      tone(220 + (3 - step) * 90, 0.12, 'square', 0.05);
    },
    go() {
      tone(523, 0.16, 'square', 0.06);
      tone(784, 0.22, 'square', 0.04);
    },
    lap() {
      tone(660, 0.1, 'triangle', 0.05);
      tone(880, 0.16, 'triangle', 0.04);
    },
    finish() {
      tone(523, 0.18, 'triangle', 0.06);
      tone(659, 0.22, 'triangle', 0.05);
      tone(784, 0.32, 'triangle', 0.05);
    },
    sink() {
      tone(180, 0.4, 'sine', 0.06);
      tone(90, 0.5, 'sine', 0.05);
    },
    engine(game) {
      if (!ctx || !gain) return;
      const racing = game.mode === 'race' || game.mode === 'count';
      const car = game.cars[0];
      const speed = racing ? Math.abs(car.speed) : 0;
      const throttle = racing && car.speed > 40 ? 1 : 0;
      engine.frequency.value = 48 + speed * 0.22;
      filter.frequency.value = 240 + speed * 0.7;
      gain.gain.value = racing ? 0.012 + throttle * 0.02 + speed * 0.00003 : 0;
    },
  };
}
