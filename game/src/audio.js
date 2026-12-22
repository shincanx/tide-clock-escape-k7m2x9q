// audio.js — every sound is synthesised with WebAudio; no audio files.
// Rain and dripping water run quietly underneath, clicks and chimes answer
// each action at once so a lock feels like it has weight.

let ctx = null;
let master = null;
let ambienceStarted = false;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, { type = "sine", seconds = 0.18, gain = 0.22, slideTo = null, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || !master) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const env = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst({ seconds = 0.12, gain = 0.14, lowpass = 2400, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || !master) return;
  const t0 = ac.currentTime + delay;
  const length = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = lowpass;
  const env = ac.createGain();
  env.gain.value = gain;
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

export const sounds = {
  click() { tone(880, { type: "triangle", seconds: 0.07, gain: 0.12 }); },
  pickup() {
    tone(660, { type: "triangle", seconds: 0.12, gain: 0.16 });
    tone(990, { type: "triangle", seconds: 0.16, gain: 0.14, delay: 0.07 });
  },
  dialTick() { noiseBurst({ seconds: 0.045, gain: 0.16, lowpass: 3600 }); },
  denied() {
    tone(196, { type: "square", seconds: 0.16, gain: 0.07 });
    tone(185, { type: "square", seconds: 0.22, gain: 0.07, delay: 0.13 });
  },
  padlockOpen() {
    noiseBurst({ seconds: 0.08, gain: 0.2, lowpass: 3000 });
    tone(523, { type: "triangle", seconds: 0.3, gain: 0.18, delay: 0.05 });
    tone(784, { type: "triangle", seconds: 0.42, gain: 0.16, delay: 0.16 });
  },
  oilSqueak() { tone(1400, { type: "sine", seconds: 0.28, gain: 0.06, slideTo: 700 }); },
  crankTurn() {
    for (let i = 0; i < 5; i++) noiseBurst({ seconds: 0.05, gain: 0.13, lowpass: 2000, delay: i * 0.11 });
  },
  chime() {
    // The grandfather clock strikes: three low bells, then the case clicks.
    [392, 392, 523].forEach((freq, i) =>
      tone(freq, { type: "sine", seconds: 1.1, gain: 0.2, delay: i * 0.42 }));
    noiseBurst({ seconds: 0.07, gain: 0.16, lowpass: 2800, delay: 1.3 });
  },
  deadbolt() {
    noiseBurst({ seconds: 0.1, gain: 0.22, lowpass: 1600 });
    tone(147, { type: "triangle", seconds: 0.24, gain: 0.2, delay: 0.06 });
  },
  keypadBeep() { tone(1175, { type: "square", seconds: 0.07, gain: 0.05 }); },
  doorOpen() {
    noiseBurst({ seconds: 0.7, gain: 0.1, lowpass: 700 });
    [523, 659, 784, 1047].forEach((freq, i) =>
      tone(freq, { type: "triangle", seconds: 0.7, gain: 0.15, delay: 0.15 + i * 0.16 }));
  },
  splash() { noiseBurst({ seconds: 0.3, gain: 0.09, lowpass: 900 }); },
};

export function setSoundOn(on) {
  const ac = ensureContext();
  if (master) master.gain.value = on ? 0.5 : 0;
  if (ac && ac.state === "suspended") ac.resume();
}

// Quiet rain: filtered noise looping, plus a slow drip every few seconds.
export function startAmbience() {
  const ac = ensureContext();
  if (!ac || !master || ambienceStarted) return;
  ambienceStarted = true;
  if (ac.state === "suspended") ac.resume();
  const length = ac.sampleRate * 2;
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.72 + white * 0.28;
    data[i] = last * 0.5;
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 1100;
  const gain = ac.createGain();
  gain.gain.value = 0.055;
  src.connect(filter).connect(gain).connect(master);
  src.start();
  const drip = () => {
    tone(1500 + Math.random() * 500, { seconds: 0.14, gain: 0.035, slideTo: 620 });
    setTimeout(drip, 2600 + Math.random() * 3400);
  };
  setTimeout(drip, 1800);
}
