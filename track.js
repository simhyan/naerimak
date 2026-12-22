// 길: 거리 s와 옆자리 u로 모든 자리를 정한다. 맵마다 use(def)로 길을 새로 깐다
import { Vector3 as V3 } from 'three';
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// 되풀이되지 않는 잡음
const hs = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
export const ns = (x, y = 0) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b); return mix(mix(hs(i, j), hs(i + 1, j), f), mix(hs(i, j + 1), hs(i + 1, j + 1), f), g) * 2 - 1; };
export const fbm = (x, y, o = 4) => { let v = 0, a = .5; for (let i = 0; i < o; i++) { v += a * ns(x + i * 17.3, y - i * 9.1); x *= 2.03; y *= 2.03; a *= .5; } return v; };
export const rnd = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

// 지금 깔린 맵. Z와 RAMPS는 같은 그릇을 채워 쓰므로 미리 꺼내 둬도 된다
export let L = 2720, FINISH = 2600, MAP = null;
export const Z = {}, RAMPS = [], PARTS = [];
let turn, grade, wl, wr, LEDGES = [], HUMPS = [], hd, px, py, pz, bumpF = () => 0, openF = () => false;
const steps = (list, rad) => { const a = new Float32Array(L + 2), o = new Float32Array(L + 2); let j = 0; for (let i = 0; i <= L + 1; i++) { while (j < list.length - 1 && i >= list[j][0]) j++; a[i] = list[j][1]; } for (let p = 0; p < 2; p++) { for (let i = 0; i <= L + 1; i++) { let s = 0; for (let k = -rad; k <= rad; k++) s += a[clamp(i + k, 0, L + 1)]; o[i] = s / (2 * rad + 1); } a.set(o); } return a; };
// def: { L, finish, turn:[[어디까지, 1미터에 몇 도]], grade:[[어디까지, 기울기]], wl, wr:[[어디까지, 반폭]], smooth:[굽이, 기울기, 폭], ramps, ledges, humps, bump(s,u), open(s), Z, parts:[{to,...}],
//        bank(s): 턴의 둑이 받쳐 주는 정도 0~1, pace(s): 그 자리 빠르기 배율, lands: 내려앉는 땅의 기울기를 따진다 (셋 다 없어도 된다) }
export function use(def) {
  MAP = def; L = def.L; FINISH = def.finish; const sm = def.smooth || [11, 7, 6];
  for (const k in Z) delete Z[k]; Object.assign(Z, def.Z || {});
  RAMPS.length = 0; RAMPS.push(...(def.ramps || [])); LEDGES = def.ledges || []; HUMPS = def.humps || []; PARTS.length = 0; PARTS.push(...def.parts);
  bumpF = def.bump || (() => 0); openF = def.open || (() => false);
  turn = steps(def.turn, sm[0]); grade = steps(def.grade, sm[1]); wl = steps(def.wl, sm[2]); wr = steps(def.wr || def.wl, sm[2]);
  hd = new Float32Array(L + 2); px = new Float32Array(L + 2); py = new Float32Array(L + 2); pz = new Float32Array(L + 2);
  for (let i = 1; i <= L + 1; i++) { hd[i] = hd[i - 1] + turn[i] * Math.PI / 180; px[i] = px[i - 1] + Math.sin(hd[i]); pz[i] = pz[i - 1] - Math.cos(hd[i]); py[i] = py[i - 1] + grade[i]; }
}
const at = (a, s) => { s = clamp(s, 0, L); const i = s | 0; return mix(a[i], a[i + 1], s - i); };
export const head = s => at(hd, s), curv = s => at(turn, s) * Math.PI / 180, base = s => at(py, s), slope = s => at(grade, s);
export const left = s => -at(wl, s), right = s => at(wr, s);
// 몇째 구간인가. 구간 사이 굴 안에서는 앞뒤 구간 사이 값
export const part = s => { for (let i = 0; i < PARTS.length - 1; i++) if (s < PARTS[i].to) return i; return PARTS.length - 1; };
export const P = s => PARTS[part(s)];
export const open = s => openF(s); // 오른쪽으로 떨어질 수 있는 곳
export const rampAt = (s, u) => { for (const r of RAMPS) if (s > r.s - r.len && s <= r.s && Math.abs(u - r.u) < r.w) { const t = (s - r.s + r.len) / r.len; return r.h * t * t * (1.15 - .15 * t); } return 0; };
export function ground(s, u) {
  let y = base(s) + rampAt(s, u) + bumpF(s, u);
  for (const [c, l, h] of LEDGES) if (s > c - l && s <= c) { const t = (s - c + l) / l; y += h * t * t; }
  for (const [c, l, h] of HUMPS) { const t = (s - c) / l; if (Math.abs(t) < 1) y += h * (1 - t * t) * (1 - t * t); }
  return y;
}
export const pos = (s, u, h = 0, o = new V3()) => { const a = head(s); return o.set(at(px, s) + Math.cos(a) * u, base(s) + h, at(pz, s) + Math.sin(a) * u); };
export const dirF = (s, o = new V3()) => { const a = head(s); return o.set(Math.sin(a), 0, -Math.cos(a)); };
export const dirR = (s, o = new V3()) => { const a = head(s); return o.set(Math.cos(a), 0, Math.sin(a)); };
