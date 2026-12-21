// 밀림: 이른 아침 열대 밀림. 젖은 황토길, 나무뿌리, 판자 다리 둘, 절벽 폭포, 빈터 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v, fogU } from '../../kit.js';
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
const og = s => ss(ZZ.c0 - 15, ZZ.c0 + 5, s) * (1 - ss(ZZ.c1 - 5, ZZ.c1 + 15, s)); // 오른쪽 낭떠러지
const rav = (s, u) => { let d = 0; for (const [c, h] of BR) { const t = Math.abs(s - c) / (h + 4); if (t < 1) d = Math.max(d, 30 * ss(1, .5, t) * (1.05 + .12 * ns(u * .06, c))); } return d; }; // 다리 밑 골짜기

export const def = {
  id: 'jungle', L: LL, finish: FIN, Z: ZZ,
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
  const J = { top: C(.2, .3, .28), mid: C(.34, .44, .39), hor: C(.52, .6, .54), fog: C(.44, .55, .50), fd: .0045, hs: C(.62, .74, .66), hg: C(.24, .22, .13), hi: 1.05, sun: C(1, .86, .6), si: 2.8, dir: v(.55, .5, -.42), cloud: .35, star: 0, ex: .82, env: .55 };
  const G = { top: C(.22, .42, .55), mid: C(.48, .64, .68), hor: C(.72, .8, .76), fog: C(.56, .66, .64), fd: .0012, hs: C(.62, .76, .74), hg: C(.28, .26, .16), hi: 1.15, sun: C(1, .88, .64), si: 3.0, dir: v(.55, .5, -.42), cloud: .5, star: 0, ex: .8, env: .6 };
  const dirt = { dust: [.42, .3, .19], da: .36, rate: 22, bob: 1, snd: 1, amb: .08 }, wood = { dust: [.45, .4, .32], da: .14, rate: 8, bob: 1.12, snd: 3, amb: .1 };
  const [b1, b2] = BR.map(([c, h]) => [c - h - 4, c + h + 4]);
  def.parts.push(
    { to: b1[0], blend: [b1[0] - 2, b1[0]], ...dirt, look: J }, { to: b1[1], blend: [b1[1] - 2, b1[1]], ...wood, look: J },
    { to: ZZ.c0 - 10, blend: [ZZ.c0 - 70, ZZ.c0 - 10], ...dirt, look: J }, { to: ZZ.c1 + 10, blend: [ZZ.c1 - 20, ZZ.c1 + 40], ...dirt, amb: .14, look: G },
    { to: b2[0], blend: [b2[0] - 2, b2[0]], ...dirt, look: J }, { to: b2[1], blend: [b2[1] - 2, b2[1]], ...wood, look: J }, { ...dirt, look: J });
}

// 길 밖 땅 높이: 왼쪽 둑, 오른쪽 둑 또는 낭떠러지, 다리 밑 골짜기
const fin = s => ss(FIN - 110, FIN - 40, s);
function TY(s, u) {
  const l = left(s), r = right(s); let y;
  if (u < l) { const d = l - u, f = 1 - fin(s) * .75; y = ground(s, l) - .2 + .55 * ss(0, 1, d) + (d * .25 + fbm(s * .025, d * .04 + 3, 4) * 7 * ss(3, 30, d) + ns(s * .5, d * .7) * .3 * ss(.4, 3, d)) * f; }
  else if (u > r) { const d = u - r, f = 1 - fin(s) * .75, o = og(s), cl = ground(s, r) - .2 + .55 * ss(0, 1, d) + (d * .12 + fbm(s * .025 + 7, d * .04, 4) * 5 * ss(3, 30, d) + ns(s * .5 + 3, d * .7) * .3 * ss(.4, 3, d)) * f; y = o > 0 ? mix(cl, ground(s, r) - .15 - (65 * ss(.5, 9, d) + d * .5 + 30 * ss(20, 60, d)) - fbm(s * .04, d * .05, 3) * 6 * ss(4, 30, d), o) : cl; }
  else y = ground(s, u) - .3;
  return y - rav(s, u);
}

