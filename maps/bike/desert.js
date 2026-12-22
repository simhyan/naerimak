// 사막 협곡: 노을빛 붉은 바위 협곡. 흰 바위 능선 → 떨어져 붉은 흙길 → 협곡 가장자리 → 마른 개울 바닥 → 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v } from '../../kit.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const VY = -760; // 협곡 바닥 높이
const OPEN = [[60, 470], [1360, 1880]]; // 오른쪽 낭떠러지
const RIDGE = [[60, 470, 1], [1360, 1880, .55]]; // 왼쪽도 낮게 꺼진 능선
const SLICK = [[0, 500], [1480, 1590], [2040, 2110]]; // 흰 바위 길
const win = (L, s, e = 7) => { let k = 0; for (const [a, b, w = 1] of L) k = Math.max(k, w * ss(a - e, a + e, s) * (1 - ss(b - e, b + e, s))); return k; };
const oR = s => win(OPEN, s), lwk = s => win(RIDGE, s, 55), oF = s => win(OPEN, s, 45), slk = s => win(SLICK, s, 14);
export const def = {
  id: 'desert', L: 2600, finish: 2480, Z: {},
  turn: [[40, 0], [110, .48], [180, -.56], [260, .48], [340, -.4], [420, .32], [500, 0], [560, .95], [600, -.95], [650, .88], [700, -.8], [760, .56], [830, 0], [900, -.72], [960, .8], [1020, -.64], [1090, .56], [1160, 0], [1240, .95], [1290, -.48], [1360, 0], [1450, .4], [1560, -.48], [1680, .45], [1800, -.4], [1890, 0], [1960, .88], [2030, -.88], [2100, .8], [2170, -.72], [2250, .48], [2330, 0], [9999, 0]],
  grade: [[25, -.03], [60, -.3], [480, -.22], [1350, -.18], [1900, -.15], [2350, -.12], [2440, -.08], [9999, -.015]],
  wl: [[60, 8], [150, 3.2], [480, 2.5], [1350, 2.2], [1900, 2.4], [2350, 3.2], [2440, 4], [9999, 4.8]],
  wr: [[60, 8], [150, 3.2], [480, 2.5], [1350, 2.2], [1900, 2.4], [2350, 3.2], [2440, 4], [9999, 4.8]],
  ramps: [{ s: 492, len: 22, h: 3.8, w: 2.4, u: 0 }, { s: 826, len: 22, h: 4.2, w: 2.3, u: 0 }, { s: 1156, len: 24, h: 4.6, w: 2.3, u: 0 }, { s: 1884, len: 24, h: 5, w: 2.4, u: 0 }, { s: 2326, len: 24, h: 5, w: 2.6, u: 0 }],
  humps: [[150, 8, .9], [300, 9, 1.1], [1520, 9, 1], [2075, 8, .9]],
  bump(s, u) {
    const k = slk(s); let y = fbm(s * .07, u * .15, 2) * .22 * (1 - k * .7);
    y += (1 - k) * fbm(s * .25 + 4, u * .5, 2) * .08; // 흙길 자갈
    return y;
  },
  open: s => OPEN.some(([a, b]) => s > a + 3 && s < b - 3),
  parts: [
    { dust: [.72, .44, .28], da: .42, rate: 46, bob: 1, snd: 1,
      look: { top: C(.26, .4, .62), mid: C(.8, .58, .42), hor: C(1.2, .74, .44), fog: C(1.02, .62, .36), fd: .0003, hs: C(.78, .72, .66), hg: C(.62, .36, .22), hi: 1.35, sun: C(1, .8, .58), si: 3.4, dir: v(-.32, .38, -1), cloud: .15, star: 0, ex: .9, env: .7 } }],
  tunnels: [],
  dn: s => oR(s) * .9,
  warm: [20, 300, 500, 830, 1160, 1500, 1800, 2100, 2330, 2470],
};

