// 세 고개: 눈 산 → 굴 → 폭포 절벽 → 굴 → 밤 도시. 밤 도시는 town.js
import * as THREE from 'three';
import * as K from '../../track.js';
import { v, fogU } from '../../kit.js';
import { sunAt, AIR, airOf } from '../../look.js';
import { makeTown } from '../../town.js';
const { mix, ss, clamp, ns, fbm, Z, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const ZZ = { t1: 880, t1e: 964, t2: 1700, t2e: 1784, crack: 1236, cracke: 1304, fall: 1345 };
export const def = {
  id: 'classic', L: 2720, finish: 2600, sun: sunAt(-25, 36), Z: ZZ,
  turn: [[250, 0], [300, .63], [355, -.63], [540, 0], [590, -.68], [645, .68], [800, 0], [880, -.22], [964, -.95], [1030, 0], [1080, -.6], [1135, .72], [1182, -.63], [1236, .45], [1304, .08], [1400, .21], [1450, -.75], [1508, .9], [1566, -.83], [1625, .6], [1700, 0], [1784, -.95], [1850, 0], [1905, .95], [1955, -.95], [2030, .9], [2085, -.95], [2150, .95], [2215, -.9], [2300, .95], [2350, -.68], [2420, .38], [9999, 0]],
  grade: [[22, -.03], [60, -.36], [160, -.27], [300, -.3], [420, -.26], [560, -.3], [680, -.26], [790, -.31], [880, -.17], [964, -.16], [1100, -.23], [1236, -.27], [1304, -.3], [1440, -.31], [1560, -.22], [1700, -.2], [1784, -.12], [1900, -.15], [2000, -.12], [2110, -.17], [2230, -.12], [2262, -.36], [2400, -.12], [2560, -.1], [9999, -.015]],
  wl: [[860, 8.5], [964, 3.3], [1236, 2.5], [1304, 1.55], [1430, 2.5], [1700, 2.6], [1784, 3.1], [2520, 3], [9999, 4.6]],
  wr: [[860, 8.5], [964, 3.3], [1236, 3], [1304, 1.55], [1430, 3.1], [1700, 3], [1784, 3.1], [2520, 3], [9999, 4.6]],
  ramps: [{ s: 178, len: 22, h: 4.6, w: 3.6, u: 0 }, { s: 425, len: 26, h: 6.6, w: 3.6, u: 0 }, { s: 690, len: 30, h: 8.8, w: 4.2, u: 0 }],
  ledges: [[1092, 11, 1.25], [1392, 12, 1.6], [1512, 11, 1.3]], humps: [[1938, 9, 1.0], [2122, 10, 1.25], [2392, 10, 1.1]],
  bump(s, u) {
    let y = 0;
    if (s < ZZ.t1e) { const k = 1 - ss(ZZ.t1 - 30, ZZ.t1, s); y += k * (fbm(s * .06, u * .12, 2) * .25); }
    if (s > ZZ.t1e - 20 && s < ZZ.t2 + 20) { const k = ss(ZZ.t1e - 20, ZZ.t1e + 10, s) * (1 - ss(ZZ.t2 - 10, ZZ.t2 + 20, s)); y += k * (-.045 * u + fbm(s * .13, u * .3, 3) * .34 - .12); }
    if (s > 2236 && s < 2258) { const t = (s - 2236) / 2; y += (.5 - (t - Math.floor(t))) * .34; } // 낮은 계단
    return y;
  },
  open: s => s > ZZ.t1e + 8 && s < ZZ.t2 - 12 && !(s > ZZ.crack - 6 && s < ZZ.cracke + 4),
  // 구간마다 하늘과 빛, 바닥. blend는 다음 구간으로 넘어가는 자리(굴 안)
  parts: [
    { to: 920, blend: [ZZ.t1 + 22, ZZ.t1e - 26], free: 1, dust: [.92, .95, 1], da: .55, rate: 46, bob: .55, snd: 0,
      look: { top: C(.006, .075, .32), mid: C(.05, .25, .68), hor: C(.42, .66, .92), fog: C(.45, .64, .9), fd: .00021, hs: C(.42, .62, 1), hg: C(.75, .82, .95), hi: 1.25, sun: C(1, .95, .86), si: 3.5, dir: v(.72, .5, -.28), cloud: .0, star: 0, ex: 1.0, env: .9, fs: .8 } },
    { to: 1740, blend: [ZZ.t2 + 22, ZZ.t2e - 26], dust: [.62, .40, .26], da: .34, rate: 22, bob: 1, snd: 1, amb: .12,
      look: { top: C(.07, .2, .48), mid: C(.3, .48, .72), hor: C(.72, .8, .86), fog: C(.50, .56, .58), fd: .00042, fh: .0015, hs: C(.66, .78, .95), hg: C(.55, .34, .22), hi: 1.15, sun: C(1, .83, .62), si: 3.0, dir: v(.55, .7, .25), cloud: .75, star: 0, ex: .74, env: .7 } },
    { night: 1, dust: [.5, .16, .05], da: .12, rate: 22, bob: 1.15, snd: 2,
      look: { top: C(.002, .006, .034), mid: C(.006, .017, .085), hor: C(.026, .05, .15), fog: C(.013, .024, .075), fd: .0010, hs: C(.09, .2, .5), hg: C(.24, .13, .05), hi: .7, sun: C(.45, .6, 1), si: .5, dir: v(.35, .62, .7), cloud: .45, star: 1, ex: 1.12, env: 1 } }],
  tunnels: [[ZZ.t1, ZZ.t1e], [ZZ.t2, ZZ.t2e]],
  dark: s => ss(ZZ.crack - 2, ZZ.crack + 10, s) * (1 - ss(ZZ.cracke - 8, ZZ.cracke + 3, s)) * .75,
  dn: s => ss(ZZ.t1e, ZZ.t1e + 50, s) * (1 - ss(ZZ.t2 - 50, ZZ.t2, s)),
  water: s => Math.exp(-(((s - ZZ.fall) / 30) ** 2)) * (s > ZZ.cracke ? 1 : .2),
  warm: [700, 870, 915, 1000, 1250, 1340, 1690, 1737, 1745, 1800, 1900, 2240, 2560],
};

export async function build(k, scene, tick) {
  await k.need('snow_c snow_n trail_n alps_n cliff_c cliff_n wood_c wood_n fall cobble_c cobble_n plaster_c stucco_n slate_c slate_n hill_c hill_n wall_c wall_n leaf0 leaf2');
  const alps = await fetch('a/alps.bin').then(r => r.arrayBuffer()).then(b => new Uint16Array(b));
  const G = [0, 1, 2].map(() => { const g = new THREE.Group(); scene.add(g); return g; }), Tn = [0, 1].map(() => { const g = new THREE.Group(); scene.add(g); return g; });
  const R = K.rnd(77), rr = (a, b) => a + (b - a) * R();
  await snowHill(k, G[0], alps, rr, R); tick(); cliff(k, G[1], rr, R); tick(); await makeTown(k, G[2]); tick();
  k.bore(Tn[0], Z.t1 - 2, Z.t1e, [.9, 1, 1.2], [1.7, 1.0, .66]); k.bore(Tn[1], Z.t2 - 2, Z.t2e, [1.3, .8, .5], [2.2, .85, .28]);
  // 언제 보이나: [묶음, 여기부터, 여기까지]
  return { vis: [[G[0], -1e9, Z.t1 + 46], [Tn[0], Z.t1 - 420, Z.t1e + 12], [G[1], Z.t1 + 26, 1744], [Tn[1], Z.t2 - 300, Z.t2e + 12], [G[2], 1738, 1e9]] };
}

async function snowHill(k, g, alps, rr, R) {
  const { T, add, tri, flat, ribbon, Pile, frameAt, along, people, card, boulders, trees, portal } = k;
  const snow = flat({ c: T.snow_c, n: T.trail_n, rep: new THREE.Vector2(1 / 3.4, 1 / 3.4), bump: .75, rough: .78, env: .5, spark: 1.4 }), us = [];
  for (const a of [0, 2, 4, 5.5, 7, 8.2, 9.2, 10.3, 12, 15, 20, 27, 36, 48, 64, 84, 110, 145]) { us.push(a); if (a) us.unshift(-a); }
  const prof = (s, u) => { const a = Math.max(0, Math.abs(u) - 8.4); let y = ground(s, u) - K.rampAt(s, u); if (a > 0) y += .95 * ss(0, 2.2, a) * (1 + .5 * ns(s * .2, u)) - Math.max(0, a - 2) * .06 + fbm(s * .03, u * .035 + 4, 4) * 15 * ss(2, 40, a) + (u < 0 ? 9 * ss(4, 34, a) : -5 * ss(6, 40, a)) - Math.pow(Math.max(a - 30, 0), 1.3) * .2; return y; };
  ribbon(g, snow, 0, Z.t1 + 6, 1.6, us.length, (s, j) => { const u = us[j], e = Math.abs(u) > 8.4 ? 1 : .93, w = Math.abs(u) <= 8.4 && s > 24 ? ss(1.7, .2, Math.abs(s % 14 - 7)) * .8 : 0; return [u, prof(s, u), mix(.86 * e, .16, w), mix(.885 * e, .42, w), mix(.93 * e, .88, w)]; });
  for (const r of K.RAMPS) { // 점프대
    const m = 12, dye = [.12, .38, .85], bright = [.9, .915, .95];
    ribbon(g, snow, r.s - r.len, r.s, 1, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, c = s > r.s - 1.2 || Math.abs(q) > .9 ? dye : bright; return [u * .998, ground(s, u * .996) + .02, ...c]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(g, snow, r.s - r.len, r.s, 1, 5, (s, j) => { const t = K.rampAt(s, r.u); return [r.u + sd * (r.w + (4 - j) / 4 * .5), ground(s, r.u + r.w * sd * 1.3) - .2 + (t + .22) * j / 4, .88, .91, .97, j * 1.4 * t / 5, s]; }, { cast: 1, flip: sd > 0 });
    const p = new Pile(), y0 = ground(r.s + .1, 0) - .3, y1 = ground(r.s, 0) + .02, q = (u, y) => pos(r.s, u).setY(y); for (let i = 0; i < 6; i++) { const a = r.u - r.w + i / 3 * r.w, b = a + r.w / 3; p.quad(q(b, y0), q(a, y0), q(a, y1), q(b, y1), [.8, .85, .95], [0, 0, 1, 0, 1, 2, 0, 2]); } add(g, p.geo(), snow, { cast: 1 });
  }
  { // 멀리 선 산
    const S = 7200, n = 360, mg = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), a = mg.attributes.position, uv = mg.attributes.uv, mid = pos(430, 0);
    const H = (x, z) => { x = (x / 3000 % 1 + 1) % 1 * 256; z = (z / 3000 % 1 + 1) % 1 * 256; const i = x | 0, j = z | 0, f = x - i, e = z - j, q = (a, b) => alps[(b & 255) * 256 + (a & 255)] / 65535; return mix(mix(q(i, j), q(i + 1, j), f), mix(q(i, j + 1), q(i + 1, j + 1), f), e); };
    for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), d = Math.hypot(x, z * .85); a.setY(i, mid.y - 330 + H(x, z) * (110 + 640 * ss(420, 1900, d)) - 140 * (1 - ss(150, 700, d))); uv.setXY(i, x / 3000, -z / 3000); } mg.computeVertexNormals();
    const am = new THREE.MeshStandardMaterial({ map: T.rock_c, normalMap: T.alps_n, normalScale: new THREE.Vector2(1.1, 1.1), roughness: .95, envMapIntensity: .5 });
    // 가파른 곳은 바위가 드러나고 눈은 눕는 곳에만 쌓인다
    am.customProgramCacheKey = () => 'alps'; am.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', '').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 r1=texture2D(map,vMapUv*vec2(37.,23.)).rgb,r2=texture2D(map,vMapUv.yx*7.3+.2).rgb;float q=dot(r1+r2,vec3(.333))*1.26,ny=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz),sn=smoothstep(.3,.52,ny+(q-1.)*.5);diffuseColor.rgb=mix(r1*r2*vec3(1.1,1.02,1.)+.02,vec3(.8,.84,.9),sn);}`); };
    const m = add(g, mg, am, { rec: false }); m.position.set(mid.x, 0, mid.z); m.updateMatrix();
  }
  const poles = [], nets = new Pile(), crowd = [];
  for (let s = 24; s < Z.t1 - 12; s += 8) for (const e of [-1, 1]) poles.push({ s, p: pos(s, e * 9.1).setY(prof(s, e * 9.1) + .9), rz: rr(-.05, .05), c: (s / 8 | 0) % 2 ? [.95, .16, .05] : [.04, .22, .8] });
  along(g, new THREE.CylinderGeometry(.035, .035, 2.1, 6), new THREE.MeshStandardMaterial({ roughness: .5 }), poles, { cast: 1 });
  for (const r of [{ s: 40, len: 30 }, ...K.RAMPS]) for (const e of [-1, 1]) for (let s = r.s - r.len - 14; s < r.s + 20; s += 2.5) {
    const u = e * 11.4, q = (s, h) => pos(s, u).setY(prof(s, u) + h), c = (s / 10 | 0) % 2 ? [.92, .25, .04] : [.03, .2, .62]; nets.quad(q(s, 0), q(s + 2.5, 0), q(s + 2.5, 1.05), q(s, 1.05), c);
    for (let i = 0; i < 4; i++) if (R() < .8) { const U = e * rr(12, 14.5), S = s + rr(0, 2.5); crowd.push({ s: S, p: pos(S, U).setY(prof(S, U) + 1.25), ry: -K.head(S) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); }
  }
  for (const q of poles) if ((q.s / 8 | 0) % 2) { const e = Math.sign(q.p.clone().sub(pos(q.s, 0)).dot(K.dirR(q.s))), a = (u, h) => pos(q.s, e * u).setY(q.p.y + h); nets.quad(a(9.1, .1), a(7.9, .02), a(7.9, .85), a(9.1, .95), [.95, .2, .03]); } add(g, nets.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), { cast: 1 }); people(g, crowd, card(T.crowd));
  const st = [], wood = [], capRock = tri({ c: T.rock_c, n: T.rock_n, k: .2, bump: 1.2, cap: [.8, .84, .9, .6] });
  for (let i = 0; i < 120; i++) { const s = rr(10, 860), u = (R() < .5 ? -1 : 1) * rr(17, 70), q = rr(.8, 3.6); st.push({ s, p: pos(s, u).setY(prof(s, u) - q * .25), k: q, c: [.5, .47, .46] }); } boulders(g, st, capRock);
  // 눈 쌓인 전나무: 무리 지어 서고 길에서 멀수록 빽빽하다. 리프트 줄 밑은 비워 둔다
  for (let i = 0; i < 620; i++) { const s = rr(-30, 872), a = 15 + Math.pow(R(), .8) * 100, u = (R() < .5 ? -1 : 1) * a; if (Math.abs(u - 27) < 6.5 || R() > ss(-.35, .5, ns(s * .021 + 3, u * .03)) * ss(8, 40, a) + .06) continue; const h = rr(5, 13) * mix(.6, 1, ss(14, 40, a)); wood.push({ s: Math.max(0, s), p: pos(Math.max(0, s), u).setY(prof(Math.max(0, s), u) - .15), h, c: [2.3, 2.5, 3.1] }); } await trees(g, 'fir', wood);
  const lift = new Pile(), grey = [.25, .28, .3], at = s => frameAt(s, 27, 13.4, 1); // 리프트
  for (let s = 30; s < 840; s += 90) { const F = at(s); lift.tube(pos(s, 27).setY(prof(s, 27) - 2), F.P(0, .1, 0), .32, .24, grey); lift.box(F, -.2, .2, 0, .3, -2.6, 2.6, grey); for (const e of [-2.4, 2.4]) lift.tube(F.P(0, .2, e), at(Math.min(840, s + 90)).P(0, .2, e), .035, .035, [.05, .05, .06], 4); for (let j = 12; j < 90; j += 26) { const f = at(s + j); for (const e of [-2.4, 2.4]) { lift.tube(f.P(0, .1, e), f.P(0, -2.4, e), .03, .03, [.1, .1, .1], 4); lift.box(f, -.7, .7, -2.5, -2.4, e - .3, e + .3, [.5, .1, .05]); lift.box(f, -.7, .7, -2.5, -1.7, e + .25, e + .3, [.5, .1, .05]); } } }
  add(g, lift.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .4 }));
  const gate = new Pile(), F = frameAt(16, 0, 0, 1), y = ground(16, 0) - base(16); for (const e of [-1, 1]) gate.box(F, -.35, .35, y - 1, y + 4.6, e * 7 - .35, e * 7 + .35, [.04, .05, .07]); gate.box(F, -.4, .4, y + 4.1, y + 5.2, -7.4, 7.4, [.85, .2, .03]); for (let i = 0; i < 26; i++) for (let j = 0; j < 2; j++) { const z = -6.5 + i * .5, c = (i + j) % 2 ? [.9, .9, .9] : [.02, .02, .025]; gate.box(F, -.43, .43, y + 4.15 + j * .5, y + 4.65 + j * .5, z, z + .5, c); } for (const e of [-1, 1]) for (let j = 0; j < 4; j++) gate.box(F, -.37, .37, y + .4 + j, y + .75 + j, e * 7 - .37, e * 7 + .37, [.85, .2, .03]); add(g, gate.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), { cast: 1 });
  portal(g, Z.t1 - 2, (h, q) => h > .12 + .2 * ns(h * 9, q * 2.3) ? [2.2, 2.3, 2.5] : [.75, .74, .78], 9);
}