export async function build(k, scene, tick) {
  const { T, add, tri, flat, card, ribbon, Pile, along, bushes, people, bill, blob, rock, time } = k;
  const R = K.rnd(4711), rr = (a, b) => a + (b - a) * R(), pick = a => a[R() * a.length | 0];
  const NG = Math.ceil(LL / 300), G = [], vis = [];
  for (let i = 0; i < NG; i++) { const g = new THREE.Group(); scene.add(g); G.push(g); vis.push([g, i * 300 - 340, (i + 1) * 300 + 40]); }
  const Gf = new THREE.Group(); scene.add(Gf); vis.push([Gf, ZZ.c0 - 90, ZZ.c1 + 110]);
  const gi = s => G[clamp(Math.floor(s / 300), 0, NG - 1)];
  const span = (a, b, f) => { for (let i = 0; i < NG; i++) { const x = Math.max(a, i * 300), y = Math.min(b, (i + 1) * 300); if (y > x + .5) f(G[i], x, y); } };
  const byG = list => { const o = G.map(() => []); for (const e of list) o[clamp(Math.floor(e.s / 300), 0, NG - 1)].push(e); return o; };

  // 재질
  const soil = tri({ c: T.jungle_c, n: T.jungle_n, k: .11, bump: 1.25, rough: 1, hue: .8 });
  const mud = flat({ c: T.sand_c, n: T.sand_n, rep: new THREE.Vector2(1 / 3.2, 1 / 3.2), bump: 1.4, rough: .8, wet: 1, env: .2 });
  const bark = tri({ c: T.rock_c, n: T.rock_n, k: .42, ky: .1, bump: 1.3, hue: .5, rough: .95 });
  const stoneW = tri({ c: T.rock_c, n: T.rock_n, k: .09, bump: 1.25, hue: .7, side: THREE.DoubleSide });
  const plank = tri({ c: T.rock_c, n: T.rock_n, k: .9, ky: .9, bump: .6, hue: .3, rough: .85 });
  const leafM = [T.leaf0, T.leaf2].map(t => card(t, { emissive: C(.2, .24, .09), emissiveMap: t })), bushM = card(T.bush), leafGeo = new THREE.PlaneGeometry(1, 1);
  tick();

  // 땅: 왼쪽 둑 - 길 밑 - 오른쪽 둑
  const DL = [70, 46, 30, 20, 13, 8.5, 5.6, 3.7, 2.3, 1.3, .6, .05], cols = [];
  for (const d of DL) cols.push(s => left(s) - d); for (const q of [.25, .5, .75]) cols.push(s => mix(left(s), right(s), q)); for (let i = DL.length - 1; i >= 0; i--) { const d = DL[i]; cols.push(s => right(s) + d); }
  const soilCol = (s, u) => { const l = left(s), r = right(s), d = u < l ? l - u : u > r ? u - r : 0, n = fbm(s * .05, u * .08, 3), m = 1 - ss(.4, 3.5, d), w = (.72 + n * .35) * (1 - .25 * og(s) * (u > r ? 1 : 0)); return [mix(.62, .78, m) * w, mix(.66, .56, m) * w, mix(.5, .4, m) * w]; };
  span(0, LL, (g, a, b) => ribbon(g, soil, a, b, 1.5, cols.length, (s, j) => { const u = cols[j](s), y = TY(s, u), c = soilCol(s, u), dk = 1 - .45 * ss(4, 25, rav(s, u)); return [u, y, c[0] * dk, c[1] * dk, c[2] * dk]; }));
  tick();
  // 젖은 황토길 (다리 위는 빼고)
  const roadCol = (s, u) => { const n = fbm(s * .09, u * .35, 3), e = ss(.4, 1.6, Math.min(u - left(s), right(s) - u)), w = (.8 + n * .3) * mix(.82, 1, e); return [.68 * w, .5 * w, .37 * w]; };
  let a0 = 0; for (const [c, h] of BR) { const e = c - h - 3; span(a0, e, (g, a, b) => ribbon(g, mud, a, b, 1, 9, (s, j) => { const u = mix(left(s) - .6, right(s) + .6, j / 8); return [u, ground(s, u), ...roadCol(s, u)]; })); a0 = c + h + 3; }
  span(a0, LL, (g, a, b) => ribbon(g, mud, a, b, 1, 9, (s, j) => { const u = mix(left(s) - .6, right(s) + .6, j / 8); return [u, ground(s, u), ...roadCol(s, u)]; }));
  tick();

  // 왼쪽 바위 절벽 (절벽 구간)
  const wallOff = (s, h) => .3 + ss(.3, 4, h) * (1.2 + fbm(s * .035, h * .03, 4) * 4 + Math.abs(ns(h * .25, s * .02)) * 1.5) + h * .12;
  const wallH = s => 58 * ss(ZZ.c0 - 25, ZZ.c0 + 10, s) * (1 - ss(ZZ.c1 - 10, ZZ.c1 + 25, s)) * (1 + .15 * fbm(s * .02, 5, 2));
  const rockCol = (s, h) => { const m = ss(.1, .45, fbm(s * .06 + 20, h * .1, 3)) * (h < 30 ? .9 : .5), st = ns(h * .3 + fbm(s * .02, h * .05, 2) * 2.5, 1) * .5 + .5, wt = 1 - .35 * Math.exp(-(((s - ZZ.fall) / 22) ** 2)); return [0, 1, 2].map(i => mix(mix([.78, .72, .62][i], [.95, .9, .8][i], st), [.32, .42, .2][i], m) * wt); };
  span(ZZ.c0 - 30, ZZ.c1 + 30, (g, a, b) => ribbon(g, stoneW, a, b, 1.5, 17, (s, j) => { const H = wallH(s), h = H * Math.pow((16 - j) / 16, 1.5), l = left(s); return [l - wallOff(s, h), ground(s, l) - .25 + h, ...rockCol(s, h)]; }));
  tick();

  // 나무: 줄기·판뿌리·가지·덩굴은 관으로, 잎은 카드로
  const piles = [], pile = s => piles[clamp(Math.floor(s / 100), 0, 99)] ||= { s, bark: new Pile() }, leaves = [], bu = [], stones = [], UPV = v(0, 1, 0);
  const TONE = [[.46, .56, .3], [.6, .58, .3], [.32, .44, .24]];
  const leaf = (s, p, kk, horiz) => leaves.push({ s, p, rx: horiz ? -1.57 + rr(-.6, .6) : rr(-1.2, 1.2), ry: rr(0, 6.28), rz: rr(0, 6.28), k: kk, c: pick(TONE).map(x => x * rr(.72, 1.08)) });
  const tree = (s, u, near) => {
    const P = pile(s), o = pos(s, u).setY(TY(s, u) - .4), H = near ? rr(17, 30) : rr(20, 38), r = near ? rr(.32, .7) : rr(.4, .9), side = u < 0 ? 1 : -1;
    const lean = K.dirR(s).multiplyScalar(near ? side * rr(1, 4.5) : rr(-2, 2)).add(v(rr(-1.5, 1.5), 0, rr(-1.5, 1.5))), pts = [];
    for (let i = 0; i <= 4; i++) { const t = i / 4; pts.push(o.clone().addScaledVector(UPV, H * t).addScaledVector(lean, Math.pow(t, 1.6)).add(v(ns(s + i, 1) * .4 * t, 0, ns(s - i, 2) * .4 * t))); }
    const kk = near ? 7 : 5;
    for (let i = 0; i < 4; i++) { const t = i / 4, m = 1 - ss(0, .45, t), col = [mix(.62, .36, m) * rr(.9, 1.05), mix(.58, .44, m), mix(.5, .26, m)]; P.bark.tube(pts[i], pts[i + 1], r * (1 - t * .55), r * (1 - (t + .25) * .55), col, kk); }
    if (near || r > .6) for (let i = 0, n = r > .5 ? 5 : 3; i < n; i++) { const a = i / n * 6.28 + rr(-.4, .4), dd = v(Math.cos(a), 0, Math.sin(a)), q = o.clone().addScaledVector(dd, r * rr(2.5, 4.2)).setY(o.y + .1); P.bark.tube(o.clone().addScaledVector(UPV, rr(1.4, 2.6)).addScaledVector(dd, r * .6), q, r * .42, .06, [.4, .4, .26], 5); }
    const top = pts[4], mid = pts[3], tips = [];
    for (let i = 0, n = near ? 5 : 4; i < n; i++) { const a = rr(0, 6.28), L = rr(2.2, 4.8), f = mid.clone().lerp(top, rr(0, .7)), t = mid.clone().lerp(top, rr(.2, 1)).add(v(Math.cos(a) * L, rr(1, 3), Math.sin(a) * L)); P.bark.tube(f, t, r * .3, .07, [.55, .52, .44], 5); tips.push(t, f.clone().lerp(t, .5)); }
    tips.push(top.clone().add(v(0, 1.5, 0)));
    for (const t of tips) for (let i = 0; i < (near ? 5 : 3); i++) leaf(s, t.clone().add(v(rr(-2.4, 2.4), rr(-1.2, 1.6), rr(-2.4, 2.4))), rr(2.6, 4.4), R() < .5);
    if (near) for (let i = 0, n = R() * 3 | 0; i < n; i++) { const c = pts[1].clone().lerp(pts[2], rr(0, 1)).add(v(rr(-1.5, 1.5), 0, rr(-1.5, 1.5))); for (let j = 0; j < 4; j++) leaf(s, c.clone().add(v(rr(-1.3, 1.3), rr(-.8, .8), rr(-1.3, 1.3))), rr(1.6, 2.8), 0); }
    if (near && R() < .55) { const t = pick(tips), g0 = ground(s, 0), e = t.clone(); e.y = Math.max(g0 + rr(6, 11), t.y - rr(7, 16)); const m = t.clone().lerp(e, .5).add(v(rr(-.6, .6), 0, rr(-.6, .6))); P.bark.tube(t, m, .05, .045, [.26, .32, .16], 4); P.bark.tube(m, e, .045, .03, [.26, .32, .16], 4); }
    if (near) for (let i = 0; i < 3; i++) { const a = rr(0, 6.28), d = rr(.6, 2.4), q = o.clone().add(v(Math.cos(a) * d, 0, Math.sin(a) * d)), kk2 = rr(.9, 1.8); q.y = o.y + .4 + kk2 * .38; bu.push({ s, p: q, ry: rr(0, 6), k: kk2, q: R() * 3 | 0, c: pick(TONE).map(x => x * rr(.75, 1)) }); }
  };
  const noTree = (s, u) => { if (BR.some(([c, h]) => Math.abs(s - c) < h + 9)) return true; if (u > 0 && og(s) > .2) return true; if (u < 0 && wallH(s) > 4) return true; return false; };
  for (let s = 4; s < LL; s += rr(2.2, 4.2)) for (const e of [-1, 1]) {
    const nearR = R() < .62, mind = s < 85 ? 3 : s > FIN - 110 ? 9 : 1.1, d = Math.max(mind, nearR ? rr(1.1, 4.5) : rr(4.5, 34)), u = e < 0 ? left(s) - d : right(s) + d;
    if (noTree(s, u) || R() < (nearR ? .25 : .45)) continue; tree(s, u, d < 5);
  }
  // 절벽 꼭대기와 골짜기 건너편에도 몇 그루
  for (let s = ZZ.c0 - 10; s < ZZ.c1 + 10; s += rr(1.5, 3.5)) { const H = wallH(s); if (H < 8 || Math.abs(s - ZZ.fall) < 18) continue; const o = pos(s, left(s) - wallOff(s, H) - rr(.3, 3)).setY(ground(s, left(s)) - .25 + H + rr(-.5, 1.2)); 
    if (R() < .35) { const P = pile(s).bark, hh = rr(10, H * .8); let a = o.clone(); for (let i = 1; i <= 4; i++) { const h2 = H - hh * i / 4, b = pos(s + rr(-.3, .3), left(s) - wallOff(s, h2) + .15).setY(ground(s, left(s)) - .25 + h2); P.tube(a, b, .06, .05, [.24, .3, .15], 4); a = b; } } }
  tick();
  // 머리 위 잎 지붕: 골짜기·다리 위와 결승 빈터는 열어 둔다
  for (let s = 20; s < LL; s += 1.7) {
    const op = Math.max(og(s) > .05 || wallH(s) > 3 ? 1 : 0, BR.some(([c, h]) => Math.abs(s - c) < h + 2) ? .8 : 0, fin(s) * .7, s < 70 ? .6 : 0);
    for (let i = 0; i < 4; i++) { if (R() < op) continue; const u = rr(left(s) - 4, right(s) + 4), h = rr(9, 19); leaf(s, pos(s, u).setY(ground(s, 0) + h), rr(3.5, 6), 1); }
  }
  // 덤불과 풀
  for (let s = 2; s < LL; s += rr(.6, 1.2)) for (const e of [-1, 1]) {
    if (bridgeAt(s) || (e > 0 && og(s) > .3 && R() < .85)) continue;
    const far = R() < .35, d = far ? rr(3, 26) : rr(.25, 3), u = e < 0 ? left(s) - d : right(s) + d; if (s > FIN - 100 && d < 1.2) continue;
    const q = R() < .14 ? 3 : R() * 3 | 0, kk = far ? rr(1.3, 2.8) : rr(.7, 1.6), w = rr(.72, 1.05), c = q === 3 ? [.5 * w, .52 * w, .3 * w] : pick(TONE).map(x => x * w);
    bu.push({ s, p: pos(s, u).setY(TY(s, u) + kk * (q === 3 ? .3 : .4)), ry: rr(0, 6), k: kk, q, c });
  }
  // 이끼 낀 바위
  const stoneG = [blob(3, .42, 5)];
  for (let s = 30; s < LL; s += rr(6, 16)) { const e = R() < .5 ? -1 : 1, d = rr(.3, 4), u = e < 0 ? left(s) - d : right(s) + d; if (bridgeAt(s) || (e > 0 && og(s) > .3)) continue; const q = rr(.35, 1.3); stones.push({ s, p: pos(s, u).setY(TY(s, u) + q * .1), ry: rr(0, 6), rx: rr(-.3, .3), k: q, sy: q * rr(.55, .9), c: [.42, .48, .3].map(x => x * rr(.85, 1.1)) }); }
  tick();

  // 나무뿌리: 길을 가로지르는 굵은 관 (bump와 같은 자리)
  for (const r of ROOTS) { const P = pile(r.s).bark, pts = []; for (let i = 0; i <= 6; i++) { const u = mix(left(r.s) - 1.6, right(r.s) + 1.6, i / 6), s = r.s + r.k * u; pts.push(pos(s + ns(i * 1.7, r.s) * .25, u).setY(ground(s, u) - .07 + (i === 0 || i === 6 ? -.15 : 0))); } for (let i = 0; i < 6; i++) P.tube(pts[i], pts[i + 1], .15, .13, [.34, .27, .2].map(x => x * rr(.85, 1.1)), 6); }
  // 턱 위 쓰러진 통나무
  for (const [c] of LEDGES) { const P = pile(c).bark, s = c - .35, a = pos(s, left(s) - 1.5).setY(ground(s, left(s)) + .05), b = pos(s, right(s) + 1.5).setY(ground(s, right(s)) + .05); P.tube(a, b, .26, .24, [.45, .36, .26], 8); }

  // 판자 다리: 오른쪽은 난간 없이 열려 있다
  for (const [c, h] of BR) {
    const g = gi(c), P = new Pile(), s0 = c - h - 4, s1 = c + h + 4, deck = (s, u, y = 0) => pos(s, u).setY(ground(s, u) + y);
    for (let s = s0; s < s1; s += .44) { const l = left(s) - .2, r = right(s) + .25 + rr(-.1, .2), e = s + .38, w = rr(.78, 1.05), col = [.62 * w, .5 * w, .38 * w], y = rr(-.015, .02);
      P.quad(deck(s, l, y), deck(s, r, y), deck(e, r, y), deck(e, l, y), col); P.quad(deck(s, l, y - .1), deck(s, r, y - .1), deck(s, r, y), deck(s, l, y), col.map(x => x * .6)); }
    const beam = [.36, .28, .2];
    for (const q of [.15, .85]) for (let s = s0; s < s1; s += 4) { const u = s => mix(left(s), right(s), q); P.tube(deck(s, u(s), -.28), deck(Math.min(s1, s + 4), u(Math.min(s1, s + 4)), -.28), .16, .16, beam, 6); }
    for (let s = s0 + 6; s < s1 - 4; s += 7.5) { const dep = rav(s, 0); if (dep < 3) continue; for (const u of [left(s) - .3, right(s) + .3]) { P.tube(deck(s, u, -.3), pos(s, u).setY(ground(s, u) - dep - 2), .2, .26, beam, 6); } const y2 = -Math.min(dep, 12); P.tube(deck(s, left(s) - .3, -.4), deck(s, right(s) + .3, y2), .09, .09, beam, 5); P.tube(deck(s, right(s) + .3, -.4), deck(s, left(s) - .3, y2), .09, .09, beam, 5); }
    const rope = [.58, .5, .36], posts = []; for (let s = s0; s <= s1 + .1; s += 2.4) { const p = deck(s, left(s) - .12); P.tube(p.clone().setY(p.y - .1), p.clone().setY(p.y + 1.15), .07, .06, beam, 6); posts.push(p); }
    for (let i = 0; i < posts.length - 1; i++) for (const y of [1.1, .6]) { const a = posts[i].clone().setY(posts[i].y + y), b = posts[i + 1].clone().setY(posts[i + 1].y + y), m = a.clone().lerp(b, .5).setY((a.y + b.y) / 2 - .12); P.tube(a, m, .03, .03, rope, 4); P.tube(m, b, .03, .03, rope, 4); }
    add(g, P.geo(), plank, { cast: 1 });
    const wy = base(c) - 27.2, wq = new Pile(), A = pos(c - 7, -90).setY(wy), B = pos(c + 7, -90).setY(wy), Cc = pos(c + 7, 90).setY(wy), D = pos(c - 7, 90).setY(wy); wq.quad(A, D, Cc, B, [.25, .33, .3]); // 골짜기 바닥 시내
    add(g, wq.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: 0, envMapIntensity: 1.1 }), { rec: false });
  }
  tick();

  // 출발 문과 결승 문: 나무 기둥, 체크 띠
  const gate = (s, wl, wr) => { const P = new Pile(), F = k.frameAt(s, 0, 0, 1), y = ground(s, 0) - base(s), wood = [.42, .32, .22];
    for (const e of [-wl, wr]) P.box(F, -.3, .3, y - 1, y + 4.8, e - .3, e + .3, wood); P.box(F, -.35, .35, y + 4.2, y + 5.3, -wl - .6, wr + .6, wood);
    const n = Math.round((wl + wr) / .5); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const z = -wl + i * (wl + wr) / n, c = (i + j) % 2 ? [.82, .8, .74] : [.06, .06, .06]; P.box(F, -.38, .38, y + 4.25 + j * .5, y + 4.75 + j * .5, z, z + (wl + wr) / n, c); }
    add(gi(s), P.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }), { cast: 1 }); };
  gate(16, 8.2, 8.2); gate(FIN, -left(FIN) + .7, right(FIN) + .7);
  // 결승 빈터 관중과 밧줄 울타리
  const crowd = [], fence = new Pile();
  for (const e of [-1, 1]) { let prev = null; for (let s = FIN - 95; s < FIN + 25; s += 3) { const u = (e < 0 ? left(s) : right(s)) + e * 1.3, p = pos(s, u).setY(TY(s, u)); fence.tube(p.clone().setY(p.y - .2), p.clone().setY(p.y + 1.05), .05, .05, [.4, .3, .2], 5); if (prev) fence.tube(prev, p.clone().setY(p.y + .95), .025, .025, [.7, .55, .3], 4); prev = p.clone().setY(p.y + .95);
    for (let i = 0; i < 4; i++) if (R() < .8) { const S = s + rr(0, 3), U = (e < 0 ? left(S) : right(S)) + e * rr(1.9, 5.5); crowd.push({ s: S, p: pos(S, U).setY(TY(S, U) + 1.25), ry: -K.head(S) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0, c: [.82, .82, .8] }); } } }
  add(gi(FIN), fence.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), { cast: 1 }); people(gi(FIN), crowd, card(T.crowd));

  // 묶음마다 모으기
  piles.forEach(p => { if (!p) return; const g = gi(p.s); if (p.bark.p.length) add(g, p.bark.geo(), bark, { cast: 1 }); });
  byG(leaves).forEach((l, i) => { if (!l.length) return; along(G[i], leafGeo, leafM[0], l.filter((_, j) => j % 2 === 0), { cast: 1 }); along(G[i], leafGeo, leafM[1], l.filter((_, j) => j % 2 === 1), { cast: 1 }); });
  byG(bu).forEach((l, i) => l.length && bushes(G[i], l, bushM));
  byG(stones).forEach((l, i) => { if (l.length) { along(G[i], stoneG[0], rock, l, { cast: 1, rec: 1 }); } });
  tick();

  // 나뭇잎 사이 비스듬한 빛줄기 (가벼운 판 몇 장)
  const sd = v(.55, .5, -.42).normalize(), shaftM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { fc: fogU.c, fd: fogU.d },
    vertexShader: 'attribute float al;varying vec2 u;varying float a,d;void main(){u=uv;a=al;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform float fd;varying vec2 u;varying float a,d;void main(){float x=sin(u.x*3.1416);float k=x*x*smoothstep(0.,.18,u.y)*pow(1.-u.y,1.4)*a*smoothstep(2.,14.,d)*exp(-fd*fd*d*d);gl_FragColor=vec4(vec3(1.,.9,.62)*k,1.);}' });
  const shafts = G.map(() => ({ p: [], u: [], a: [] }));
  for (let s = 40; s < LL; s += rr(16, 34)) { const o = pos(s, rr(left(s) - 3, right(s) + 3)).setY(ground(s, 0) + rr(16, 24)), ax = sd.clone().negate(), len = rr(24, 36), w = rr(1.4, 3.4), al = rr(.05, .1), S = shafts[G.indexOf(gi(s))];
    for (const q of [ax.clone().cross(v(0, 1, 0)).normalize(), null]) { const n = q || ax.clone().cross(ax.clone().cross(v(0, 1, 0)).normalize()).normalize(), a = o.clone().addScaledVector(n, -w / 2), b = o.clone().addScaledVector(n, w / 2), c2 = b.clone().addScaledVector(ax, len).addScaledVector(n, w * .4), d2 = a.clone().addScaledVector(ax, len).addScaledVector(n, -w * .4);
      for (const [p, uv] of [[a, [0, 0]], [b, [1, 0]], [c2, [1, 1]], [a, [0, 0]], [c2, [1, 1]], [d2, [0, 1]]]) { S.p.push(p.x, p.y, p.z); S.u.push(...uv); S.a.push(al); } } }
  shafts.forEach((S, i) => { if (!S.p.length) return; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(S.u, 2)); q.setAttribute('al', new THREE.Float32BufferAttribute(S.a, 1)); const m = add(G[i], q, shaftM, { rec: false }); m.renderOrder = 6; });
  // 낮게 깔린 청록 안개
  G.forEach((g, i) => { const l = []; for (let j = 0; j < 26; j++) { const s = i * 300 + rr(0, 300); if (s > LL) continue; const u = rr(left(s) - 14, right(s) + 14); l.push([pos(s, u).setY(TY(s, u) + rr(1.5, 5)), rr(7, 15), rr(.07, .15)]); } if (l.length) bill(g, l, 0, [.66, .76, .72]); });
  tick();

  // 폭포: 왼쪽 절벽 꼭대기에서 길 위를 넘어 오른쪽 골짜기로 떨어진다
  const Zf = ZZ.fall, H0 = wallH(Zf) - 1, u0 = left(Zf) - wallOff(Zf, H0) + .6;
  const water = (q, sp, al) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: time, m: { value: T.fall }, k: { value: v(...q) }, sp: { value: sp }, al: { value: al }, fc: fogU.c, fd: fogU.d }, vertexShader: 'varying vec2 u;varying float d;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float t,sp,al,fd;uniform vec3 k,fc;uniform sampler2D m;varying vec2 u;varying float d;void main(){float y=pow(u.y,.62);float a=texture2D(m,vec2(u.x*k.x+k.z,y*k.y+t*sp)).r,b=texture2D(m,vec2(u.x*k.x*2.1+.3,y*k.y*1.7+t*sp*1.35)).r;float e=smoothstep(0.,.22,u.x+(a-.5)*.2)*smoothstep(1.,.78,u.x+(b-.5)*.2);float q=clamp(a*.75+b*.55-.18+u.y*.12,0.,1.);vec3 c=mix(vec3(.55,.66,.66),vec3(1.4,1.48,1.45),q*q);float f=1.-exp(-fd*fd*d*d);gl_FragColor=vec4(mix(c,fc,f),clamp(q*1.6+.6,0.,1.)*e*al*smoothstep(1.5,6.,d));}' });
  const sheet = (a, b, du, seg) => { const n = 10, P = [], U = [], I = []; for (let j = 0; j <= seg; j++) { const t = j / seg, h = mix(H0, -105, t), o = (H0 - h) / (H0 + 105); for (let i = 0; i <= n; i++) { const p = pos(mix(a, b, i / n) + (i / n - .5) * o * 6, mix(u0 + du * .3, 10.5 + du, Math.pow(o, .3)) + ns(i * .9, 3) * .5).setY(base(Zf) + h); P.push(p.x, p.y, p.z); U.push(i / n, t); if (j < seg && i < n) { const q = j * (n + 1) + i; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); return q; };
  [[[.6, 6.5, 0], .95, .95, 0, Zf - 14, Zf + 14], [[.45, 5, .4], .85, .8, 1.1, Zf - 17, Zf + 17], [[.8, 8, .7], .6, .45, 2.2, Zf - 21, Zf + 21]].forEach(([q, sp, al, du, a, b], i) => { add(Gf, sheet(a, b, du, 40), water(q, -sp, al), { rec: false }).renderOrder = 3 + i; });
  const mists = []; for (let i = 0; i < 40; i++) mists.push([pos(rr(Zf - 30, Zf + 30), rr(right(Zf) + 2, 16), rr(-6, 5)), rr(4, 10), rr(.1, .25)]); for (let i = 0; i < 30; i++) mists.push([pos(rr(Zf - 50, Zf + 50), rr(12, 50), rr(-105, -70)), rr(20, 40), rr(.25, .5)]);
  bill(Gf, mists, 0, [.8, .87, .86]);
  // 골짜기 건너 멀리 밀림 산
  { const c = pos(Zf, 0), mx = new THREE.PlaneGeometry(3800, 3800, 140, 140).rotateX(-Math.PI / 2), a = mx.attributes.position, uv = mx.attributes.uv, col = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), d = Math.hypot(x, z), w = .75 + fbm(x * .004 + 9, z * .004, 3) * .45; a.setY(i, fbm(x * .0025 + 3, z * .0025, 5) * mix(15, 230, ss(450, 1100, d)) + 170 * ss(500, 1300, d)); uv.setXY(i, x / 170, z / 170); col.set([w * .66, w * .74, w * .58], i * 3); }
    mx.setAttribute('color', new THREE.BufferAttribute(col, 3)); mx.computeVertexNormals();
    const m = add(Gf, mx, new THREE.MeshStandardMaterial({ map: T.jungle_c, normalMap: T.jungle_n, normalScale: new THREE.Vector2(1.3, 1.3), vertexColors: true, roughness: 1, envMapIntensity: .4 }), { rec: false }); m.position.set(c.x, base(Zf) - 112, c.z); m.updateMatrix(); }
  tick();
  return { vis };
}
