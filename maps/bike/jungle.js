// 밀림: 이른 아침 열대 밀림. 젖은 황토길, 나무뿌리, 판자 다리 둘, 절벽 폭포, 빈터 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v, fogU, gorge } from '../../kit.js';
import { sunAt, AIR, airOf } from '../../look.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const FIN = 2300, LL = FIN + 120;
// 다리 [가운데, 반길이], 절벽, 폭포
const BR = [[602, 27], [1370, 25]], ZZ = { c0: 950, c1: 1240, fall: 1092 };
const bridgeAt = s => BR.some(([c, h]) => Math.abs(s - c) < h + 4);
const HUMPS = [[455, 6, .7], [477, 6, .8], [499, 6, .75], [521, 6, .8], [1548, 7, .8], [1572, 7, .85], [1965, 7, .8], [1989, 7, .9], [2013, 7, .8]];
const LEDGES = [[745, 10, .9], [1478, 11, .92], [1690, 10, .9], [1880, 11, .92], [2090, 10, .9]];
// 나무뿌리: 길을 비스듬히 가로지르는 낮은 둔덕
const ROOTS = [], RB = [];
{
  const R = K.rnd(913), near = s => HUMPS.some(h => Math.abs(s - h[0]) < h[1] + 6) || LEDGES.some(l => s > l[0] - l[1] - 6 && s < l[0] + 8) || bridgeAt(s - 6) || bridgeAt(s + 6);
  for (let s = 92; s < 2180; s += 7 + R() * 13) { if (near(s) || (s > 930 && s < 1260)) continue; const r = { s, k: (R() - .5) * .6, h: .05 + R() * .035 }; ROOTS.push(r); for (let q = Math.floor((s - 5) / 2); q <= Math.floor((s + 5) / 2); q++) (RB[q] ||= []).push(r); }
}
const og = s => ss(ZZ.c0 - 15, ZZ.c0 + 5, s) * (1 - ss(ZZ.c1 - 5, ZZ.c1 + 15, s)), off = (s, d) => gorge([[ZZ.c0 - 5, ZZ.c1 + 5]], s, d, 10); // 오른쪽 낭떠러지. off는 길에서 d미터 떨어진 곳
const rav = (s, u) => { let d = 0; for (const [c, h] of BR) { const t = Math.abs(s - c) / (h + 4); if (t < 1) d = Math.max(d, 30 * ss(1, .5, t) * (1.05 + .12 * ns(u * .06, c))); } return d; }; // 다리 밑 골짜기

export const def = {
  id: 'jungle', L: LL, finish: FIN, sun: sunAt(53, 36), Z: ZZ,
  turn: [[80, 0], [130, .59], [180, -.68], [240, .94], [300, -.95], [350, .85], [400, -.51], [440, 0], [530, .34], [548, 0], [660, 0], [700, -.85], [760, .95], [820, -.77], [880, .34], [940, -.26], [1000, .42], [1060, -.34], [1120, .17], [1180, -.42], [1240, .51], [1290, -.85], [1318, 0], [1425, 0], [1460, .95], [1520, -.95], [1580, .85], [1640, -.94], [1700, .68], [1770, -.51], [1840, .94], [1900, -.95], [1960, .77], [2030, -.68], [2100, .51], [2160, -.34], [2220, .17], [9999, 0]],
  grade: [[22, -.03], [78, -.2], [200, -.28], [330, -.24], [440, -.27], [540, -.22], [655, -.08], [800, -.27], [940, -.25], [1240, -.19], [1318, -.3], [1422, -.08], [1600, -.27], [1800, -.26], [2000, -.28], [2200, -.24], [2310, -.12], [9999, -.015]],
  wl: [[78, 7.7], [200, 3.4], [440, 3.0], [530, 3.4], [548, 3.2], [658, 2.6], [940, 3.1], [1240, 2.8], [1318, 3.0], [1422, 2.6], [1900, 3.1], [2200, 3.0], [9999, 4.6]],
  wr: [[78, 7.7], [200, 3.6], [440, 3.1], [530, 3.4], [548, 3.2], [658, 2.6], [940, 3.2], [1240, 2.9], [1318, 3.0], [1422, 2.6], [1900, 3.2], [2200, 3.0], [9999, 4.6]],
  ramps: [], ledges: LEDGES, humps: HUMPS,
  bump(s, u) {
    if (s < 80 || bridgeAt(s)) return 0;
    let y = ns(s * .35, u * .5) * .05; const b = RB[Math.floor(s / 2)];
    if (b) for (const r of b) { const t = (s - r.s - r.k * u) / 1.4; if (t > -1 && t < 1) { const q = 1 - t * t; y += r.h * q * q; } }
    return y;
  },
  open: s => (s > ZZ.c0 + 4 && s < ZZ.c1 - 4) || BR.some(([c, h]) => Math.abs(s - c) < h - 2),
  parts: [],
  water: s => Math.exp(-(((s - ZZ.fall) / 32) ** 2)),
  warm: [40, 300, 600, 900, 1092, 1370, 1700, 2000, 2290],
};
{ // 구간: 밀림 / 다리(나무판 소리) / 절벽 골짜기
  const J = { top: C(.2, .31, .36), mid: C(.4, .48, .45), hor: C(.62, .65, .55), fog: C(.44, .5, .42), fd: .0034, fh: .012, glow: .9, hs: C(.62, .72, .62), hg: C(.28, .24, .14), hi: 1.35, sun: C(1, .84, .58), si: 3.6, cloud: .35, star: 0, ex: 1, env: .6, amb: .85 };
  const G = { top: C(.22, .42, .55), mid: C(.48, .64, .68), hor: C(.72, .8, .76), fog: C(.56, .66, .64), fd: .0011, fh: .004, glow: .8, hs: C(.64, .75, .74), hg: C(.3, .27, .17), hi: 1.3, sun: C(1, .86, .62), si: 3.5, cloud: .45, star: 0, ex: .92, env: .65, amb: .75 };
  const dirt = { dust: [.42, .3, .19], da: .36, rate: 22, bob: 1, snd: 1, amb: .08 }, wood = { dust: [.45, .4, .32], da: .14, rate: 8, bob: 1.12, snd: 3, amb: .1 };
  const [b1, b2] = BR.map(([c, h]) => [c - h - 4, c + h + 4]);
  def.parts.push(
    { to: b1[0], blend: [b1[0] - 2, b1[0]], ...dirt, look: J }, { to: b1[1], blend: [b1[1] - 2, b1[1]], ...wood, look: J },
    { to: ZZ.c0 - 10, blend: [ZZ.c0 - 70, ZZ.c0 - 10], ...dirt, look: J }, { to: ZZ.c1 + 10, blend: [ZZ.c1 - 20, ZZ.c1 + 40], ...dirt, amb: .14, look: G },
    { to: b2[0], blend: [b2[0] - 2, b2[0]], ...dirt, look: J }, { to: b2[1], blend: [b2[1] - 2, b2[1]], ...wood, look: J }, { ...dirt, look: J });
}

