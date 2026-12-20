// 소리: 관중은 실제 녹음, 부딪는 소리는 CC0 녹음, 바람·바퀴·폭포는 잡음을 깎아 만든다
let A = null, out, B = {}, wind, roll, fall, buzz, hum, on = true, cries = [], raw = null;
const CH = { roar: [[.1, 9.69], [9.95, 8.49], [18.6, 8.69]], cheer: [[27.45, 5.49], [33.1, 5.79], [39.05, 5.39]], small: [[44.6, 3.29], [48.05, 3.79], [52, 3.24]] };
export const load = () => raw ||= Promise.all(['cheers.m4a', 'bump1.wav', 'bump2.wav', 'crash.wav'].map(n => fetch('a/' + n).then(r => r.arrayBuffer()).then(b => [n.split('.')[0], b]).catch(() => null)));
export function start() {
  if (A) { A.resume(); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const c = A.createDynamicsCompressor(); c.threshold.value = -13; c.ratio.value = 5; c.attack.value = .003; c.release.value = .18; out = A.createGain(); out.gain.value = on ? .7 : 0; const lim = A.createGain(); lim.gain.value = .72; out.connect(c).connect(lim).connect(A.destination);
  load().then(l => l.forEach(e => e && A.decodeAudioData(e[1].slice(0), b => B[e[0]] = b, () => { })));
  const n = A.createBuffer(1, A.sampleRate * 3, A.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (type, f, q) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = n; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(0, Math.random() * 2); return { b, g }; };
  wind = loop('bandpass', 400, .5); hum = loop('lowpass', 160, .4); roll = loop('bandpass', 180, .9); fall = loop('lowpass', 900, .3);
  const tick = A.createBuffer(1, A.sampleRate, A.sampleRate), t = tick.getChannelData(0); for (let k = 0; k < 24; k++) for (let i = 0; i < 180; i++) t[(k * A.sampleRate / 24 | 0) + i] = (Math.random() * 2 - 1) * Math.exp(-i / 22) * (k % 2 ? 1 : .8); // 뒷바퀴 딸깍이
  const s = A.createBufferSource(), h = A.createBiquadFilter(); s.buffer = tick; s.loop = true; h.type = 'highpass'; h.frequency.value = 2600; buzz = { s, g: A.createGain() }; buzz.g.gain.value = 0; s.connect(h).connect(buzz.g).connect(out); s.start();
}
export const mute = v => { on = !v; if (A) out.gain.setTargetAtTime(on ? .7 : 0, A.currentTime, .05); };
export const pause = v => { if (A) v ? A.suspend() : A.resume(); };
const set = (p, v, t = .08) => p.setTargetAtTime(v, A.currentTime, t);
export function run({ v, air, zone, boost, water, dark, steer }) {
  if (!A) return; const k = Math.min(1.35, v / 30); set(wind.b.frequency, 320 + k * k * 1300 + (boost ? 350 : 0)); set(wind.g.gain, (k * k * .34 + (boost ? .12 : 0)) * (air ? 1.35 : 1) * (dark ? .75 : 1)); set(hum.g.gain, k * k * .55);
  const g = [[900, .10, .5], [210, .34, 1.1], [320, .30, 1.4], [520, .30, 2.4], [150, .30, .8]][zone] || [210, .34, 1.1]; set(roll.b.frequency, g[0] * (.5 + k * .8)); set(roll.g.gain, air ? 0 : g[1] * k * (1 + Math.abs(steer) * .5), .04); roll.b.Q.value = g[2]; set(fall.g.gain, water * .6, .2); buzz.s.playbackRate.value = .5 + k * 1.9; set(buzz.g.gain, (air ? .16 : boost ? 0 : .045) * Math.min(1, k * 2));
}
export function play(n, g = 1, rate = 1) { if (!A || !B[n]) return; const s = A.createBufferSource(), q = A.createGain(); s.buffer = B[n]; s.playbackRate.value = rate * (.95 + Math.random() * .1); q.gain.value = g; s.connect(q).connect(out); s.start(); }
export function thump(g = 1) { if (!A) return; const t = A.currentTime, o = A.createOscillator(), q = A.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(38, t + .16); q.gain.setValueAtTime(g, t); q.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(q).connect(out); o.start(t); o.stop(t + .3); }
export function whoosh(g = .5) { if (!A) return; const t = A.currentTime, s = A.createBufferSource(), b = A.createBiquadFilter(), q = A.createGain(), n = A.createBuffer(1, A.sampleRate * .6, A.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; s.buffer = n; b.type = 'bandpass'; b.Q.value = 1.2; b.frequency.setValueAtTime(500, t); b.frequency.exponentialRampToValueAtTime(2600, t + .18); b.frequency.exponentialRampToValueAtTime(350, t + .55); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(g, t + .12); q.gain.linearRampToValueAtTime(0, t + .55); s.connect(b).connect(q).connect(out); s.start(); }
export function beep(hi) { if (!A) return; const t = A.currentTime; for (const [f, a] of [[hi ? 1046 : 523, .22], [hi ? 2093 : 1046, .07]]) { const o = A.createOscillator(), q = A.createGain(), d = hi ? .6 : .18; o.type = 'triangle'; o.frequency.value = f; q.gain.setValueAtTime(a, t); q.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(q).connect(out); o.start(t); o.stop(t + d); } }
export function crowd(k, g = 1) { if (!A || !B.cheers) return; const t = A.currentTime, l = CH[k], [a, d] = l[Math.random() * l.length | 0], s = A.createBufferSource(), q = A.createGain(); cries.forEach(c => c.gain.setTargetAtTime(0, t, .4)); cries = [q]; s.buffer = B.cheers; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(g, t + .15); s.connect(q).connect(out); s.start(t, a, d); }