function cliff(k, g, rr, R) {
  const { T, add, tri, ribbon, boulders, bushes, verge, portal, bill, time } = k, mists = [], rock2 = tri({ c: T.cliff_c, n: T.cliff_n, k: .085, bump: 1.4, side: THREE.DoubleSide }), rock = tri({ c: T.cliff_c, n: T.cliff_n, k: .3, bump: 1.2 });
  const A = 30, B = 15, D = 22, s0 = Z.t1e - 4, s1 = Z.t2 + 2, fallK = s => Math.exp(-(((s - Z.fall) / 26) ** 2)), dark = s => ss(Z.crack - 3, Z.crack + 5, s) * (1 - ss(Z.cracke - 9, Z.cracke + 1, s));
  const red = (s, h) => { // 붉은 사암: 지층 띠, 검은 물때, 이끼
    const st = ns(h * .33 + fbm(s * .02, h * .05, 2) * 3, 1) * .5 + .5, vs = ss(.15, .75, ns(s * .22, h * .012 + 7)) * ss(6, 30, h) * .75, m = ss(.12, .42, fbm(s * .07 + 20, h * .12, 3)) * (h < 26 ? 1 : .35) * .75, q = (1 - fallK(s) * .35) * (1 - dark(s) * mix(.93, .25, ss(12, 34, h))) * mix(.5, 1, ss(-.5, 4, h));
    return [0, 1, 2].map(i => mix(mix(mix([.92, .6, .44][i], [1.2, .9, .72][i], st), [.42, .34, .3][i], vs), [.34, .4, .17][i], m) * q);
  };
  const wall = (s, h) => { const w = ss(10, 70, h), c = ss(Z.crack - 3 - w * 75, Z.crack + 5 + w * 10, s) * (1 - ss(Z.cracke - 9, Z.cracke + 1, s)); let o = .35 + ss(.5, 5, h) * (2.2 + fbm(s * .035, h * .03, 4) * 9 + Math.abs(ns(h * .28, s * .015)) * 2.1 - 1.5 * ss(8, 40, h) + ns(s * .4, h * .5) * .5) + h * .035 + Math.pow(Math.max(0, h - 62), 1.6) * .07 * (1.2 + ns(s * .05, 5)) + (ss(5, 16, h) * 9 + Math.max(0, h - 8) * .5) * (1 - Math.exp(-(((s + fbm(h * .045, s * .02 + 3, 3) * 70 - Z.fall) / 88) ** 2))); return mix(Math.max(o, .25 - 1.1 * ss(3, 9, h)), .25 + fbm(s * .2, h * .2, 3) * .35 - ss(5, 15, h) * .35, c) + fallK(s) * ss(2, 25, h) * 3; };
  const edge = s => right(s) + .75 + ns(s * .31, 3) * .28 + ns(s * 1.3, 9) * .12;
  const bed = tri({ c: T.sand_c, n: T.sand_n, k: .3, bump: 1.5, hue: .9 }), face = (s, j) => {
    if (j < A) { const h = 100 * Math.pow((A - 1 - j) / (A - 1), 1.75), l = left(s); return [l - wall(s, h), ground(s, l - .3) + h * (1 + .5 * ss(10, 90, h) * fbm(s * .028, 7, 4)) - (h < .1 ? .1 : 0), ...red(s, h)]; }
    if (j < A + B) { const t = (j - A + .5) / B, u = mix(left(s) - .3, edge(s), t), q = (1 - .9 * dark(s)) * (1 - .5 * fallK(s)) * (1 + .18 * Math.exp(-(((u + .1) / 1.1) ** 2))), n = fbm(s * .3, u * .6, 2) * .22; return [u, ground(s, u) - (t > .96 ? .12 : 0), (1.36 + n) * q, (1.34 + n) * q, (1.42 + n) * q]; }
    const t = (j - A - B + 1) / D, h = -175 * Math.pow(t, 1.9), o = 1.2 * ss(0, -3, h) + fbm(s * .05 + 9, h * .04, 4) * Math.min(14, -h * .28) + Math.abs(ns(h * .22, s * .02)) * Math.min(3, -h * .2) - h * .13; return [edge(s) + Math.max(.04, o), base(s) + h - .25, ...red(s, 30 - h)];
  };
  const seam = (s, r) => [r[0], r[1], ...red(s, 1)]; // 벽과 바닥이 만나는 줄은 벽 색으로
  ribbon(g, rock2, s0, s1, 1.5, A + 1, (s, j) => j === A ? seam(s, face(s, j)) : face(s, j)); ribbon(g, bed, s0, s1, 1.5, B + 1, (s, j) => face(s, A + j)); ribbon(g, rock2, s0, s1, 1.5, D + 1, (s, j) => j ? face(s, A + B - 1 + j) : seam(s, face(s, A + B - 1)));
  const Hc = s => 15 * ss(Z.crack - 5, Z.crack + 4, s) * (1 - ss(Z.cracke - 4, Z.cracke + 3, s)); // 바위 틈 오른쪽
  ribbon(g, rock2, Z.crack - 6, Z.cracke + 4, .8, 26, (s, j) => { const H = Hc(s), r = right(s); if (j < 13) { const h = H * j / 12; return [r + .3 + fbm(s * .23 + 5, h * .22, 3) * .5 - ss(3, 13, h) * .95 + (1 - ss(0, 6, H)) * .8, ground(s, r) + h - .25, ...red(s, h).map(x => x * (.85 + h * .045))]; } const t = (j - 12) / 13, w = H / 15; return [mix(r + .3 + (t * 10 + fbm(s * .1, t * 4, 3) * 1.6) * w, edge(s) + .5, ss(.55, 1, t)), ground(s, r) - .25 + H * Math.cos(Math.min(1, t * 1.5) * 1.5) * (1 + .15 * ns(s * .2, t * 5)) - t * t * (2 + 14 * w), ...red(s, 12).map((x, i) => Math.max(x, [.8, .55, .4][i]) * mix(1, .6, t))]; });
  const st = [], bu = [], out = s => s > Z.crack - 10 && s < Z.cracke + 3;
  for (let i = 0; i < 330; i++) { const s = rr(s0 + 12, s1 - 14); if (out(s)) continue; const e = R() < .5, q = e ? rr(.12, .34) : rr(.16, .7), u = e ? edge(s) - q * rr(.5, 1.1) : left(s) - rr(.1, .4) - q * .3; st.push({ s, p: pos(s, u).setY(ground(s, u) + q * .14), k: q, c: red(s, 20).map(x => x * .95) }); }
  // 벼랑 옆으로 솟은 바위 기둥: 아래 절벽에서부터 이어져 올라온다
  for (const [s, q, h] of [[1062, 2.2, .3], [1140, 1.8, -.4], [1205, 4.6, 1.6], [1420, 3, .8], [1478, 2.8, -.6], [1545, 3.4, .5], [1602, 2.4, -.2]]) st.push({ s, p: pos(s, edge(s) + q * .62).setY(base(s) + h - q * 4.4), k: q, sy: q * 4.6, rx: 0, rz: 0, c: red(s, 14) });
  boulders(g, st, rock);
  for (let i = 0; i < 560; i++) { const s = rr(s0 + 8, s1 - 12); if (s > Z.crack - 4 && s < Z.cracke + 2) continue; const e = R() < .5, hi = !e && R() < .3 ? rr(5, 15) : 0, u = e ? edge(s) - rr(.02, .35) : left(s) - (hi ? wall(s, hi) + .1 : rr(.2, .6)), q = hi ? rr(.9, 1.9) : rr(.35, .95), w = 1 - .4 * fallK(s), dry = R() < .55 * (1 - fallK(s)); bu.push({ s, p: pos(s, u).setY(hi ? ground(s, left(s)) + hi - .15 : ground(s, u)), ry: rr(0, 6), k: q, q: hi ? [0, 1, 2][R() * 3 | 0] : [3, 3, 1, 0][R() * 4 | 0], c: dry ? [1.3 * w, 1.1 * w, .85 * w] : [1.05 * w, 1.1 * w, .8 * w] }); }
  bushes(g, bu); verge(g, s0 + 4, s1 - 6, { L: s => left(s) - .15, R: edge, n: 7, c: [1.05, .8, .62], w: .6, cut: 1, skip: s => s > Z.crack - 4 && s < Z.cracke + 2 });
  // 폭포: 절벽 꼭대기에서 길 앞으로 휘어 떨어지는 물. 길은 그 뒤를 지난다
  const water = (q, sp, al) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: time, m: { value: T.fall }, k: { value: v(...q) }, sp: { value: sp }, al: { value: al }, ...airOf(fogU) }, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: AIR + 'uniform float t,sp,al,fd;uniform vec3 k,fc;uniform sampler2D m;varying vec2 u;varying vec3 w;void main(){float y=pow(u.y,.62);float a=texture2D(m,vec2(u.x*k.x+k.z,y*k.y+t*sp)).r,b=texture2D(m,vec2(u.x*k.x*2.1+.3,y*k.y*1.7+t*sp*1.35)).r;float e=smoothstep(0.,.22,u.x+(a-.5)*.2)*smoothstep(1.,.78,u.x+(b-.5)*.2);float q=clamp(a*.75+b*.55-.18+u.y*.12,0.,1.);vec3 c=mix(vec3(.60,.68,.76),vec3(1.5,1.55,1.6),q*q);gl_FragColor=vec4(airMix(c,w,fc,fd),clamp(q*1.6+.6,0.,1.)*e*al);}' });
  const sheet = (a, b, du, seg) => { const n = 10, P = [], U = [], I = []; for (let j = 0; j <= seg; j++) { const t = j / seg, h = mix(99, -172, t), o = (99 - h) / 99; for (let i = 0; i <= n; i++) { const p = pos(mix(a, b, i / n) + (i / n - .5) * o * 5, mix(left(Z.fall) - wall(Z.fall, 92) + .6 + du * .4, 6.4 + du, Math.pow(o, .55)) + ns(i * .9, 3) * .6).setY(base(Z.fall) + h); P.push(p.x, p.y, p.z); U.push(i / n, t); if (j < seg && i < n) { const q = j * (n + 1) + i; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); return q; };
  [[[.6, 6.5, 0], .95, .98, 0, 1325, 1366], [[.45, 5, .4], .85, .85, 1.1, 1322, 1369], [[.8, 8, .7], .6, .5, 2.4, 1316, 1375]].forEach(([q, sp, al, du, a, b], i) => { add(g, sheet(a, b, du, 40), water(q, -sp, al), { rec: false }).renderOrder = 3 + i; });
  for (let i = 0; i < 70; i++) mists.push([pos(rr(1318, 1385), rr(8, 17), i < 40 ? rr(-14, 4) : rr(-60, 60)), rr(4, 11), rr(.12, .3)]); for (let i = 0; i < 46; i++) mists.push([pos(rr(1300, 1395), rr(8, 40), rr(-176, -120)), rr(22, 46), rr(.3, .6)]);
  bill(g, mists, 0, [.82, .88, .94]);
  // 골짜기 밀림과 건너편 탁자 산
  const c = pos(1330, 170), mx = new THREE.PlaneGeometry(5200, 5200, 150, 150).rotateX(-Math.PI / 2), a = mx.attributes.position, uv = mx.attributes.uv, col = new Float32Array(a.count * 3), y0 = base(1400) - 200;
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), d = Math.hypot(x, z), w = .8 + fbm(x * .004 + 9, z * .004, 3) * .9; a.setY(i, fbm(x * .0022, z * .0022, 5) * mix(60, 150, ss(200, 1600, d)) - 15); uv.setXY(i, x / 210, z / 210); col.set([w * .8, w * .72, w * .5], i * 3); } mx.setAttribute('color', new THREE.BufferAttribute(col, 3)); mx.computeVertexNormals();
  const wood = { c: T.wood_c, n: T.wood_n }, jm = add(g, mx, tri({ c: T.cliff_c, n: T.cliff_n, k: .02, bump: 1.7, top: { ...wood, k: 1 / 85, tint: [.95, 1.05, .8] } }), { rec: false }); jm.position.set(c.x, y0, c.z); jm.updateMatrix();
  const away = pos(1500, 0).sub(pos(1000, 0)).setY(0).normalize(), sd = v(-away.z, 0, away.x), big = tri({ c: T.cliff_c, n: T.cliff_n, k: .008, bump: 1.3, top: { ...wood, k: 1 / 85, tint: [.95, 1.05, .8] } });
  for (const [f, r, w, h] of [[900, 500, 260, 330], [1500, 150, 420, 420], [1250, 1000, 330, 360], [300, 1300, 420, 380], [1900, 1300, 500, 470], [-500, 1500, 480, 420]]) { // 탁자 산
    const o = c.clone().addScaledVector(away, f).addScaledVector(sd, r).setY(y0 - 25), n = 72, m = 18, P = [], C = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, t = j / m, q = 1 + fbm(Math.cos(a) * 2.2 + w, Math.sin(a) * 2.2, 4) * .75, cap = j > m - 3, y = cap ? h + (j - m + 2) * 4 : h * Math.pow(t / ((m - 3) / m), .9), talus = Math.pow(1 - Math.min(1, t * 1.15), 2.2) * .75, x = w * q * (cap ? [1, .6, 0][j - m + 2] : 1 + talus + Math.abs(ns(t * 9, w)) * .035 + fbm(Math.cos(a) * 9, Math.sin(a) * 9 + t * 2, 3) * .07), s = ns(t * 14, w) * .5 + .5; P.push(o.x + Math.cos(a) * x, o.y + y, o.z + Math.sin(a) * x); C.push(...(cap || talus > .22 ? [.42, .62, .2] : [mix(.9, 1.2, s), mix(.6, .92, s), mix(.44, .74, s)])); if (j < m && i < n) { const q = j * (n + 1) + i; I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); b.setIndex(I); b.computeVertexNormals(); add(g, b, big, { rec: false });
  }
  portal(g, Z.t2 - 2, (h, q) => red(Z.t2 + q * 9, 8 + h * 45), 9, { mat: rock2, down: 170 });
}
