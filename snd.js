// 소리: 관중은 실제 녹음, 부딪는 소리는 CC0 녹음, 바람·바퀴·폭포는 잡음을 깎아 만든다
import { shotWave, mechWave, hitWave } from './gunsnd.js';
import { master } from './music.js';
let A = null, bus = null, lim0, out, B = {}, wind, roll, fall, grit, buzz, hum, on = true, cries = [], raw = null;
const CH = { roar: [[.1, 9.69], [9.95, 8.49], [18.6, 8.69]], cheer: [[27.45, 5.49], [33.1, 5.79], [39.05, 5.39]], small: [[44.6, 3.29], [48.05, 3.79], [52, 3.24]] };
export const load = () => raw ||= Promise.all(['cheers.m4a', 'bump1.wav', 'bump2.wav', 'crash.wav'].map(n => fetch('a/' + n).then(r => r.arrayBuffer()).then(b => [n.split('.')[0], b]).catch(() => null)));
export function start() { begin(); gunStart(); }
function begin() {
  if (A) { A.resume(); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const c = A.createDynamicsCompressor(); c.threshold.value = -13; c.ratio.value = 5; c.attack.value = .003; c.release.value = .18; out = A.createGain(); out.gain.value = on ? .7 : 0; const lim = lim0 = A.createGain(); lim.gain.value = .72; bus = master(A); out.connect(c).connect(lim).connect(bus);
  Promise.all([load(), yells()]).then(l => l.flat()).then(l => l.forEach(e => e && A.decodeAudioData(e[1].slice(0), b => B[e[0]] = b, () => { })));
  const n = A.createBuffer(1, A.sampleRate * 3, A.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (type, f, q) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = n; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(0, Math.random() * 2); return { b, g }; };
  wind = loop('bandpass', 400, .5); hum = loop('lowpass', 160, .4); roll = loop('bandpass', 180, .9); fall = loop('lowpass', 900, .3); grit = loop('bandpass', 1900, .6); // 자갈 긁는 소리
  const tick = A.createBuffer(1, A.sampleRate, A.sampleRate), t = tick.getChannelData(0); for (let k = 0; k < 24; k++) for (let i = 0; i < 180; i++) t[(k * A.sampleRate / 24 | 0) + i] = (Math.random() * 2 - 1) * Math.exp(-i / 22) * (k % 2 ? 1 : .8); // 뒷바퀴 딸깍이
  const s = A.createBufferSource(), h = A.createBiquadFilter(); s.buffer = tick; s.loop = true; h.type = 'highpass'; h.frequency.value = 2600; buzz = { s, g: A.createGain() }; buzz.g.gain.value = 0; s.connect(h).connect(buzz.g).connect(out); s.start();
}
export const ctx = () => A, tap = () => ({ n: lim0, A, bus }), mbus = () => bus;
export const mute = v => { on = !v; if (A) out.gain.setTargetAtTime(on ? .7 : 0, A.currentTime, .05); };
export const pause = v => { if (A) v ? A.suspend() : A.resume(); };
const set = (p, v, t = .08) => p.setTargetAtTime(v, A.currentTime, t);
export function run({ v, air, zone, boost, water, dark, steer, rough = 0 }) {
  if (!A) return; const k = Math.min(1.35, v / 30); set(wind.b.frequency, 320 + k * k * 1300 + (boost ? 350 : 0)); set(wind.g.gain, (k * k * .34 + (boost ? .12 : 0)) * (air ? 1.35 : 1) * (dark ? .75 : 1)); set(hum.g.gain, k * k * .55);
  const g = [[900, .10, .5], [210, .34, 1.1], [320, .30, 1.4], [520, .30, 2.4], [150, .30, .8]][zone] || [210, .34, 1.1]; set(roll.b.frequency, g[0] * (.5 + k * .8)); set(roll.g.gain, air ? 0 : g[1] * k * (1 + Math.abs(steer) * .5 + rough * 1.6), .04); set(grit.b.frequency, 1300 + k * 1200); set(grit.g.gain, air ? 0 : rough * Math.min(1, k * 1.5) * .55, .04); roll.b.Q.value = g[2]; set(fall.g.gain, water * .6, .2); buzz.s.playbackRate.value = .5 + k * 1.9; set(buzz.g.gain, (air ? .16 : boost ? 0 : .045) * Math.min(1, k * 2));
}
export function play(n, g = 1, rate = 1) { if (!A || !B[n]) return; const s = A.createBufferSource(), q = A.createGain(); s.buffer = B[n]; s.playbackRate.value = rate * (.95 + Math.random() * .1); q.gain.value = g; s.connect(q).connect(out); s.start(); }
// 비명(실제 녹음): 바위에 부딪히면 그 자리에서 짧게, 절벽으로 떨어지면 멀어지며 작아지고 먹먹해지고 낮아지다가 메아리만 남는다. far = 듣는 이와의 거리(m)
let YL = null, lastY = -1; export const yells = () => YL ||= Promise.all(['fall1', 'fall2', 'fall3', 'hit1', 'hit2', 'hit3'].map(n => fetch(`a/yell_${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => [n, b]).catch(() => null)));
export function scream(falling, far = 0, wait = 0) {
  if (!A) return; const k = falling ? 'fall' : 'hit', l = [1, 2, 3].filter(i => B[k + i] && k + i !== lastY); if (!l.length) return; const n = k + l[Math.random() * l.length | 0]; lastY = n;
  const t = A.currentTime + wait, s = A.createBufferSource(), f = A.createBiquadFilter(), q = A.createGain(), g = 1.45 / (1 + far * far / 60), r = .97 + Math.random() * .06, b = B[n], L = falling ? 2.6 : b.duration / r; s.buffer = b; f.type = 'lowpass'; f.Q.value = .3; s.playbackRate.setValueAtTime(r, t); f.frequency.setValueAtTime(far > 8 ? 5000 : 15000, t); if (!falling) { q.gain.setValueAtTime(g * .95, t); } s.connect(f).connect(q).connect(out);
  if (falling) { // 거리에 따라: 처음엔 빨리, 뒤로 갈수록 천천히 작아진다. 멀수록 직접 소리보다 골짜기 울림이 많이 들린다
    const N = 48, c = new Float32Array(N), w = new Float32Array(N); for (let i = 0; i < N; i++) { const x = i / (N - 1), d = 1 + 7 * x ** 1.7; c[i] = g / d * Math.min(1, (1 - x) * 7); w[i] = Math.min(1, .25 + x * 1.6); }
    q.gain.cancelScheduledValues(t); q.gain.setValueCurveAtTime(c, t, L); f.frequency.setValueAtTime(15000, t + .2); f.frequency.exponentialRampToValueAtTime(900, t + L); s.playbackRate.linearRampToValueAtTime(r * .97, t + 1.9);
    const m = A.createGain(), back = A.createGain(); m.gain.setValueCurveAtTime(w, t, L); q.connect(m); back.gain.value = .32; back.gain.setTargetAtTime(0, t + 4, .3); setTimeout(() => { back.disconnect(); m.disconnect(); }, 7000);
    [[.23, -.7], [.37, .7]].forEach(([d, p], k, a) => { const e = A.createDelay(1), x = A.createBiquadFilter(), h = A.createGain(), pn = A.createStereoPanner?.(); e.delayTime.value = d; x.type = 'bandpass'; x.Q.value = .5; x.frequency.value = 1300; h.gain.value = .6; m.connect(e).connect(x).connect(h); x.connect(back); if (k) back.connect(e); if (pn) { pn.pan.value = p; h.connect(pn).connect(out); } else h.connect(out); }); }
  s.start(t); s.stop(t + L + .05);
}
export function thump(g = 1) { if (!A) return; const t = A.currentTime, o = A.createOscillator(), q = A.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(38, t + .16); q.gain.setValueAtTime(g, t); q.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(q).connect(out); o.start(t); o.stop(t + .3); }
export function whoosh(g = .5) { if (!A) return; const t = A.currentTime, s = A.createBufferSource(), b = A.createBiquadFilter(), q = A.createGain(), n = A.createBuffer(1, A.sampleRate * .6, A.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; s.buffer = n; b.type = 'bandpass'; b.Q.value = 1.2; b.frequency.setValueAtTime(500, t); b.frequency.exponentialRampToValueAtTime(2600, t + .18); b.frequency.exponentialRampToValueAtTime(350, t + .55); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(g, t + .12); q.gain.linearRampToValueAtTime(0, t + .55); s.connect(b).connect(q).connect(out); s.start(); }
export function beep(hi) { if (!A) return; const t = A.currentTime; for (const [f, a] of [[hi ? 1046 : 523, .22], [hi ? 2093 : 1046, .07]]) { const o = A.createOscillator(), q = A.createGain(), d = hi ? .6 : .18; o.type = 'triangle'; o.frequency.value = f; q.gain.setValueAtTime(a, t); q.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(q).connect(out); o.start(t); o.stop(t + d); } }
export function crowd(k, g = 1) { if (!A || !B.cheers) return; const t = A.currentTime, l = CH[k], [a, d] = l[Math.random() * l.length | 0], s = A.createBufferSource(), q = A.createGain(); cries.forEach(c => c.gain.setTargetAtTime(0, t, .4)); cries = [q]; s.buffer = B.cheers; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(g, t + .15); s.connect(q).connect(out); s.start(t, a, d); }
// ── 총격전 소리: 총소리·장전·맞는 소리(gunsnd.js)와 울음은 만들어 쓰고, 터지는 소리와 엔진은 CC0 녹음 ──
let shots = null, hits = null, motor = null, gunOn = false;
export function gun(x) { gunOn = x; if (x && !jobOn) { jobOn = true; setTimeout(bake, 400); } if (x) gunRaw ||= Promise.all(['boom', 'body', 'eng'].map(n => fetch('a/' + n + '.wav').then(r => r.arrayBuffer()).then(b => [n, b]).catch(() => null))); if (x && A) gunStart(); if (!x && motor) motor.g.gain.setTargetAtTime(0, A.currentTime, .05); }
let gunRaw = null, gunDone = false;
// 총소리 다섯 가지와 장전 소리: 메뉴가 뜨는 동안 조금씩 미리 만들어 두어 출발할 때 끊기지 않는다
const SR = 44100, WV = [], JOBS = [['s'], ['in'], ['out'], ['rack'], ['h'], ['h'], ['s'], ['s'], ['s'], ['s'], ['h']]; let jobOn = false, putN = 0;
const bake = () => { const q = JOBS.shift(); if (!q) return; const k = q[0]; WV.push([k, k === 's' ? shotWave(SR) : k === 'h' ? hitWave(SR) : mechWave(SR, k)]); put(); setTimeout(bake, 90); };
function put() { if (!A || !shots) return; for (; putN < WV.length; putN++) { const [k, [l, r]] = WV[putN], b = A.createBuffer(2, l.length, SR); b.copyToChannel(l, 0); b.copyToChannel(r, 1); if (k === 's') shots.push(b); else if (k === 'h') hits.push(b); else B['g_' + k] = b; } }
export function gunStart() {
  if (!A || !gunOn || gunDone) return; gunDone = true; gunRaw?.then(l => l.forEach(e => e && A.decodeAudioData(e[1].slice(0), b => { B[e[0]] = b; if (e[0] === 'eng') { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 1400; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(); motor = { s, f, g }; } }, () => { })));
  shots = []; hits = []; put();
}
export function engine(v, bo, air) { if (!motor) return; const k = Math.min(1.4, v / 30), g = k * 3.4 % 1; set(motor.g.gain, gunOn ? .1 + k * .1 + (bo ? .06 : 0) : 0); motor.s.playbackRate.setTargetAtTime(.75 + k * .55 + g * .42 + (bo ? .25 : 0) + (air ? .3 : 0), A.currentTime, .07); set(motor.f.frequency, 800 + k * 1500 + (bo ? 900 : 0)); }
const once = (b, g, rate, at = 0) => { if (!A || !b) return; const s = A.createBufferSource(), q = A.createGain(); s.buffer = b; s.playbackRate.value = rate; q.gain.value = g; s.connect(q).connect(out); s.start(A.currentTime + at); };
let lastShot = -1; export function shot(g = .62) { if (!A || !shots?.length) return; let k = Math.random() * shots.length | 0; if (k === lastShot) k = (k + 1) % shots.length; lastShot = k; once(shots[k], g * (.92 + Math.random() * .16), .965 + Math.random() * .07); } // 같은 소리가 잇달아 나지 않게
export function tick(n = 0) { if (hits?.length) once(hits[Math.random() * hits.length | 0], .42, .92 + Math.min(12, n) * .03 + Math.random() * .08); }
export function reload(end) { if (end) once(B.g_rack, .75, 1); else { once(B.g_out, .6, 1); once(B.g_in, .8, 1, .5); } }
const VOX = { hound: [92, .5, 780, 1500], wing: [330, .45, 1500, 2700], giant: [52, 1.1, 380, 900], dragon: [44, 1.9, 420, 1250] };
export function roar(k, g = .6, die) { // 울음: 낮게 떠는 목청을 입 모양(두 울림)으로 깎는다
  if (!A) return; const [f, L0, a, b] = VOX[k], L = L0 * (die ? .8 : 1), t = A.currentTime, m = A.createGain(), am = A.createGain(), lf = A.createOscillator(), lg = A.createGain(), sh = A.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 3.2); sh.curve = c; am.gain.value = .6; lf.frequency.value = k === 'wing' ? 46 : 24 + Math.random() * 8; lg.gain.value = .45; lf.connect(lg).connect(am.gain);
  for (const d of [1, 1.013, .503]) { const o = A.createOscillator(); o.type = 'sawtooth'; const p = f * d; o.frequency.setValueAtTime(p * .8, t); o.frequency.linearRampToValueAtTime(p * (die ? 1.5 : 1.35), t + L * .22); o.frequency.linearRampToValueAtTime(p * (die ? .5 : .8), t + L); o.connect(am); o.start(t); o.stop(t + L + .05); }
  { const s = A.createBufferSource(), n = A.createBuffer(1, A.sampleRate * L | 0, A.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * .7; s.buffer = n; s.connect(am); s.start(t); }
  am.connect(sh); for (const [fr, q, w] of [[a, 2.2, 1], [b, 3, .55], [170, .8, .7]]) { const x = A.createBiquadFilter(), y = A.createGain(); x.type = 'bandpass'; x.Q.value = q; x.frequency.setValueAtTime(fr * .7, t); x.frequency.linearRampToValueAtTime(fr * 1.15, t + L * .25); x.frequency.linearRampToValueAtTime(fr * .6, t + L); y.gain.value = w; sh.connect(x).connect(y).connect(m); }
  m.gain.setValueAtTime(0, t); m.gain.linearRampToValueAtTime(g * .75, t + L * .12); m.gain.setValueAtTime(g * .75, t + L * .5); m.gain.linearRampToValueAtTime(0, t + L); m.connect(out); lf.start(t); lf.stop(t + L);
}