export async function build(k, scene, tick) {
  const { T, add, tri, ribbon, Pile, frameAt, along, people, bushes, card, blob, bill } = k;
  const G = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); scene.add(g); return g; }); // 3: 늘 보임
  const R = K.rnd(4177), rr = (a, b) => a + (b - a) * R(), L = def.L, F = def.finish;
  const one2 = (g, geo, mat, l, o) => { if (!l.length) return; const m = k.inst(g, geo, mat, l.length, (d, i) => { const e = l[i]; d.position.copy(e.p); d.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0); d.scale.set(e.k, e.sy || e.k, e.k); return e.c; }, o); m.frustumCulled = true; m.computeBoundingSphere(); };
  const kav = new Float32Array(L + 2); { const c = []; for (let s = 0; s <= L + 1; s++) c.push(K.curv(s)); for (let s = 0; s <= L + 1; s++) { let a = 0, n = 0; for (let q = -60; q <= 60; q += 4) { a += c[clamp(s + q, 0, L + 1)]; n++; } kav[s] = a / n; } }
  const ext = (s, sd) => { const q = kav[clamp(Math.round(s), 0, L + 1)] * sd; return q > 0 ? clamp(.6 / q, 25, 700) : 700; }, far = (s, sd, A) => { const e = ext(s, sd); return e * Math.tanh(A / e); };
  // 왼쪽: 붉은 흙 언덕(위로 솟음) 또는 능선(아래로 꺼짐)
  const leftY = (s, A) => {
    const g0 = ground(s, left(s) - .7), w = lwk(s);
    const yW = Math.max(VY + 10, g0 + 1.1 * ss(0, 2.2, A) + 12 * ss(2, 45, A) * (1 + .6 * fbm(s * .008, 2.2, 2)) + fbm(s * .006, A * .007 + 3, 4) * 40 * ss(20, 160, A) + fbm(s * .02, A * .02 + 8, 3) * 5 * ss(4, 40, A) - Math.max(0, A - 80) * .4);
    const yR = Math.max(VY + 20, g0 - .3 * ss(0, 1.2, A) - Math.max(0, A - 1) * .6 + fbm(s * .02, A * .02 + 7, 3) * 10 * ss(4, 60, A));
    return mix(yW, yR, w);
  };
  const rightY = (s, A) => { const g0 = ground(s, right(s) + .7); return Math.max(VY + 5, g0 + .7 * ss(0, 1.5, A) + 1.8 * ss(2, 14, A) + fbm(s * .013 + 5, A * .015, 4) * 9 * ss(5, 60, A) - Math.max(0, A - 30) * .5); };
  // 색: 붉은 흙, 흰 사암 띠
  const RED = [.7, .38, .22], PALE = [1.22, 1.0, .86], DIRT = [.74, .44, .28];
  const band = (s, h) => ss(.25, .7, ns(h * .16 + fbm(s * .012, h * .02, 2) * 1.6, 5) * .5 + .5);
  const sand = (s, u, e) => { const n = fbm(s * .05, u * .05 + 2, 3), k = slk(s); return [0, 1, 2].map(i => mix(DIRT[i] + n * .07, PALE[i] + n * .05, k) * e); };
  const hill = (s, A, h, e) => { const n = fbm(s * .04, A * .04 + 1, 3), b = band(s, h) * ss(3, 20, Math.abs(h)); return [0, 1, 2].map(i => (mix(RED[i], PALE[i], b * .85) + n * .07) * e); };
  const rockC = (s, h, e = 1) => { const b = band(s, h), d = ss(.4, .8, fbm(s * .02 + 4, h * .03, 3)); return [0, 1, 2].map(i => mix(mix([.66, .34, .2][i], PALE[i], b), [.5, .25, .15][i], d * .4) * e); };
  const sandM = tri({ c: T.sand_c, n: T.sand_n, k: .22, bump: 1.2, hue: .7, rough: .95 }), cliffM = tri({ c: T.rock_c, n: T.rock_n, k: .05, bump: 1.5, hue: .7 }), boulder = tri({ c: T.rock_c, n: T.rock_n, k: .3, bump: 1.1, rough: 1, hue: .5 }); boulder.envMapIntensity = .25;
  const NL = 16, NM = 9, NR = 22;
  const sideL = (s, j) => { const t = (NL - 1 - j) / (NL - 1), A = far(s, -1, .8 + 330 * t * t + ss(.85, 1, t) * 350), l = left(s), y = mix(leftY(s, A), VY + 6, ss(.85, 1, t)), e = 1 - .2 * ss(20, 200, A); return [l - .7 - A, y, ...(A < 1.2 ? sand(s, l, e) : hill(s, A, y - base(s), e))]; };
  const road = (s, j) => { const q = j / (NM - 1), u = mix(left(s) - .7, right(s) + .7, q), m = Math.abs(q - .5) * 2, w = ss(.15, 0, Math.abs(Math.abs(u) - .5)) * .08; return [u, ground(s, u) - (m > .95 ? .06 : 0), ...sand(s, u, 1.02 + w - m * .08)]; };
  const sideR = (s, j) => {
    const t = j / (NR - 1), o = mix(oR(s), oF(s), ss(.02, .35, t)), r = right(s), g0 = ground(s, r + .7), Dc = Math.max(40, base(s) - VY);
    const h = -Dc * Math.pow(t, 1.45), Ac = -h * .22 + (j ? fbm(s * .05 + 9, h * .03, 4) * Math.min(16, -h * .25) + Math.abs(ns(h * .2, s * .02)) * Math.min(3, -h * .2) : 0) + ss(.8, 1, t) * 420, yc = g0 + h - (j ? .1 : 0);
    const Ab = 300 * t * t + ss(.85, 1, t) * 250, yb = mix(rightY(s, Ab), VY + 3, ss(.85, 1, t));
    const A = mix(Ab, Ac, o), y = mix(yb, yc, o);
    return [r + .7 + far(s, 1, A), y, ...(j ? mix3(hill(s, A, y - g0, 1), rockC(s, y - g0, 1 - .25 * ss(0, 200, -h)), o) : sand(s, r, .95))];
  };
  const mix3 = (a, b, k) => [0, 1, 2].map(i => mix(a[i], b[i], k));
  const big = (g, mat, s0, s1, ds, M, f, len = 240) => {
    const n = Math.ceil((s1 - s0) / ds) + 1, P = new Float32Array(n * M * 3), Cc = new Float32Array(n * M * 3), p = v(0, 0, 0);
    for (let i = 0; i < n; i++) { const s = Math.min(s1, s0 + i * ds); for (let j = 0; j < M; j++) { const r = f(s, j), q = i * M + j; pos(s, r[0], 0, p); P.set([p.x, r[1], p.z], q * 3); Cc.set([r[2], r[3], r[4]], q * 3); } }
    const idx = (a, b) => { const x = []; for (let i = a; i < b; i++) for (let j = 0; j < M - 1; j++) { const q = i * M + j; x.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); } return x; };
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(P, 3)); w.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); w.setIndex(idx(0, n - 1)); w.computeVertexNormals();
    const step = Math.round(len / ds); for (let a = 0; a < n - 1; a += step) { const b = Math.min(n - 1, a + step), q = new THREE.BufferGeometry(), bx = new THREE.Box3(); for (const k in w.attributes) q.setAttribute(k, w.attributes[k]); q.setIndex(idx(a, b)); for (let i = a * M; i < (b + 1) * M; i++) bx.expandByPoint(p.fromArray(P, i * 3)); q.boundingBox = bx; q.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); add(g, q, mat); }
  };
  // 흰 바위 길은 바위 무늬로 따로 깐다 (모래 무늬는 너무 붉다)
  const slickM = tri({ c: T.sand_c, n: T.rock_n, k: .035, bump: .45, hue: .15, rough: .85 }), SL = [1.3, 1.12, 1.02];
  const roadS = (s, j) => { const r = road(s, j), n = fbm(s * .03, r[0] * .2 + 6, 3); return [r[0], r[1], ...SL.map(x => x * (.92 + n * .16))]; };
  big(G[3], sandM, 0, L, 1.5, NL + 1, (s, j) => j < NL ? sideL(s, j) : road(s, 0));
  let a0 = 0; for (const [a, b] of SLICK) { if (a > a0) big(G[3], sandM, a0, a, 1.5, NM, road); big(G[3], slickM, a, b, 1.5, NM, roadS); a0 = b; } big(G[3], sandM, a0, L, 1.5, NM, road);
  big(G[3], cliffM, 0, L, 2, NR, sideR); tick();
  // 점프대: 흙을 다져 쌓은 둔덕
  for (const r of K.RAMPS) {
    const m = 10; ribbon(G[1], sandM, r.s - r.len, r.s, 1, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, lip = s > r.s - 1.3; return [u * .998, ground(s, u * .996) + .03, ...(lip ? [.95, .8, .62] : sand(s, u, 1.12))]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(G[1], sandM, r.s - r.len, r.s, 1, 5, (s, j) => { const t = K.rampAt(s, r.u); return [r.u + sd * (r.w + (4 - j) / 4 * .6), ground(s, r.u + r.w * sd * 1.3) - .3 + (t + .3) * j / 4, ...sand(s, j, .9), j * 1.4 * t / 5, s]; }, { cast: 1, flip: sd > 0 });
    const p = new Pile(), y0 = ground(r.s + .1, 0) - .5, y1 = ground(r.s, 0) + .03, q = (u, y) => pos(r.s, u).setY(y); for (let i = 0; i < 6; i++) { const a = r.u - r.w + i / 3 * r.w, b = a + r.w / 3; p.quad(q(b, y0), q(a, y0), q(a, y1), q(b, y1), [.6, .36, .24]); } add(G[1], p.geo(), sandM, { cast: 1 });
  }
  tick();
  const grp = s => s < 1000 ? 0 : s < 1900 ? 1 : 2;
  // 문: 출발과 결승
  const gate = (s, wd) => { const p = new Pile(), Fr = frameAt(s, 0, 0, 1), y = ground(s, 0) - base(s), D = [.06, .055, .055], BAND = [.05, .2, .42]; for (const e of [-1, 1]) p.box(Fr, -.35, .35, y - 1.5, y + 4.6, e * wd - .35, e * wd + .35, D); p.box(Fr, -.4, .4, y + 4.1, y + 5.2, -wd - .4, wd + .4, BAND); const n = Math.round(wd * 3.6); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const z = -wd + .5 + i * (2 * wd - 1) / n, c = (i + j) % 2 ? [.78, .76, .72] : [.03, .03, .03]; p.box(Fr, -.43, .43, y + 4.15 + j * .5, y + 4.65 + j * .5, z, z + (2 * wd - 1) / n, c); } for (const e of [-1, 1]) for (let j = 0; j < 4; j++) p.box(Fr, -.37, .37, y + .4 + j, y + .75 + j, e * wd - .37, e * wd + .37, BAND); return p.geo(); };
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }); if (!def.cont) add(G[0], gate(16, 8.8), gm, { cast: 1 }); if (!def.mid) add(G[2], gate(F, 5.6), gm, { cast: 1 }); // 이어 붙인 맵: 앞 맵은 결승 문, 뒤 맵은 출발 문을 뺀다
  // 관중
  const crowd = []; const fan = (s0, s1, n, U0) => { for (let i = 0; i < n; i++) { const s = rr(s0, s1), e = R() < .5 ? -1 : 1, A = rr(U0, U0 + 5), u = e < 0 ? left(s) - .7 - A : right(s) + .7 + A, y = e < 0 ? leftY(s, A) : rightY(s, A); crowd.push({ s, p: pos(s, u).setY(y + 1.2), ry: -K.head(s) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); } };
  if (!def.cont) fan(4, 40, 46, 1.2); const cG0 = crowd.splice(0); fan(F - 60, F + 30, 90, 1.2);
  people(G[0], cG0, card(T.crowd)); people(G[2], crowd, card(T.crowd));
  // 낭떠러지 쪽 말뚝
  const stakes = [[], [], []];
  for (let s = 70; s < F; s += 9) if (oR(s) > .9) stakes[grp(s)].push({ s, p: pos(s, right(s) + .62).setY(ground(s, right(s) + .62) + .45), rz: rr(-.06, .06), rx: rr(-.06, .06), k: 1, c: (s / 9 | 0) % 3 ? [.34, .24, .16] : [.1, .3, .62] });
  const stG = new THREE.CylinderGeometry(.045, .055, 1.2, 5), stM = new THREE.MeshStandardMaterial({ roughness: .7 }); stakes.forEach((l, i) => one2(G[i], stG, stM, l, { cast: 1 }));
  // 덤불과 붉은 꽃: 흙길 둘레에 많이, 바위 능선에는 드문드문
  const bu = [[], [], []], bushM = card(T.bush);
  for (let i = 0; i < 3200; i++) {
    const s = rr(10, F + 50), e = R() < .5 ? -1 : 1, rock = slk(s) > .5; if (rock && R() < .75) continue;
    const a = R() < .6 ? rr(.5, 4) : rr(4, 45); if (e > 0 && oR(s) > .2) continue; if (e < 0 && lwk(s) > .5 && a > 3) continue;
    const u = e < 0 ? left(s) - .7 - a : right(s) + .7 + a, y = e < 0 ? leftY(s, a) : rightY(s, a), red = R() < .28, q = red ? rr(.7, 1.3) : rr(1, 2.8) * (a < 2 ? .75 : 1);
    bu[grp(s)].push({ s, p: pos(s, u).setY(y + q * .3), ry: rr(0, 6), k: q, q: red ? 3 : R() * 3 | 0, c: red ? [1.5, .3, .12].map(x => x * rr(.8, 1.1)) : [.48, .56, .3].map(x => x * rr(.75, 1.15)) });
  }
  bu.forEach((l, i) => l.length && bushes(G[i], l, bushM));
  tick();
  // 마른 나무: 하얗게 바랜 가지
  const dead = [0, 1, 2].map(sd => { const p = new Pile(), Q = K.rnd(sd * 77 + 5), q = (a, b) => a + (b - a) * Q(), col = [.62, .58, .52];
    const br = (a, d, len, r, n) => { const b = a.clone().addScaledVector(d, len); p.tube(a, b, r, r * .62, col, 5); if (n <= 0) return; const m = n > 2 ? 3 : 2; for (let i = 0; i < m; i++) { const nd = d.clone().add(v(q(-.9, .9), q(-.1, .5), q(-.9, .9))).normalize(); br(b, nd, len * q(.55, .75), r * .62, n - 1); } };
    br(v(0, -.3, 0), v(q(-.15, .15), 1, q(-.15, .15)).normalize(), q(1.8, 2.6), .2, 3); return p.geo(); });
  const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), dl = [[], [], []];
  for (let i = 0; i < 150; i++) { const s = rr(500, F + 40); if (slk(s) > .5) continue; const e = R() < .55 ? -1 : 1; if (e > 0 && oR(s) > .2) continue; const a = rr(2.5, 40), u = e < 0 ? left(s) - .7 - a : right(s) + .7 + a, y = e < 0 ? leftY(s, a) : rightY(s, a), kk = rr(.9, 1.8); dl[R() * 3 | 0].push({ s, p: pos(s, u).setY(y), ry: rr(0, 6), rz: rr(-.12, .12), k: kk, c: [1, 1, 1].map(x => x * rr(.8, 1.1)) }); }
  dl.forEach((l, i) => l.length && along(G[3], dead[i], wood, l, { cast: 1 }));
  // 바위: 길가 조약돌, 비탈의 큰 붉은 바위
  const stones = [blob(4, .4, 3), blob(2, .46, 17)], st = [0, 1, 2].map(() => [[], []]);
  for (let i = 0; i < 520; i++) {
    const s = rr(8, F + 60), e = R(); let u, y, q;
    if (e < .45) { q = rr(.2, .6); u = left(s) - rr(.5, 1.5); y = leftY(s, Math.max(0, left(s) - .7 - u)); }
    else if (e < .65) { if (oR(s) > .2) continue; q = rr(.2, .6); u = right(s) + rr(.5, 1.6); y = rightY(s, Math.max(0, u - right(s) - .7)); }
    else { if (lwk(s) > .3) continue; const A = rr(4, 70); q = rr(.8, 3.6) * (1 + A / 60); const Af = far(s, -1, A); u = left(s) - .7 - Af; y = leftY(s, Af); }
    st[grp(s)][e < .65 ? 0 : 1].push({ s, p: pos(s, u).setY(y + q * .05), ry: rr(0, 6), rx: rr(-.4, .4), k: q, sy: q * rr(.55, .9), c: rockC(s, i * 3, rr(.75, 1)) });
  }
  st.forEach((l, gi) => l.forEach((x, i) => one2(G[gi], stones[i], boulder, x, { cast: i === 0, rec: 1 })));
  tick();
  farLand(k, G[3]); tick();
  // 아지랑이: 협곡 위 먼지 안개
  const haze = []; for (let i = 0; i < 26; i++) { const s = rr(0, L), p = pos(s, right(s) + rr(150, 700)); haze.push([p.setY(base(s) - rr(40, 260)), rr(120, 260), .16]); }
  bill(G[3], haze, 0, [.95, .72, .52]);
  return { vis: [[G[0], -1e9, 1120], [G[1], 520, 2000], [G[2], 1300, 1e9], [G[3], -1e9, 1e9]] };
}

