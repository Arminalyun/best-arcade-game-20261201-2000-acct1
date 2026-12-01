// Synthesized sound effects: every sound is an oscillator (or a short noise burst)
// shaped by a gain envelope, so the game needs no audio files at all. The audio
// context is created on the first user gesture, never before, so autoplay rules
// never block the page.
export function createAudio() {
  let ctx = null;
  let noiseBuffer = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const length = Math.floor(ctx.sampleRate * 0.25);
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    } catch {
      ctx = null;
    }
    return ctx;
  }

  /** A single oscillator tone that slides from `fromHz` to `toHz` over `seconds`. */
  function tone({ type = 'square', fromHz = 440, toHz = 440, seconds = 0.12, volume = 0.12, delay = 0 }) {
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fromHz, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), t0 + seconds);
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + seconds + 0.02);
    } catch {
      // Sound is garnish: a failed blip never breaks the game.
    }
  }

  /** A burst of filtered noise, for explosions. */
  function noise({ seconds = 0.25, volume = 0.2, cutoff = 1200 }) {
    const ac = ensure();
    if (!ac || !noiseBuffer) return;
    try {
      const t0 = ac.currentTime;
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, t0);
      filter.frequency.exponentialRampToValueAtTime(120, t0 + seconds);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start(t0);
      src.stop(t0 + seconds + 0.02);
    } catch {
      // Sound is garnish.
    }
  }

  return {
    /** Call from any user gesture so the context is allowed to start. */
    unlock() {
      ensure();
    },
    shoot() {
      tone({ type: 'square', fromHz: 880, toHz: 320, seconds: 0.07, volume: 0.05 });
    },
    explode() {
      noise({ seconds: 0.28, volume: 0.22, cutoff: 1600 });
      tone({ type: 'sawtooth', fromHz: 220, toHz: 40, seconds: 0.25, volume: 0.1 });
    },
    hit() {
      noise({ seconds: 0.4, volume: 0.3, cutoff: 900 });
      tone({ type: 'sawtooth', fromHz: 160, toHz: 30, seconds: 0.4, volume: 0.18 });
    },
    nearMiss() {
      tone({ type: 'sine', fromHz: 1320, toHz: 1760, seconds: 0.09, volume: 0.09 });
    },
    medal() {
      tone({ type: 'triangle', fromHz: 660, toHz: 660, seconds: 0.1, volume: 0.12 });
      tone({ type: 'triangle', fromHz: 990, toHz: 990, seconds: 0.16, volume: 0.12, delay: 0.09 });
    },
    dash() {
      noise({ seconds: 0.12, volume: 0.08, cutoff: 3200 });
    },
    waveHorn() {
      tone({ type: 'triangle', fromHz: 330, toHz: 330, seconds: 0.16, volume: 0.14 });
      tone({ type: 'triangle', fromHz: 495, toHz: 495, seconds: 0.22, volume: 0.14, delay: 0.16 });
    },
    gameOver() {
      tone({ type: 'triangle', fromHz: 392, toHz: 392, seconds: 0.3, volume: 0.14 });
      tone({ type: 'triangle', fromHz: 311, toHz: 311, seconds: 0.3, volume: 0.14, delay: 0.28 });
      tone({ type: 'triangle', fromHz: 233, toHz: 180, seconds: 0.55, volume: 0.14, delay: 0.56 });
    },
  };
}
