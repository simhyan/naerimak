// 길: 거리 s와 옆자리 u로 모든 자리를 정한다. 눈 산 → 굴 → 폭포 절벽 → 굴 → 밤 도시
import { Vector3 as V3 } from 'three';
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const L = 2720, FINISH = 2600, Z = { t1: 880, t1e: 964, t2: 1700, t2e: 1784, crack: 1236, cracke: 1304, fall: 1345 };
// 되풀이되지 않는 잡음
const hs = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
export const ns = (x, y = 0) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b); return mix(mix(hs(i, j), hs(i + 1, j), f), mix(hs(i, j + 1), hs(i + 1, j + 1), f), g) * 2 - 1; };
export const fbm = (x, y, o = 4) => { let v = 0, a = .5; for (let i = 0; i < o; i++) { v += a * ns(x + i * 17.3, y - i * 9.1); x *= 2.03; y *= 2.03; a *= .5; } return v; };
export const rnd = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const steps = (list, rad) => { const a = new Float32Array(L + 2), o = new Float32Array(L + 2); let j = 0; for (let i = 0; i <= L + 1; i++) { while (j < list.length - 1 && i >= list[j][0]) j++; a[i] = list[j][1]; } for (let p = 0; p < 2; p++) { for (let i = 0; i <= L + 1; i++) { let s = 0; for (let k = -rad; k <= rad; k++) s += a[clamp(i + k, 0, L + 1)]; o[i] = s / (2 * rad + 1); } a.set(o); } return a; };
// [어디까지, 1미터에 몇 도]
const turn = steps([[250, 0], [300, .42], [355, -.42], [540, 0], [590, -.45], [645, .45], [800, 0], [880, -.15], [964, -.8], [1030, 0], [1080, -.4], [1135, .48], [1182, -.42], [1236, .3], [1304, .05], [1400, .14], [1450, -.5], [1508, .6], [1566, -.55], [1625, .4], [1700, 0], [1784, -.75], [1850, 0], [1905, .7], [1955, -.75], [2030, .6], [2085, -.65], [2150, .7], [2215, -.6], [2300, .7], [2350, -.45], [2420, .25], [9999, 0]], 11);
const grade = steps([[22, -.03], [60, -.36], [160, -.27], [300, -.3], [420, -.26], [560, -.3], [680, -.26], [790, -.31], [880, -.17], [964, -.16], [1100, -.23], [1236, -.27], [1304, -.3], [1440, -.31], [1560, -.22], [1700, -.2], [1784, -.12], [1900, -.15], [2000, -.12], [2110, -.17], [2230, -.12], [2262, -.36], [2400, -.12], [2560, -.1], [9999, -.015]], 7);
// 점프대: 입술 자리, 길이, 높이, 반폭
export const RAMPS = [{ s: 178, len: 22, h: 4.6, w: 3.6, u: 0 }, { s: 425, len: 26, h: 6.6, w: 3.6, u: 0 }, { s: 690, len: 30, h: 8.8, w: 4.2, u: 0 }];
const LEDGES = [[1092, 11, 1.25], [1392, 12, 1.6], [1512, 11, 1.3]], HUMPS = [[1938, 9, 1.0], [2122, 10, 1.25], [2392, 10, 1.1]];
const hd = new Float32Array(L + 2), px = new Float32Array(L + 2), py = new Float32Array(L + 2), pz = new Float32Array(L + 2);
for (let i = 1; i <= L + 1; i++) { hd[i] = hd[i - 1] + turn[i] * Math.PI / 180; px[i] = px[i - 1] + Math.sin(hd[i]); pz[i] = pz[i - 1] - Math.cos(hd[i]); py[i] = py[i - 1] + grade[i]; }
const at = (a, s) => { s = clamp(s, 0, L); const i = s | 0; return mix(a[i], a[i + 1], s - i); };
export const head = s => at(hd, s), curv = s => at(turn, s) * Math.PI / 180, base = s => at(py, s), slope = s => at(grade, s);
const wl = steps([[860, 8.5], [964, 3.3], [1236, 2.5], [1304, 1.55], [1430, 2.5], [1700, 2.6], [1784, 3.1], [2520, 3], [9999, 4.6]], 6), wr = steps([[860, 8.5], [964, 3.3], [1236, 3], [1304, 1.55], [1430, 3.1], [1700, 3], [1784, 3.1], [2520, 3], [9999, 4.6]], 6);
export const left = s => -at(wl, s), right = s => at(wr, s);
export const zone = s => s < Z.t1 ? 0 : s < Z.t1e ? 3 : s < Z.t2 ? 1 : s < Z.t2e ? 4 : 2;
export const open = s => s > Z.t1e + 8 && s < Z.t2 - 12 && !(s > Z.crack - 6 && s < Z.cracke + 4); // 떨어질 수 있는 곳
export const rampAt = (s, u) => { for (const r of RAMPS) if (s > r.s - r.len && s <= r.s && Math.abs(u - r.u) < r.w) { const t = (s - r.s + r.len) / r.len; return r.h * t * t * (1.15 - .15 * t); } return 0; };
export function ground(s, u) {
  let y = base(s) + rampAt(s, u);
  if (s < Z.t1e) { const k = 1 - ss(Z.t1 - 30, Z.t1, s); y += k * (fbm(s * .06, u * .12, 2) * .25); }
  if (s > Z.t1e - 20 && s < Z.t2 + 20) { const k = ss(Z.t1e - 20, Z.t1e + 10, s) * (1 - ss(Z.t2 - 10, Z.t2 + 20, s)); y += k * (-.045 * u + fbm(s * .13, u * .3, 3) * .34 - .12); }
  for (const [c, l, h] of LEDGES) if (s > c - l && s <= c) { const t = (s - c + l) / l; y += h * t * t; }
  for (const [c, l, h] of HUMPS) { const t = (s - c) / l; if (Math.abs(t) < 1) y += h * (1 - t * t) * (1 - t * t); }
  if (s > 2236 && s < 2258) { const t = (s - 2236) / 2; y += (.5 - (t - Math.floor(t))) * .34; } // 낮은 계단
  return y;
}
export const pos = (s, u, h = 0, o = new V3()) => { const a = head(s); return o.set(at(px, s) + Math.cos(a) * u, base(s) + h, at(pz, s) + Math.sin(a) * u); };
export const dirF = (s, o = new V3()) => { const a = head(s); return o.set(Math.sin(a), 0, -Math.cos(a)); };
export const dirR = (s, o = new V3()) => { const a = head(s); return o.set(Math.cos(a), 0, Math.sin(a)); };