// 길 밖 땅 높이: 왼쪽 둑, 오른쪽 둑 또는 낭떠러지, 다리 밑 골짜기
const fin = s => ss(FIN - 110, FIN - 40, s);
const edge = (s, d, k) => (ns(s * .55, k * 7) * .16 + ns(s * 1.7, k * 3 + d) * .07) * (1 - ss(1, 3, d));
function TY(s, u) {
  const l = left(s), r = right(s); let y;
  if (u < l) { const d = l - u, f = 1 - fin(s) * .75; y = ground(s, l) - .2 - 1.5 * Math.max(0, d - 62) + .55 * ss(0, 1, d) + edge(s, d, 1) + (d * .25 + fbm(s * .025, d * .04 + 3, 4) * 7 * ss(3, 30, d) + ns(s * .5, d * .7) * .3 * ss(.4, 3, d)) * f; }
  else if (u > r) { const d = u - r, f = 1 - fin(s) * .75, o = off(s, d), cl = ground(s, r) - .2 - 1.5 * Math.max(0, d - 62) + .55 * ss(0, 1, d) + edge(s, d, 2) + (d * .12 + fbm(s * .025 + 7, d * .04, 4) * 5 * ss(3, 30, d) + ns(s * .5 + 3, d * .7) * .3 * ss(.4, 3, d)) * f; y = o > 0 ? mix(cl, ground(s, r) - .15 - (65 * ss(.5, 9, d) + d * .5 + 30 * ss(20, 60, d)) - fbm(s * .04, d * .05, 3) * 6 * ss(4, 30, d), o) : cl; }
  else y = ground(s, u) - .3;
  return y - rav(s, u);
}

// 야자 잎과 바나나 잎 그림: 잎줄기와 잔잎을 하나씩 그린다
const leafTex = (w, h, an, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), K.rnd(77)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = an; return t; };
const frondTex = an => leafTex(1024, 512, an, (x, R) => {
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 84; i++) for (const sd of [-1, 1]) { const t = i / 83, x0 = 26 + t * 930, L = 235 * Math.pow(Math.sin(Math.PI * Math.min(1, .16 + t * .82)), .7) * (.86 + R() * .2), a = (1.12 - t * .62) + (R() - .5) * .14, x1 = x0 + Math.cos(a) * L, y1 = 256 + sd * Math.sin(a) * L, w = 8.5 - t * 3, cx = x0 + Math.cos(a + .22) * L * .55, cy = 256 + sd * Math.sin(a + .22) * L * .55;
    if (pass !== i % 2) continue; const g = x.createLinearGradient(x0, 256, x1, y1), l = 23 + R() * 11 + pass * 4; g.addColorStop(0, `hsl(${84 + R() * 14},42%,${l * .72}%)`); g.addColorStop(.75, `hsl(${78 + R() * 14},44%,${l}%)`); g.addColorStop(1, R() < .3 ? `hsl(48,42%,${l + 8}%)` : `hsl(${74 + R() * 10},44%,${l + 5}%)`); x.fillStyle = g; x.beginPath(); x.moveTo(x0 - w, 256); x.quadraticCurveTo(cx - w, cy, x1, y1); x.quadraticCurveTo(cx + w * 1.1, cy, x0 + w, 256); x.fill(); x.strokeStyle = `hsla(70,40%,${l + 18}%,.5)`; x.lineWidth = 1.2; x.beginPath(); x.moveTo(x0, 256); x.quadraticCurveTo(cx, cy, x1, y1); x.stroke(); }
  const g = x.createLinearGradient(0, 248, 0, 264); g.addColorStop(0, '#8f8a4a'); g.addColorStop(1, '#55602a'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 247); x.lineTo(1000, 254); x.lineTo(1000, 258); x.lineTo(0, 265); x.fill(); });
