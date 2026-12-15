// Sound, synthesised with WebAudio — no audio files. A soft gallery hush
// under everything, a glassy chime that climbs with the combo on each find,
// a low wooden thud for a wrong mark, a shimmer for hints and a small
// fanfare when a room clears. Nothing plays until the first interaction,
// and M mutes the lot.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, { type = 'sine', at = 0, length = 0.35, gain = 0.16, slideTo = null } = {}) {
    if (!ensure()) return;
    const start = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + length);
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(env).connect(master);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
    find(combo) {
      const step = Math.min(combo - 1, 8);
      const base = 660 * Math.pow(2, step / 12);
      tone(base, { type: 'sine', length: 0.4, gain: 0.18 });
      tone(base * 1.5, { type: 'sine', at: 0.07, length: 0.45, gain: 0.13 });
      tone(base * 2, { type: 'triangle', at: 0.14, length: 0.5, gain: 0.08 });
    },
    wrong() {
      tone(140, { type: 'triangle', length: 0.28, gain: 0.2, slideTo: 82 });
      tone(70, { type: 'sine', length: 0.3, gain: 0.14 });
    },
    again() { tone(440, { type: 'sine', length: 0.16, gain: 0.08 }); },
    hint() {
      for (let i = 0; i < 4; i += 1) {
        tone(1180 + i * 220, { type: 'sine', at: i * 0.09, length: 0.4, gain: 0.07 });
      }
    },
    tick() { tone(980, { type: 'square', length: 0.06, gain: 0.045 }); },
    roomClear() {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        tone(freq, { type: 'triangle', at: i * 0.13, length: 0.7, gain: 0.15 });
      });
      tone(1318.5, { type: 'sine', at: 0.55, length: 0.9, gain: 0.1 });
    },
    timeUp() {
      tone(392, { type: 'triangle', length: 0.5, gain: 0.14 });
      tone(311, { type: 'triangle', at: 0.28, length: 0.7, gain: 0.14 });
    },
    click() { tone(720, { type: 'sine', length: 0.09, gain: 0.06 }); },
  };
}
