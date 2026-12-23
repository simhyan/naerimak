// 총소리: 녹음 없이 식으로만 만든다. 결과는 [왼쪽, 오른쪽] 소리값
// 충격파(첫 1ms) + 가스 터지는 잡음(밝았다가 어두워진다) + 낮은 울림 + 슬라이드 쇳소리 + 가까운 메아리와 골짜기 꼬리
const { exp, sin, tanh, random, PI, max, min, abs } = Math, TAU = PI * 2, rnd = () => random() * 2 - 1, j = x => 1 + rnd() * x;
const lp = f => { let a = 0, b = 0; return (x, k) => { a += (x - a) * k; b += (a - b) * k; return b; }; }, kof = (f, sr) => 1 - exp(-TAU * min(f, sr * .45) / sr);
function modes(out, sr, t0, list, g, click = .5) { // 쇠가 부딪쳐 우는 소리
  const n0 = t0 * sr | 0; for (const [f, tau, a] of list) { const w = TAU * f * j(.03) / sr, n = min(out.length - n0, tau * 7 * sr | 0), ph = random() * TAU; for (let i = 0; i < n; i++) out[n0 + i] += sin(ph + w * i) * exp(-i / sr / tau) * a * g * min(1, i / 6); }
  let h = 0; for (let i = 0; i < .006 * sr && n0 + i < out.length; i++) { const x = rnd(); h += (x - h) * .35; out[n0 + i] += (x - h) * exp(-i / sr / .0012) * g * click; } }
export function shotWave(sr) {
  const N = sr * 1.15 | 0, dry = new Float32Array(N), L = new Float32Array(N), R = new Float32Array(N), T = .0019 * j(.12), f1 = 148 * j(.07), f2 = 335 * j(.07), g1 = lp(), g2 = lp(), g3 = lp(), g4 = lp(), g5 = lp(), hot = j(.1); let p1 = 0, p2 = 0;
  for (let i = 0; i < .32 * sr; i++) { const t = i / sr, w = rnd();
    const crack = t < .00042 ? 2.6 * (1 - t / .00021) : 0, blast = (1 - t / T) * exp(-1.1 * t / T) * 1.5;
    const gas = g1(w, kof(700 + 11500 * hot * exp(-t / .013), sr)) * (2.5 * exp(-t / .016) + .62 * exp(-t / .06)), grit = (w - g2(w, kof(3800, sr))) * .55 * exp(-t / .0055);
    const w2 = rnd(), mid = (g3(w2, kof(2600 * hot, sr)) - g4(w2, kof(260, sr))) * (5.2 * exp(-t / .030) + 1.1 * exp(-t / .085)) * min(1, t / .0006), low = g5(w2, kof(620, sr)) * 5 * exp(-t / .045) * min(1, t / .002);
    p1 += TAU * (54 + (f1 - 54) * exp(-t / .03)) / sr; p2 += TAU * (150 + (f2 - 150) * exp(-t / .02)) / sr;
    dry[i] = tanh((crack + blast + gas + grit + mid + low + sin(p1) * .62 * exp(-t / .034) * min(1, t / .002) + sin(p2) * .7 * exp(-t / .026)) * 1.35); }
  const mech = new Float32Array(N); modes(mech, sr, .024 * j(.1), [[1420, .008, .5], [2380, .006, .5], [3910, .005, .35]], .20, .5); modes(mech, sr, .062 * j(.08), [[1180, .011, .6], [2050, .009, .55], [3270, .007, .4], [5480, .005, .25]], .26, .7);
  const tap = (o, ms, g, f) => { const d = ms * j(.05) * sr / 1000 | 0, q = lp(), k = kof(f, sr); for (let i = d, e = min(N, d + .34 * sr | 0); i < e; i++) o[i] += q(dry[i - d], k) * g; };
  for (const [ms, g, f] of [[9, .30, 5200], [17, .25, 3900], [31, .20, 2900], [52, .16, 2100], [88, .12, 1500], [131, .085, 1100]]) { tap(L, ms, g, f); tap(R, ms * 1.17 + 2, g, f * .92); }
  for (const o of [L, R]) { const a = lp(), b = lp(); for (let i = 0; i < N; i++) { const t = i / sr; o[i] += dry[i] + mech[i] + a(rnd(), kof(700 + 1900 * exp(-t / .16), sr)) * 1.5 * (1 - exp(-t / .012)) * exp(-t / .21) + b(rnd(), kof(800, sr)) * .8 * max(0, 1 - abs(t - .3) / .16); } }
  return finish(L, R, sr, .92); }
function finish(L, R, sr, peak) { let m = 0; for (const o of [L, R]) { let x0 = 0, y = 0; for (let i = 0; i < o.length; i++) { y = .9965 * (y + o[i] - x0); x0 = o[i]; o[i] = tanh(y * 1.1); m = max(m, abs(o[i])); } const n = o.length, e = .06 * sr | 0; for (let i = 0; i < e; i++) o[n - 1 - i] *= i / e; } for (const o of [L, R]) for (let i = 0; i < o.length; i++) o[i] *= peak / m; return [L, R]; }
export function mechWave(sr, kind) { // out: 탄창 빼기, in: 탄창 꽂기, rack: 슬라이드 앞으로
  const N = sr * .42 | 0, o = new Float32Array(N), rub = (t0, d, g, f) => { const q = lp(), k = kof(f, sr); let h = 0; for (let i = 0; i < d * sr; i++) { const t = i / sr / d, x = q(rnd(), k); h += (x - h) * .06; o[(t0 * sr | 0) + i] += (x - h) * g * sin(PI * t) * (.7 + .3 * sin(i / sr * TAU * 95)); } }, thud = (t0, f, tau, g) => { const n = t0 * sr | 0; for (let i = 0; i < tau * 7 * sr && n + i < N; i++) o[n + i] += sin(TAU * f * i / sr * (1 + .5 * exp(-i / sr / .008))) * exp(-i / sr / tau) * g * min(1, i / 20); };
  if (kind === 'out') { modes(o, sr, .004, [[2650, .006, .5], [4120, .005, .35]], .5, .6); rub(.03, .12, .75, 3200); thud(.15, 210, .014, .25); }
  if (kind === 'in') { rub(.0, .07, .7, 2800); thud(.075, 165, .024, .9); modes(o, sr, .075, [[880, .012, .7], [1540, .010, .6], [2720, .007, .4]], .7, .9); modes(o, sr, .098, [[3300, .005, .4]], .35, .5); }
  if (kind === 'rack') { rub(.0, .05, .6, 4200); modes(o, sr, .012, [[1650, .008, .5], [2900, .007, .4]], .5, .6); thud(.07, 190, .02, .7); modes(o, sr, .07, [[1120, .015, .7], [1980, .013, .65], [3120, .010, .45], [5350, .007, .3]], .85, 1); }
  return finish(o, o.slice(), sr, .85); }
export function hitWave(sr) { // 몬스터에 박히는 소리: 짧고 둔탁하게
  const N = sr * .16 | 0, o = new Float32Array(N), q = lp(), f = 190 * j(.1); let p = 0; for (let i = 0; i < N; i++) { const t = i / sr; p += TAU * (70 + f * exp(-t / .012)) / sr; o[i] = tanh((q(rnd(), kof(500 + 5200 * exp(-t / .006), sr)) * (2.6 * exp(-t / .010) + .5 * exp(-t / .035)) + sin(p) * exp(-t / .026)) * 1.5); } return finish(o, o.slice(), sr, .85); }