// 멀리: 층층이 깎인 탁자 바위(메사)와 협곡 바닥을 흐르는 강
function farLand(k, g) {
  const { T, add, tri } = k, M = pos(1300, 0);
  const land = tri({ c: T.rock_c, n: T.rock_n, k: .006, bump: 1.1, hue: .6 });
  const rx = z => M.x + 1100 + Math.sin(z * .0011) * 420 + Math.sin(z * .0031) * 90; // 강줄기
  const S = 10000, n = 270, q = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), a = q.attributes.position, col = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i) + M.x, z = a.getZ(i) + M.z, d = Math.hypot(x - M.x, (z - M.z) * .8), dr = Math.abs(x - rx(z));
    const r = fbm(x * .0007, z * .0007, 4) * .5 + .5 + fbm(x * .003 + 5, z * .003, 2) * .12, t = clamp(r * 1.6 - .25, 0, 1) * 4, f = Math.floor(t), step = (f + ss(.55, .8, t - f)) / 4; // 층계: 평평한 꼭대기와 가파른 벽
    const A = 1050 * ss(900, 2600, d) * ss(80, 420, dr), y = VY - 14 * ss(120, 20, dr) + fbm(x * .004, z * .004, 3) * 12 + A * step;
    a.setY(i, y); const h = (y - VY) / 1050, bn = ss(.3, .7, Math.sin(h * 38 + fbm(x * .002, z * .002, 2) * 2) * .5 + .5), e = .9 + fbm(x * .005 + 3, z * .005, 3) * .4;
    col.set([0, 1, 2].map(j => mix(mix([.72, .4, .25][j], [.92, .78, .64][j], bn * .8), [.66, .52, .36][j], ss(.04, 0, h)) * e), i * 3);
  }
  a.needsUpdate = true; q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.computeVertexNormals(); const m = add(g, q, land, { rec: false }); m.position.set(M.x, 0, M.z); m.updateMatrix();
  // 강물: 협곡 바닥의 흐린 청록 띠
  const P = [], Cl = []; for (let z = M.z - 5000; z < M.z + 5000; z += 40) { const w = 26 + Math.sin(z * .002) * 8; for (const [zz, s] of [[z, -1], [z, 1], [z + 40, 1], [z, -1], [z + 40, 1], [z + 40, -1]]) { P.push(rx(zz) + s * w, VY - 8, zz); Cl.push(.36, .5, .5); } }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); b.computeVertexNormals();
  const wm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, metalness: .1, side: THREE.DoubleSide }); add(g, b, wm, { rec: false });
}