const bananaTex = an => leafTex(1024, 512, an, (x, R) => {
  const wd = t => 225 * Math.pow(Math.sin(Math.PI * Math.min(1, .05 + t * .93)), .55); x.beginPath(); x.moveTo(60, 256); for (let i = 0; i <= 60; i++) x.lineTo(60 + i * 15.6, 256 - wd(i / 60)); for (let i = 60; i >= 0; i--) x.lineTo(60 + i * 15.6, 256 + wd(i / 60)); x.save(); x.clip(); const g = x.createLinearGradient(0, 30, 0, 482); g.addColorStop(0, '#4d6a2a'); g.addColorStop(.46, '#6f8d3c'); g.addColorStop(.5, '#7d9a48'); g.addColorStop(.54, '#5f7f33'); g.addColorStop(1, '#40602a'); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 150; i++) for (const sd of [-1, 1]) { const a = 60 + i * 6.4; x.strokeStyle = R() < .5 ? 'rgba(30,46,16,.22)' : 'rgba(170,190,110,.2)'; x.lineWidth = 1 + R() * 2; x.beginPath(); x.moveTo(a, 256); x.quadraticCurveTo(a + 34, 256 + sd * 120, a + 58, 256 + sd * 235); x.stroke(); }
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${120 + R() * 50},${100 + R() * 30},50,${.1 + R() * .2})`; const a = 80 + R() * 900, sd = R() < .5 ? -1 : 1; x.beginPath(); x.ellipse(a, 256 + sd * wd((a - 60) / 936) * (.8 + R() * .2), 8 + R() * 26, 5 + R() * 12, 0, 0, 7); x.fill(); } x.restore();
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { const a = 120 + R() * 820, sd = R() < .5 ? -1 : 1, d = 40 + R() * 150, w = 3 + R() * 9; x.beginPath(); x.moveTo(a, 256 + sd * d); x.lineTo(a + 48 - w, 256 + sd * 256); x.lineTo(a + 52 + w, 256 + sd * 256); x.fill(); } x.globalCompositeOperation = 'source-over'; x.fillStyle = '#a3b26a'; x.beginPath(); x.moveTo(0, 247); x.lineTo(990, 254); x.lineTo(990, 258); x.lineTo(0, 265); x.fill(); });

export async function build(k, scene, tick) {
  await k.need('soil_c soil_n bark_c bark_n lime_c lime_n plank_c plank_n wood_c wood_n leaf0 leaf2 ivy fall');
  const { T, an, add, tri, flat, card, ribbon, Pile, bushes, boulders, trees, foliage, fronds, ivy, verge, people, bill, time, onto } = k;
  const hash = k.hash, R = K.rnd(4711), rr = (a, b) => a + (b - a) * R(), pick = a => a[R() * a.length | 0];
  const NG = Math.ceil(LL / 300), G = [], vis = [];
  for (let i = 0; i < NG; i++) { const g = new THREE.Group(); scene.add(g); G.push(g); vis.push([g, i * 300 - 340, (i + 1) * 300 + 40]); }
  const Gf = new THREE.Group(); scene.add(Gf); vis.push([Gf, ZZ.c0 - 90, ZZ.c1 + 110]);
  const gi = s => G[clamp(Math.floor(s / 300), 0, NG - 1)];
  const span = (a, b, f) => { for (let i = 0; i < NG; i++) { const x = Math.max(a, i * 300), y = Math.min(b, (i + 1) * 300); if (y > x + .5) f(G[i], x, y); } };
  const byG = list => { const o = G.map(() => []); for (const e of list) o[clamp(Math.floor(e.s / 300), 0, NG - 1)].push(e); return o; };

  // 재질
  const soil = tri({ c: T.soil_c, n: T.soil_n, k: .37, bump: 1.5, hue: .8 });
  const mud = flat({ c: T.sand_c, n: T.sand_n, rep: new THREE.Vector2(1 / 3, 1 / 3), bump: 1.15, wet: 1, env: .3 });
  const bark = tri({ c: T.bark_c, n: T.bark_n, k: .62, bump: 1.5, hue: .9, cap: [.06, .08, .022, .78, .3] }), logM = flat({ c: T.bark_c, n: T.bark_n, rep: new THREE.Vector2(1 / 1.3, 1 / 1.3), bump: 1.7 });
  const mossy = (b, w) => (i, a, ny) => { const m = ss(.35, .95, ny + ns(i * .9 + w, a * 1.3) * .6 + ns(i * 2.7, a * 2.6 + w) * .35), q = .82 + .36 * hash(i, a, w); return [0, 1, 2].map(j => mix(b[j], [.44, .62, .24][j], m) * q * (ny < -.3 ? .6 : 1)); };
  const stoneW = tri({ c: T.lime_c, n: T.lime_n, k: .085, bump: 1.5, hue: .9, side: THREE.DoubleSide, cap: [.075, .092, .03, .66] }), stoneM = tri({ c: T.rock_c, n: T.rock_n, k: .36, bump: 1.3, hue: .8, cap: [.075, .1, .028, .5] });
  const plank = flat({ c: T.plank_c, n: T.plank_n, rep: new THREE.Vector2(1 / 2.4, 1 / 2.4), bump: 1.4 });
  tick();

  // 땅: 왼쪽 둑 - 길 밑 - 오른쪽 둑
  const DL = [98, 70, 46, 30, 20, 13, 8.5, 5.6, 3.7, 2.3, 1.3, .6, .05], cols = [];
  for (const d of DL) cols.push(s => left(s) - d); for (const q of [.25, .5, .75]) cols.push(s => mix(left(s), right(s), q)); for (let i = DL.length - 1; i >= 0; i--) { const d = DL[i]; cols.push(s => right(s) + d); }
  const TL = onto(DL, (s, i) => TY(s, left(s) - DL[i])), TR = onto(DL, (s, i) => TY(s, right(s) + DL[i])), GY = (s, u) => u < left(s) - .05 ? TL(s, left(s) - u) : u > right(s) + .05 ? TR(s, u - right(s)) : TY(s, u); // 그려진 땅의 높이
  const soilCol = (s, u) => { const l = left(s), r = right(s), d = u < l ? l - u : u > r ? u - r : 0, n = fbm(s * .05, u * .08, 3), m = 1 - ss(.4, 3.5, d), w = (.72 + n * .35) * (1 - .25 * og(s) * (u > r ? 1 : 0)); const g = ss(-.12, .3, fbm(s * .11 + 3, u * .17, 3)); return [mix(mix(1.85, .95, g), 2.1, m) * w, mix(mix(1.3, 1.3, g), 1.55, m) * w, mix(mix(1.6, 1, g), 1.5, m) * w]; };
  const land = i0 => (s, j) => { const u = cols[j + i0](s), y = TY(s, u), c = soilCol(s, u), dk = 1 - .45 * ss(4, 25, rav(s, u)); return [u, y, c[0] * dk, c[1] * dk, c[2] * dk]; }, cr = DL.length + 5, z0 = ZZ.c0 - 130, z1 = ZZ.c1 + 170;
  // 낭떠러지 둘레의 오른쪽 땅은 가파른 데마다 바위가 드러난다
  const crag = tri({ c: T.lime_c, n: T.lime_n, k: .085, bump: 1.5, hue: .9, tint: [.5, .66, .52], top: { c: T.soil_c, n: T.soil_n, k: .37 } });
  for (const [a, b, n] of [[0, z0, cols.length], [z0, z1, cr + 1], [z1, LL, cols.length]]) span(a, b, (g, x, y) => ribbon(g, soil, x, y, 1, n, land(0)));
  span(z0, z1, (g, x, y) => ribbon(g, crag, x, y, 1, cols.length - cr, land(cr)));
  tick();
  // 젖은 황토길 (다리 위는 빼고)
  const roadCol = (s, u) => { const n = fbm(s * .09, u * .35, 3), e = ss(.4, 1.6, Math.min(u - left(s), right(s) - u)), w = (.8 + n * .3) * mix(.82, 1, e); return [.62 * w * mix(.66, 1, e), .66 * w * mix(.8, 1, e), .7 * w * mix(.8, 1, e)]; };
  let a0 = 0; for (const [c, h] of BR) { const e = c - h - 3; span(a0, e, (g, a, b) => ribbon(g, mud, a, b, 1, 9, (s, j) => { const u = mix(left(s) - 1, right(s) + 1, j / 8); return [u, ground(s, u), ...roadCol(s, u)]; })); a0 = c + h + 3; }
  span(a0, LL, (g, a, b) => ribbon(g, mud, a, b, 1, 9, (s, j) => { const u = mix(left(s) - 1, right(s) + 1, j / 8); return [u, ground(s, u), ...roadCol(s, u)]; }));
  tick();

  // 왼쪽 바위 절벽 (절벽 구간)
  const wallOff = (s, h) => .3 + ss(.3, 4, h) * (1.2 + fbm(s * .035, h * .03, 4) * 4 + Math.abs(ns(h * .25, s * .02)) * 1.5) + h * .12;
  const wallH = s => 58 * ss(ZZ.c0 - 25, ZZ.c0 + 10, s) * (1 - ss(ZZ.c1 - 10, ZZ.c1 + 25, s)) * (1 + .15 * fbm(s * .02, 5, 2));
  const rockCol = (s, h) => { const m = ss(.1, .45, fbm(s * .06 + 20, h * .1, 3)) * (h < 30 ? .9 : .5), st = ns(h * .3 + fbm(s * .02, h * .05, 2) * 2.5, 1) * .5 + .5, wt = 1 - .35 * Math.exp(-(((s - ZZ.fall) / 22) ** 2)); return [0, 1, 2].map(i => mix(mix([.5, .47, .41][i], [.72, .67, .58][i], st), [.24, .3, .15][i], m) * wt); };
  span(ZZ.c0 - 30, ZZ.c1 + 30, (g, a, b) => ribbon(g, stoneW, a, b, 1.5, 17, (s, j) => { const H = wallH(s), h = H * Math.pow((16 - j) / 16, 1.5), l = left(s); return [l - wallOff(s, h), ground(s, l) - .25 + h, ...rockCol(s, h)]; }));
  tick();

  // 나무: 줄기·판뿌리·가지·덩굴은 관으로, 잎은 카드로
  const piles = [], pile = s => piles[clamp(Math.floor(s / 100), 0, 99)] ||= { s, bark: new Pile(), log: new Pile() }, leaves = [], knots = {}, bu = [], stones = [], back = [], vine = [], palms = [], broad = [], UPV = v(0, 1, 0);
  const GREEN = [[1.05, 1.15, .95], [1.3, 1.2, .8], [.8, .98, .85]], shade = (c, q) => c.map(x => x * q);
  // 잎 뭉치: C는 나무 머리 가운데, Rr은 그 반지름. 안쪽 잎은 어둡고 겉의 잎은 밝다
  const leaf = (s, p, kk, horiz, C, Rr, c) => { const n = p.clone().sub(C), d = clamp(n.length() / Rr, 0, 1.2); n.multiplyScalar(1 / (n.length() + .01)).add(v(rr(-.3, .3), .55, rr(-.3, .3))).normalize(); leaves.push({ s, p, n, rx: horiz ? -1.57 + rr(-.6, .6) : rr(-1.2, 1.2), ry: rr(0, 6.28), rz: rr(0, 6.28), k: kk, c: shade(c, mix(.38, 1.15, d) * rr(.85, 1.12)) }); };
  const tree = (s, u, near) => {
    const P = pile(s).bark, o = pos(s, u).setY(GY(s, u) - .35), H = near ? rr(17, 30) : rr(20, 38), r = near ? rr(.26, .6) : rr(.35, .8), side = u < 0 ? 1 : -1, tone = k.shade(pick([[1.9, 1.85, 1.7], [1.5, 1.35, 1.15], [2.2, 2.05, 1.8]]), rr(.75, 1.1));
    const lean = K.dirR(s).multiplyScalar(near ? side * rr(1, 4.5) : rr(-2, 2)).add(v(rr(-1.5, 1.5), 0, rr(-1.5, 1.5))), hs = near ? [0, .3, .7, 1.3, 2.2, 3.6, H * .32, H * .55, H * .78, H] : [0, 1.2, 3, H * .4, H * .7, H], at = h => { const t = h / H; return o.clone().addScaledVector(UPV, h).addScaledVector(lean, Math.pow(t, 1.6)).add(v(ns(s + h * .22, 1) * .5 * t, 0, ns(s - h * .22, 2) * .5 * t)); };
    // 밑동: 판처럼 뻗은 뿌리가 줄기로 이어진다
    const lob = 3 + (R() * 3 | 0), ph = rr(0, 6.28), fl = near ? rr(1.1, 2.6) : rr(.5, 1.2);
    P.limb(hs.map(at), near ? 20 : 8, (i, a) => { const h = hs[i], b = Math.exp(-h / (.7 + r * 1.2)); return r * (1 - .62 * h / H) * (1 + b * (.2 + fl * Math.pow(.5 + .5 * Math.cos(lob * a + ph + h * .15), 2.2)) + .06 * Math.sin(3 * a + h * .6)); }, i => { const m = 1 - ss(0, .3, hs[i] / H); return [tone[0] * mix(1, .62, m), tone[1] * mix(1, .8, m), tone[2] * mix(1, .52, m)]; });
    const top = at(H), tips = [], lc = shade(pick(GREEN), rr(.85, 1.1));
    for (let i = 0, n = near ? 5 : 4; i < n; i++) { const a = i * 2.4 + rr(-.4, .4), L = rr(2.2, 5), f = at(H * rr(.68, .97)), t = f.clone().add(v(Math.cos(a) * L, rr(1.4, 3.4), Math.sin(a) * L)), m = f.clone().lerp(t, .5).add(v(0, -.35, 0)); P.limb([f, m, t], near ? 6 : 4, j => r * [.3, .2, .06][j], tone); tips.push(t, m); }
    if (near) for (const p of tips) (knots[s / 10 | 0] ||= []).push(p); tips.push(top.clone().add(v(0, 1.2, 0))); const C = at(H * .9), Rr = 5.6;
    for (const t of tips) for (let i = 0; i < (near ? 5 : 3); i++) leaf(s, t.clone().add(v(rr(-2.2, 2.2), rr(-1, 1.5), rr(-2.2, 2.2))), rr(2.4, 4.2), R() < .5, C, Rr, lc);
    if (near) for (let i = 0, n = R() * 3 | 0; i < n; i++) { const c = at(H * rr(.3, .6)).add(v(rr(-1.3, 1.3), 0, rr(-1.3, 1.3))); for (let j = 0; j < 4; j++) leaf(s, c.clone().add(v(rr(-1, 1), rr(-.7, .7), rr(-1, 1))), rr(1.3, 2.4), 0, c, 1.4, lc); }
    if (near) for (let i = 0, n = R() < .6 ? 2 : 1; i < n; i++) {
      const w = K.dirR(s).multiplyScalar(side), f = at(H * rr(.4, .66)), L = rr(4.5, 9), t = f.clone().addScaledVector(w, L).add(K.dirF(s).multiplyScalar(rr(-3, 3))).add(v(0, rr(.5, 2.6), 0)), m = f.clone().lerp(t, .5).add(v(0, rr(.3, 1.1), 0)); if (t.y < ground(s, 0) + 7.5) continue;
      (knots[s / 10 | 0] ||= []).push(m, t); P.limb([f, m, t], 6, j => r * [.34, .22, .06][j], tone); const C2 = t.clone().lerp(f, .3).add(v(0, -2.4, 0));
      for (let j = 0; j < 9; j++) { const q = rr(.3, 1.1), c = q < .5 ? f.clone().lerp(m, q * 2) : m.clone().lerp(t, q * 2 - 1); leaf(s, c.add(v(rr(-1.6, 1.6), rr(-.5, .8), rr(-1.6, 1.6))), rr(1.6, 2.9), R() < .7, C2, 3.4, lc); }
    }
    if (near && R() < .55) { const t = pick(tips), g0 = ground(s, 0), e = t.clone(); e.y = Math.max(g0 + rr(6, 11), t.y - rr(7, 16)); const m = t.clone().lerp(e, .5).add(v(rr(-.6, .6), 0, rr(-.6, .6))); P.limb([t, m, e], 4, () => .035, [.9, 1, .6]); }
    if (near && R() < .3) { const w = K.dirR(s).multiplyScalar(side), h = rr(3, 7); vine.push({ s, p: o.clone().addScaledVector(w, r * 1.5), n: w, k: r * 4.4, h, up: 1, at, rc: h => r * (1 - .62 * h / H) * (1 + Math.exp(-h / (.7 + r * 1.2)) * (.2 + fl * .3)), c: [1.15, 1.15, .95] }); }
    if (near) for (let i = 0; i < 3; i++) { const S = s + rr(-1.8, 1.8), U = u + rr(-1.8, 1.8); if (U > left(S) - .5 && U < right(S) + .5) continue; bu.push({ s: S, p: pos(S, U).setY(GY(S, U)), ry: rr(0, 6), k: rr(.8, 1.7), q: pick([5, 5, 2, 0]), c: shade(pick(GREEN), rr(.75, 1.05)) }); }
  };
  const noTree = (s, u) => { if (BR.some(([c, h]) => Math.abs(s - c) < h + 9)) return true; if (u > 0 && off(s, u - right(s)) > .12) return true; if (u < 0 && wallH(s) > 4) return true; return false; };
  for (let s = 4; s < LL; s += rr(2.2, 4.2)) for (const e of [-1, 1]) {
    const nearR = R() < .62, mind = s < 85 ? 3 : s > FIN - 110 ? 9 : 1.1, d = Math.max(mind, nearR ? rr(1.1, 4.5) : rr(4.5, 34)), u = e < 0 ? left(s) - d : right(s) + d;
    if (noTree(s, u) || R() < (nearR ? .25 : .45)) continue; tree(s, u, d < 5);
  }
  // 절벽 꼭대기와 골짜기 건너편에도 몇 그루
  for (let s = ZZ.c0 - 10; s < ZZ.c1 + 10; s += rr(1.5, 3.5)) { const H = wallH(s); if (H < 8 || Math.abs(s - ZZ.fall) < 18) continue; const o = pos(s, left(s) - wallOff(s, H) - rr(.3, 3)).setY(ground(s, left(s)) - .25 + H + rr(-.5, 1.2)); 
    if (R() < .35) { const P = pile(s).bark, hh = rr(10, H * .8); let a = o.clone(); for (let i = 1; i <= 4; i++) { const h2 = H - hh * i / 4, b = pos(s + rr(-.3, .3), left(s) - wallOff(s, h2) + .15).setY(ground(s, left(s)) - .25 + h2); P.tube(a, b, .06, .05, [.9, 1.05, .6], 4); a = b; } } }
  tick();
  // 머리 위 잎 지붕: 골짜기·다리 위와 결승 빈터는 열어 둔다
  for (let s = 20; s < LL; s += 1.7) {
    const op = Math.max(og(s) > .05 || wallH(s) > 3 ? 1 : 0, BR.some(([c, h]) => Math.abs(s - c) < h + 2) ? .8 : 0, fin(s) * .7, s < 70 ? .6 : 0);
    for (let i = 0; i < 3; i++) { if (R() < op) continue; const u = rr(left(s) - 5, right(s) + 5), h = rr(14, 23); { const p = pos(s, u).setY(ground(s, 0) + h); leaf(s, p, rr(3, 5.2), 1, p.clone().add(v(0, -2, 0)), 2.2, pick(GREEN)); if (ss(FIN - 150, FIN - 100, s) > (s * 7.13 + i * .37) % 1) { leaves.pop(); continue; }
      let b, d = 64; for (let c = (s / 10 | 0) - 1, e = c + 3; c < e; c++) for (const q of knots[c] || []) { const w = q.distanceToSquared(p); if (w < d) { d = w; b = q; } } if (!b) { leaves.pop(); continue; } // 닿을 가지가 없으면 달지 않는다
      const m = b.clone().lerp(p, .5).add(v(ns(p.x, p.z) * .5, .3 + ns(p.z, p.y) * .4, ns(p.y, p.x) * .5)), w = .06 + Math.sqrt(d) * .008; pile(s).bark.limb([b, m, p], 4, j => w * [1, .7, .35][j], [1.35, 1.2, 1]); (knots[s / 10 | 0] ||= []).push(p); } }
  }
  // 뒤쪽 숲: 둑 위로 빽빽하게 이어지는 나무들
  for (let s = 0; s < LL; s += 1.5) for (const e of [-1, 1]) { const d = rr(7, 62), S = s + rr(0, 1.5), u = e < 0 ? left(S) - d : right(S) + d; if (noTree(S, u) || fin(S) > .3 && d < 16) continue; back.push({ s: S, p: pos(S, u).setY(GY(S, u) - .4), h: rr(8, 21), row: R() < .6 ? 0 : 1, c: shade(pick([[1.15, 1.35, .9], [.95, 1.25, .85], [1.4, 1.4, .8]]), rr(.75, 1.15)) }); }
  // 다리 밑 골짜기: 비탈을 덮은 나무들. 우듬지는 늘 길보다 낮다
  for (const [c, h] of BR) for (let i = 0; i < 260; i++) { const s = c + rr(-h - 12, h + 12), e = R() < .5 ? -1 : 1, a = rr(2.5, 60), u = e < 0 ? left(s) - a : right(s) + a, y = GY(s, u), H = rr(6, 15), top = ground(s, 0) - 1.2 + ss(8, 30, a) * 3; if (y + H > top) continue; back.push({ s, p: pos(s, u).setY(y - .5), h: H, row: 0, c: shade(pick([[1.05, 1.25, .85], [.85, 1.1, .75], [1.2, 1.25, .75]]), rr(.7, 1.1)) }); }
  // 야자와 바나나처럼 잎이 큰 것
  for (let s = 8; s < LL; s += rr(2.4, 7)) { const e = R() < .5 ? -1 : 1, d = rr(1.3, 8), u = e < 0 ? left(s) - d : right(s) + d; if (noTree(s, u) || fin(s) > .3) continue; const o = pos(s, u).setY(GY(s, u) - .1), c = shade([1, 1, 1], rr(.8, 1.2));
    if (R() < .45) { const h = rr(2.5, 9), ln = v(rr(-.8, .8), 0, rr(-.8, .8)), at = t => o.clone().add(v(ln.x * t * t, h * t, ln.z * t * t)); pile(s).bark.limb([0, .06, .3, .65, 1].map(at), 9, i => [.24, .15, .12, .105, .12][i], [1.5, 1.35, 1.1]); palms.push({ s, p: at(1), k: rr(2.2, 3.4), n: 13, w: .2, e0: 1.15, e1: 1.9, ry: rr(0, 6), c }); }
    else if (R() < .5) palms.push({ s, p: o, k: rr(1.5, 2.6), n: 9, w: .21, e0: 1.35, e1: 1.5, ry: rr(0, 6), c });
    else { pile(s).bark.limb([o, o.clone().add(v(0, .5, 0)), o.clone().add(v(0, 1.1, 0))], 7, i => [.13, .1, .07][i], [.9, 1.05, .6]); broad.push({ s, p: o.clone().add(v(0, .8, 0)), k: rr(1.7, 2.9), n: 7, w: .15, e0: 1.45, e1: 1.5, ry: rr(0, 6), c }); } }
  // 덤불과 풀
  for (let s = 2; s < LL; s += rr(.3, .62)) for (const e of [-1, 1]) {
    if (bridgeAt(s) || (e > 0 && og(s) > .3 && R() < .85)) continue;
    const far = R() < .42, d = far ? rr(2.6, 24) : rr(.25, 2.8), u = e < 0 ? left(s) - d : right(s) + d; if (s > FIN - 100 && d < 1.2) continue;
    const q = far ? pick([0, 2, 2, 5]) : pick([5, 5, 5, 2, 0, 3]), kk = far ? rr(1.3, 2.9) : q === 5 ? rr(.7, 1.5) : rr(.6, 1.4);
    bu.push({ s, p: pos(s, u).setY(GY(s, u)), ry: rr(0, 6), k: kk, q, c: shade(pick(GREEN), rr(.75, 1.1)) });
  }
  // 이끼 낀 바위
  for (let s = 30; s < LL; s += rr(6, 16)) { const e = R() < .5 ? -1 : 1, d = rr(.3, 4), u = e < 0 ? left(s) - d : right(s) + d; if (bridgeAt(s) || (e > 0 && og(s) > .3)) continue; const q = rr(.25, .7) * (R() < .2 ? 1.7 : 1); stones.push({ s, p: pos(s, u).setY(GY(s, u) + q * .12), k: q, c: [.42, .41, .36] }); }
  tick();

  // 나무뿌리: 길을 가로지르는 굵은 관 (bump와 같은 자리)
  for (const r of ROOTS) { const P = pile(r.s).log, pts = [], N = 15; for (let i = 0; i <= N; i++) { const u = mix(left(r.s) - 1.6, right(r.s) + 1.6, i / N), s = r.s + r.k * u; pts.push(pos(s + ns(i * .7, r.s) * .25, u).setY(ground(s, u) - .07 + (i === 0 || i === N ? -.15 : 0))); } P.limb(pts, 9, (i, a) => .13 + ns(i * .95, r.s) * .035 + .018 * Math.sin(a * 3 + i * .7), mossy([1.5, 1.25, 1.1], r.s)); }
  // 턱 위 쓰러진 통나무
  for (const [c] of LEDGES) { const P = pile(c).log, s = c - .35, a = pos(s, left(s) - 1.5).setY(ground(s, left(s)) + .05), b = pos(s, right(s) + 1.5).setY(ground(s, right(s)) + .05); const N = 16; P.limb(Array.from({ length: N + 1 }, (_, i) => a.clone().lerp(b, i / N)), 14, (i, t) => .25 + ns(i * .8, c) * .025 + .016 * Math.sin(t * 5 + i * .3) + .012 * ns(i * 2.1, t * 2), mossy([1.35, 1.15, 1.02], c)); }

  // 판자 다리: 오른쪽은 난간 없이 열려 있다
  for (const [c, h] of BR) {
    const g = gi(c), P = new Pile(), s0 = c - h - 4, s1 = c + h + 4, deck = (s, u, y = 0) => pos(s, u).setY(ground(s, u) + y);
    for (let s = s0; s < s1; s += .44) { const l = left(s) - .2, r = right(s) + .25 + rr(-.1, .2), e = s + .38, w = rr(.78, 1.05), col = [.95 * w, .93 * w, .9 * w], y = rr(-.015, .02), ox = R() * 2.4, oy = (R() * 6 | 0) * .4, uv = [ox, oy, ox + r - l, oy, ox + r - l, oy + .38, ox, oy + .38];
      P.quad(deck(s, l, y), deck(s, r, y), deck(e, r, y), deck(e, l, y), col, uv); P.quad(deck(s, l, y - .1), deck(s, r, y - .1), deck(s, r, y), deck(s, l, y), col.map(x => x * .5), uv); P.quad(deck(s, r, y - .1), deck(e, r, y - .1), deck(e, r, y), deck(s, r, y), col.map(x => x * .7)); }
    const beam = [.8, .74, .68];
    for (const q of [.15, .85]) for (let s = s0; s < s1; s += 4) { const u = s => mix(left(s), right(s), q); P.tube(deck(s, u(s), -.28), deck(Math.min(s1, s + 4), u(Math.min(s1, s + 4)), -.28), .16, .16, beam, 8); }
    for (let s = s0 + 6; s < s1 - 4; s += 7.5) { const dep = rav(s, 0); if (dep < 3) continue; for (const u of [left(s) - .3, right(s) + .3]) { P.tube(deck(s, u, -.3), pos(s, u).setY(ground(s, u) - dep - 2), .2, .26, beam, 10); } const y2 = -Math.min(dep, 12); P.tube(deck(s, left(s) - .3, -.4), deck(s, right(s) + .3, y2), .09, .09, beam, 7); P.tube(deck(s, right(s) + .3, -.4), deck(s, left(s) - .3, y2), .09, .09, beam, 7); }
    const rope = [1.5, 1.45, 1.3], posts = []; for (let s = s0; s <= s1 + .1; s += 2.4) { const p = deck(s, left(s) - .12); P.tube(p.clone().setY(p.y - .1), p.clone().setY(p.y + 1.15), .07, .06, beam, 8); posts.push(p); }
    for (let i = 0; i < posts.length - 1; i++) for (const y of [1.1, .6]) { const a = posts[i].clone().setY(posts[i].y + y), b = posts[i + 1].clone().setY(posts[i + 1].y + y), m = a.clone().lerp(b, .5).setY((a.y + b.y) / 2 - .12); P.tube(a, m, .03, .03, rope, 4); P.tube(m, b, .03, .03, rope, 4); }
    add(g, P.geo(), plank, { cast: 1 });
    const wy = base(c) - 27.2, wq = new Pile(), A = pos(c - 7, -90).setY(wy), B = pos(c + 7, -90).setY(wy), Cc = pos(c + 7, 90).setY(wy), D = pos(c - 7, 90).setY(wy); wq.quad(A, D, Cc, B, [.25, .33, .3]); // 골짜기 바닥 시내
    add(g, wq.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: 0, envMapIntensity: 1.1 }), { rec: false });
  }
  tick();

  // 출발 문과 결승 문: 나무 기둥, 체크 띠
  const gate = (s, wl, wr) => { const P = new Pile(), Q = new Pile(), y = u => ground(s, u), at = (u, h) => pos(s, u).setY(y(0) + h), post = [1.5, 1.35, 1.15];
    for (const e of [-wl, wr]) { P.limb([at(e, -1.2), at(e, 0), at(e, 2.4), at(e, 5.6)], 14, i => [.3, .27, .24, .22][i], post); for (const h of [4.2, 5.2]) for (let j = 0; j < 3; j++) Q.tube(at(e, h - .1 + j * .07), at(e, h - .04 + j * .07), .27, .27, [1.3, 1.2, 1], 12); }
    P.limb([-wl - .9, -wl * .4, wr * .4, wr + .9].map(u => at(u, 5.25 + ns(u, s) * .06)), 12, () => .2, post); P.limb([-wl - .7, 0, wr + .7].map(u => at(u, 4.2)), 10, () => .13, post);
    add(gi(s), P.geo(), bark, { cast: 1 }); add(gi(s), Q.geo(), plank, { cast: 1 }); add(gi(s), k.cloth(s, -wl + .35, wr - .35, y(0) + 4.3, .84), k.clothM('NAERIMAK 밀림', '#1d2b1a', '#e9e2cc'), { cast: 1 }); };
  gate(16, 8.2, 8.2); gate(FIN, -left(FIN) + .7, right(FIN) + .7);
  // 결승 빈터 관중과 밧줄 울타리
  const crowd = [], fence = new Pile();
  for (const e of [-1, 1]) { let prev = null; for (let s = FIN - 95; s < FIN + 25; s += 3) { const u = (e < 0 ? left(s) : right(s)) + e * 1.3, p = pos(s, u).setY(GY(s, u)); fence.tube(p.clone().setY(p.y - .2), p.clone().setY(p.y + 1.05), .05, .045, [.85, .78, .7], 7); if (prev) fence.tube(prev, p.clone().setY(p.y + .95), .02, .02, [1.5, 1.4, 1.2], 5); prev = p.clone().setY(p.y + .95);
    for (let i = 0; i < 4; i++) if (R() < .8) { const S = s + rr(0, 3), U = (e < 0 ? left(S) : right(S)) + e * rr(1.9, 5.5); crowd.push({ s: S, p: pos(S, U).setY(GY(S, U)), ry: -K.head(S) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0, c: [.82, .82, .8] }); } } }
  add(gi(FIN), fence.geo(), plank, { cast: 1 }); people(gi(FIN), crowd, card(T.people));

  // 묶음마다 모으기
  piles.forEach(p => { if (!p) return; const g = gi(p.s); if (p.bark.p.length) add(g, p.bark.geo(), bark, { cast: 1 }); if (p.log.p.length) add(g, p.log.geo(), logM, { cast: 1 }); });
  byG(leaves).forEach((l, i) => { foliage(G[i], l.filter((_, j) => j % 2 === 0), 'leaf0', { glow: 1.1 }); foliage(G[i], l.filter((_, j) => j % 2 === 1), 'leaf2', { glow: 1.1 }); });
  byG(bu).forEach((l, i) => l.length && bushes(G[i], l)); byG(stones).forEach((l, i) => boulders(G[i], l, stoneM)); byG(vine).forEach((l, i) => ivy(G[i], l)); for (const [i, l] of byG(back).entries()) await trees(G[i], 'leaf', l);
  { const fr = card(frondTex(an), { glow: .9 }), bn = card(bananaTex(an), { glow: 1.1 }); byG(palms).forEach((l, i) => fronds(G[i], l, fr)); byG(broad).forEach((l, i) => fronds(G[i], l, bn)); }
  // 길가에 쌓인 낙엽 더미 같은 풀과 잔돌
  { let a = 4; for (const c of [...BR.map(([c, h]) => [c - h - 4, c + h + 4]), [LL - 4, LL]]) { span(a, c[0], (g, x, y) => verge(g, x, y, { L: left, R: right, y: (s, u) => u < left(s) || u > right(s) ? Math.max(GY(s, u), ground(s, u)) : ground(s, u), n: 2.6, g: 3.4, q: [5, 3, 3, 5, 3], k: .5, gc: [.95, 1.05, .8], w: .8, c: [.34, .27, .2], cut: 0, skip: (s, e) => e > 0 && og(s) > .3 })); a = c[1]; } }
  tick();

  // 나뭇잎 사이 비스듬한 빛줄기 (가벼운 판 몇 장)
  const sd = k.sun.clone(), shaftM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { fc: fogU.c, fd: fogU.d },
    vertexShader: 'attribute float al;varying vec2 u;varying float a,d;void main(){u=uv;a=al;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform float fd;varying vec2 u;varying float a,d;void main(){float x=sin(u.x*3.1416);float k=x*x*smoothstep(0.,.18,u.y)*pow(max(1.-u.y,0.),1.4)*a*smoothstep(2.,14.,d)*exp(-fd*fd*d*d);gl_FragColor=vec4(vec3(1.,.9,.62)*k,1.);}' });
  const shafts = G.map(() => ({ p: [], u: [], a: [] }));
  for (let s = 40; s < LL; s += rr(16, 34)) { const o = pos(s, rr(left(s) - 3, right(s) + 3)).setY(ground(s, 0) + rr(16, 24)), ax = sd.clone().negate(), len = rr(24, 36), w = rr(1.4, 3.4), al = rr(.035, .075), S = shafts[G.indexOf(gi(s))];
    for (const q of [ax.clone().cross(v(0, 1, 0)).normalize(), null]) { const n = q || ax.clone().cross(ax.clone().cross(v(0, 1, 0)).normalize()).normalize(), a = o.clone().addScaledVector(n, -w / 2), b = o.clone().addScaledVector(n, w / 2), c2 = b.clone().addScaledVector(ax, len).addScaledVector(n, w * .4), d2 = a.clone().addScaledVector(ax, len).addScaledVector(n, -w * .4);
      for (const [p, uv] of [[a, [0, 0]], [b, [1, 0]], [c2, [1, 1]], [a, [0, 0]], [c2, [1, 1]], [d2, [0, 1]]]) { S.p.push(p.x, p.y, p.z); S.u.push(...uv); S.a.push(al); } } }
  shafts.forEach((S, i) => { if (!S.p.length) return; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(S.u, 2)); q.setAttribute('al', new THREE.Float32BufferAttribute(S.a, 1)); const m = add(G[i], q, shaftM, { rec: false }); m.renderOrder = 6; });
  // 낮게 깔린 청록 안개
  G.forEach((g, i) => { const l = []; for (let j = 0; j < 26; j++) { const s = i * 300 + rr(0, 300); if (s > LL) continue; const u = rr(left(s) - 14, right(s) + 14); l.push([pos(s, u).setY(TY(s, u) + rr(1.5, 5)), rr(7, 15), rr(.07, .15)]); } if (l.length) bill(g, l, 0, [.62, .68, .56]); });
  tick();

  // 폭포: 왼쪽 절벽 꼭대기에서 길 위를 넘어 오른쪽 골짜기로 떨어진다
  const Zf = ZZ.fall, H0 = wallH(Zf) - 1, u0 = left(Zf) - wallOff(Zf, H0) + .6;
  const water = (q, sp, al) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: time, m: { value: T.fall }, k: { value: v(...q) }, sp: { value: sp }, al: { value: al }, ...airOf(fogU) }, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: AIR + 'uniform float t,sp,al,fd;uniform vec3 k,fc;uniform sampler2D m;varying vec2 u;varying vec3 w;void main(){float y=pow(max(u.y,0.),.62);float a=texture2D(m,vec2(u.x*k.x+k.z,y*k.y+t*sp)).r,b=texture2D(m,vec2(u.x*k.x*2.1+.3,y*k.y*1.7+t*sp*1.35)).r;float e=smoothstep(0.,.22,u.x+(a-.5)*.2)*smoothstep(1.,.78,u.x+(b-.5)*.2);float q=clamp(a*.75+b*.55-.18+u.y*.12,0.,1.);vec3 c=mix(vec3(.5,.58,.55),vec3(1.4,1.46,1.42),q*q);gl_FragColor=vec4(airMix(c,w,fc,fd),clamp(q*1.6+.6,0.,1.)*e*al*smoothstep(1.5,6.,length(w)));}' });
  const sheet = (a, b, du, seg) => { const n = 10, P = [], U = [], I = []; for (let j = 0; j <= seg; j++) { const t = j / seg, h = mix(H0, -105, t), o = (H0 - h) / (H0 + 105); for (let i = 0; i <= n; i++) { const p = pos(mix(a, b, i / n) + (i / n - .5) * o * 6, mix(u0 + du * .3, 10.5 + du, Math.pow(o, .3)) + ns(i * .9, 3) * .5).setY(base(Zf) + h); P.push(p.x, p.y, p.z); U.push(i / n, t); if (j < seg && i < n) { const q = j * (n + 1) + i; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); return q; };
  [[[.6, 6.5, 0], .95, .95, 0, Zf - 14, Zf + 14], [[.45, 5, .4], .85, .8, 1.1, Zf - 17, Zf + 17], [[.8, 8, .7], .6, .45, 2.2, Zf - 21, Zf + 21]].forEach(([q, sp, al, du, a, b], i) => { add(Gf, sheet(a, b, du, 40), water(q, -sp, al), { rec: false }).renderOrder = 3 + i; });
  const mists = []; for (let i = 0; i < 40; i++) mists.push([pos(rr(Zf - 30, Zf + 30), rr(right(Zf) + 2, 16), rr(-6, 5)), rr(4, 10), rr(.1, .25)]); for (let i = 0; i < 30; i++) mists.push([pos(rr(Zf - 50, Zf + 50), rr(12, 50), rr(-105, -70)), rr(20, 40), rr(.25, .5)]);
  bill(Gf, mists, 0, [.8, .87, .86]);
  // 골짜기 건너 멀리 밀림 산
  { const c = pos(Zf, 0), mx = new THREE.PlaneGeometry(3800, 3800, 140, 140).rotateX(-Math.PI / 2), a = mx.attributes.position, col = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), d = Math.hypot(x, z), w = .75 + fbm(x * .004 + 9, z * .004, 3) * .45; a.setY(i, fbm(x * .0025 + 3, z * .0025, 5) * mix(15, 230, ss(450, 1100, d)) + 170 * ss(500, 1300, d)); col.set([w * .66, w * .62, w * .54], i * 3); }
    mx.setAttribute('color', new THREE.BufferAttribute(col, 3)); mx.computeVertexNormals();
    const m = add(Gf, mx, tri({ c: T.lime_c, n: T.lime_n, k: .02, bump: 1.6, top: { c: T.wood_c, n: T.wood_n, k: 1 / 70, tint: [1, 1.05, .8] } }), { rec: false }); m.position.set(c.x, base(Zf) - 112, c.z); m.updateMatrix(); }
  tick();
  return { vis };
}
