// All sound is made here, live. People speak as small struck instruments.
// If you use your own voice it is held in memory only, and played back through the room.
let ctx, master, dry, wet, drone = [], muted = false;
const VOICE = {
  Aarav:  { base: 220, type: 'triangle', scale: [0, 3, 5, 7, 10] },
  Rhea:   { base: 330, type: 'sine',     scale: [0, 2, 3, 7, 9] },
  Prachi: { base: 440, type: 'sine',     scale: [0, 2, 4, 7, 9] },
  Kabir:  { base: 165, type: 'triangle', scale: [0, 2, 4, 7, 9] },
  Neha:   { base: 294, type: 'sine',     scale: [0, 3, 5, 7, 10] },
  Vikram: { base: 147, type: 'triangle', scale: [0, 2, 5, 7, 9] },
  Meher:  { base: 392, type: 'sine',     scale: [0, 2, 4, 7, 11] },
  Dev:    { base: 196, type: 'triangle', scale: [0, 3, 5, 7, 8] },
  Ishaan: { base: 247, type: 'triangle', scale: [0, 2, 3, 7, 10] }
};
const CHORD = { hall: [98, 147, 220], red: [87.3, 130.8, 155.6], amber: [110, 164.8, 277.2], blue: [73.4, 110, 174.6] };

export function start() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : .8;
  const lim = ctx.createDynamicsCompressor(); master.connect(lim); lim.connect(ctx.destination);
  dry = ctx.createGain(); dry.connect(master);
  const conv = ctx.createConvolver(), len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  conv.buffer = ir; wet = ctx.createGain(); wet.gain.value = .5; wet.connect(conv); conv.connect(master);
}
export const setMuted = m => { muted = m; if (ctx) master.gain.setTargetAtTime(m ? 0 : .8, ctx.currentTime, .05); };

export function room(name) {
  if (!ctx) return;
  const t = ctx.currentTime;
  drone.forEach(d => { d.g.gain.setTargetAtTime(0, t, .7); d.o.stop(t + 5); d.l.stop(t + 5); });
  drone = CHORD[name].map((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.type = i ? 'sine' : 'triangle'; o.frequency.value = f; g.gain.value = 0;
    g.gain.setTargetAtTime(.03 / (i + 1), t, 1.4);
    l.frequency.value = .07 + i * .05; lg.gain.value = .01 / (i + 1); l.connect(lg); lg.connect(g.gain);
    o.connect(g); g.connect(master); g.connect(wet); o.start(); l.start();
    return { o, g, l };
  });
}

function hit(f, { type = 'sine', dur = .22, vol = .16, far = 0, bend = 1, at = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * bend, t + dur);
  o2.frequency.value = f * 3.98; g2.gain.setValueAtTime(vol * .25, t); g2.gain.exponentialRampToValueAtTime(.0001, t + .05);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(far ? wet : dry); if (!far) g.connect(wet);
  o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + .1);
}
export function syllable(who, i) {
  const v = VOICE[who]; if (!v) return;
  const n = v.scale[(i * 7 + (i % 3) * 2) % 5];
  hit(v.base * 2 ** (n / 12), { type: v.type, vol: .11, bend: i % 4 === 3 ? 1.06 : .97 });
}

function noise(dur, from, to, vol, out) {
  const n = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  n.buffer = b; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  n.connect(f); f.connect(g); g.connect(out); n.start();
}

// Your words leaving you, or coming back at you when `far` is set.
export function you(tone, level, far = 0) {
  if (!ctx) return;
  const v = [.09, .15, .24][level], o = { far };
  if (tone === 'open')  [196, 246.9, 293.7, 392].forEach((f, i) => hit(f, { ...o, vol: v, dur: 1.1, at: i * .09 }));
  if (tone === 'sharp') [622, 587, 659, 466].forEach((f, i) => hit(f, { ...o, type: 'square', vol: v * .45, dur: .12, at: i * .075 }));
  if (tone === 'big')   [65.4, 98, 69.3].forEach((f, i) => hit(f, { ...o, type: 'sawtooth', vol: v * 1.1, dur: 1.2, at: i * .16, bend: .8 }));
  if (tone === 'gone')  [330, 262, 208].forEach((f, i) => hit(f, { ...o, vol: v * .5 / (i + 1), dur: .7, at: i * .26, bend: .9 }));
  noise(1.3, tone === 'sharp' ? 2600 : 900, 160, .05 + level * .05, far ? wet : dry);
}
export const note = (f, dur = .5) => hit(f, { dur, vol: .2 });
export const knock = () => { if (ctx) { hit(150, { dur: .07, vol: .5, bend: .55 }); noise(.05, 1400, 500, .3, dry); } };
export const tick = up => hit(up ? 520 : 390, { dur: .09, vol: .07 });
export const door = () => { if (ctx) { noise(1.4, 200, 1100, .12, wet); hit(98, { dur: 1.6, vol: .14 }); } };
export const land = tone => hit(tone === 'open' ? 523 : tone === 'big' ? 58 : tone === 'sharp' ? 740 : 185, { dur: .8, vol: .16, far: 1, bend: tone === 'open' ? 1.01 : .7 });

// ---- microphone -------------------------------------------------------------
let stream, analyser, rec, chunks, peak, buf;
export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
export async function micOn() {
  start();
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } });
  analyser = ctx.createAnalyser(); analyser.fftSize = 1024; buf = new Float32Array(1024);
  ctx.createMediaStreamSource(stream).connect(analyser);
}
export function micOff() { stream?.getTracks().forEach(t => t.stop()); stream = analyser = null; }
export function recStart() {
  chunks = []; peak = 0;
  try { rec = new MediaRecorder(stream); rec.ondataavailable = e => e.data.size && chunks.push(e.data); rec.start(); } catch { rec = null; }
}
// Smoothed loudness of this take so far, 0 to 1.
export function micLevel() {
  if (!analyser) return 0;
  analyser.getFloatTimeDomainData(buf);
  let s = 0; for (const x of buf) s += x * x;
  const now = Math.min(1, Math.sqrt(s / buf.length) / .2);
  peak = Math.max(peak * .998, peak + (now - peak) * .25);
  return peak;
}
export function recStop() {
  return new Promise(res => {
    if (!rec || rec.state === 'inactive') return res(null);
    const bail = setTimeout(() => res(null), 2500);
    rec.onstop = async () => {
      try { const b = await new Blob(chunks, { type: rec.mimeType }).arrayBuffer(); res(await ctx.decodeAudioData(b)); }
      catch { res(null); }
      clearTimeout(bail);
    };
    rec.stop();
  });
}
let playing;
export function playBack(audio, tone) {
  stopBack(); if (!ctx || !audio) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  s.buffer = audio; f.type = tone === 'gone' ? 'lowpass' : tone === 'sharp' ? 'highpass' : 'lowshelf';
  f.frequency.value = tone === 'gone' ? 700 : tone === 'sharp' ? 500 : 250; f.gain.value = tone === 'big' ? 12 : 2;
  s.playbackRate.value = tone === 'big' ? .86 : 1;
  g.gain.value = { open: 1.2, sharp: 1.7, big: 2, gone: .7 }[tone];
  s.connect(f); f.connect(g); g.connect(dry); g.connect(wet); s.start(); playing = s;
}
export function stopBack() { try { playing?.stop(); } catch {} playing = null; }
