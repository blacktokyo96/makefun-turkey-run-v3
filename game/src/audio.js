// Synthesized sound effects: gobble, knife whoosh, oven roar, banjo sting, escape jingle.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.15, when = 0, slideTo = null) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol = 0.2, when = 0, filterFreq = 1200) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
  }
  return {
    unlock() { ensure(); },
    setMuted(m) { muted = m; },
    gobble() {
      tone(320, 0.09, 'square', 0.12, 0, 180);
      tone(320, 0.09, 'square', 0.12, 0.12, 180);
      tone(420, 0.14, 'square', 0.12, 0.24, 220);
    },
    jump() { tone(300, 0.18, 'sine', 0.1, 0, 620); },
    dash() { noise(0.22, 0.14, 0, 2400); },
    whoosh() { noise(0.35, 0.2, 0, 3200); },
    roar() { noise(0.7, 0.22, 0, 700); tone(70, 0.6, 'sawtooth', 0.08, 0, 45); },
    sting() {
      tone(220, 0.12, 'triangle', 0.18, 0);
      tone(277, 0.12, 'triangle', 0.18, 0.1);
      tone(330, 0.25, 'triangle', 0.18, 0.2);
    },
    hit() { tone(140, 0.25, 'sawtooth', 0.16, 0, 60); noise(0.15, 0.18, 0, 900); },
    pickup() { tone(660, 0.08, 'sine', 0.1, 0, 880); },
    wishbone() {
      tone(523, 0.1, 'sine', 0.12, 0);
      tone(659, 0.1, 'sine', 0.12, 0.09);
      tone(784, 0.2, 'sine', 0.12, 0.18);
    },
    escape() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.13));
    },
    caught() {
      [392, 370, 349, 311].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.1, i * 0.18));
    },
  };
}
