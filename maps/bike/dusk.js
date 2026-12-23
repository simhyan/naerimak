// 노을 협곡: 해 지는 붉은 협곡을 뱀처럼 꺾어 내려가는 길. 화산보다 두 배 넘게 꺾이고 헤어핀이 넷
import * as THREE from 'three';
import * as K from '../../track.js';
import { v } from '../../kit.js';
import { sunAt } from '../../look.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const VY = -760; // 협곡 바닥 높이
const OPEN = [[60, 470], [1360, 1880]]; // 오른쪽 낭떠러지
const RIDGE = [[60, 470, 1], [1360, 1880, .55]]; // 왼쪽도 낮게 꺼진 능선
const SLICK = [[0, 500], [1480, 1590], [2040, 2110]]; // 흰 바위 길
const win = (L, s, e = 7) => { let k = 0; for (const [a, b, w = 1] of L) k = Math.max(k, w * ss(a - e, a + e, s) * (1 - ss(b - e, b + e, s))); return k; };
const oR = s => win(OPEN, s), lwk = s => win(RIDGE, s, 55), oF = s => win(OPEN, s, 45), slk = s => win(SLICK, s, 14);
export const def = {
  id: 'dusk', L: 2600, finish: 2480, sun: sunAt(-150, 25), Z: {},
  turn: [[45, 0], [185, .95], [325, -.95], [380, .85], [452, -.85], [502, 0], [557, .95], [697, -.95], [786, .9], [836, 0], [896, -.85], [951, .95], [1006, -.85], [1116, .85], [1166, 0], [1236, -.85], [1291, .95], [1356, -.9], [1496, .95], [1551, -.95], [1616, .95], [1676, -.85], [1751, .95], [1844, -.9], [1894, 0], [1949, .95], [2004, -.95], [2059, .95], [2119, -.9], [2194, .9], [2286, -.9], [2336, 0], [2440, .9], [9999, 0]],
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
    { dust: [.68, .54, .42], da: .42, rate: 46, bob: 1, snd: 1,
      look: { top: C(.09, .13, .31), mid: C(.4, .33, .45), hor: C(1.1, .62, .4), fog: C(.62, .47, .43), fd: .00028, fh: .0012, glow: .9, hs: C(.7, .62, .74), hg: C(.54, .34, .25), hi: 1.2, amb: .7, sun: C(1, .66, .42), si: 5, cloud: .35, star: 0, ex: .94, env: .7 } }],
  tunnels: [],
  dn: s => oR(s) * .9,
  warm: [20, 300, 500, 830, 1160, 1500, 1800, 2100, 2330, 2470],
};

export async function build(k, scene, tick) {
  await k.need('cliff_c cliff_n bark_c bark_n');
  const { T, add, tri, flat, ribbon, Pile, along, people, bushes, boulders, trees, verge, card, bill } = k;
  const G = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); scene.add(g); return g; }); // 3: 늘 보임
  const R = K.rnd(4177), rr = (a, b) => a + (b - a) * R(), L = def.L, F = def.finish;
  const one2 = (g, geo, mat, l, o) => { if (!l.length) return; const m = k.inst(g, geo, mat, l.length, (d, i) => { const e = l[i]; d.position.copy(e.p); d.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0); d.scale.set(e.k, e.sy || e.k, e.k); return e.c; }, o); m.frustumCulled = true; m.computeBoundingSphere(); };
  const kav = new Float32Array(L + 2); { const c = []; for (let s = 0; s <= L + 1; s++) c.push(K.curv(s)); for (let s = 0; s <= L + 1; s++) { let a = 0, n = 0; for (let q = -60; q <= 60; q += 4) { a += c[clamp(s + q, 0, L + 1)]; n++; } kav[s] = a / n; } }
  const ext = (s, sd) => { const q = kav[clamp(Math.round(s), 0, L + 1)] * sd; return q > 0 ? clamp(.6 / q, 25, 700) : 700; }, far = (s, sd, A) => { const e = ext(s, sd); return e * Math.tanh(A / e); };
  // 왼쪽: 붉은 흙 언덕(위로 솟음) 또는 능선(아래로 꺼짐)
  const ledge = (s, A) => 3.4 * ss(-.02, .045, fbm(s * .012 + 3, A * .035 + 1, 3)) * ss(2, 9, A) + 7 * ss(.08, .13, fbm(s * .008 + 9, A * .016, 3)) * ss(14, 30, A);
  const leftY = (s, A) => {
    const g0 = ground(s, left(s) - .7), w = lwk(s);
    const yW = Math.max(VY + 10, g0 + 1.1 * ss(0, 2.2, A) + 12 * ss(2, 45, A) * (1 + .6 * fbm(s * .008, 2.2, 2)) + fbm(s * .006, A * .007 + 3, 4) * 40 * ss(20, 160, A) + fbm(s * .02, A * .02 + 8, 3) * 5 * ss(4, 40, A) + ledge(s, A) - Math.max(0, A - 80) * .4);
    const yR = Math.max(VY + 20, g0 - .3 * ss(0, 1.2, A) - Math.max(0, A - 1) * .6 + fbm(s * .02, A * .02 + 7, 3) * 10 * ss(4, 60, A));
    return mix(yW, yR, w);
  };
  const rightY = (s, A) => { const g0 = ground(s, right(s) + .7); return Math.max(VY + 5, g0 + .7 * ss(0, 1.5, A) + 1.8 * ss(2, 14, A) + fbm(s * .013 + 5, A * .015, 4) * 9 * ss(5, 60, A) - Math.max(0, A - 30) * .5); };
  // 색: 붉은 흙과 층진 사암. 꼭짓점 색은 얼룩과 지층 띠만 맡고, 바탕색은 재질이 맡는다
  const ROCK = [.9, .5, .36], SOIL = [1.44, 1.12, 1.14], PALE = [1.16, .87, .64], MONO = [1.16, .97, .815, .75];
  const band = (s, h) => ss(.25, .7, ns(h * .16 + fbm(s * .012, h * .02, 2) * 1.6, 5) * .5 + .5), tone = (s, h, a, e, kk) => { const b = band(s, h) * kk, n = fbm(s * .045, a * .045 + 1, 3); return [1.22, 1.5, 1.7].map(x => mix(1, x, b) * (1 + n * .3) * e); };
  const sand = (s, u, e) => { const n = fbm(s * .05, u * .05 + 2, 3), q = slk(s); return SOIL.map((x, i) => x * mix(1, [1.12, 1.45, 1.9][i], q * .8) * (1 + n * .26) * e); };
  const rockC = (s, h, e = 1) => { const b = band(s, h); return ROCK.map((x, i) => mix(x, PALE[i], b * .7) * e); };
  const landM = tri({ c: T.cliff_c, n: T.cliff_n, k: .085, bump: 1.1, con: .6, hue: .9, tint: ROCK, mono: MONO, top: { c: T.sand_c, n: T.sand_n, k: .3, tint: SOIL.map(x => x * .84) } }), dirtM = flat({ c: T.sand_c, n: T.sand_n, rep: new THREE.Vector2(1 / 2.9, 1 / 2.9), bump: 1.5 }), boulder = tri({ c: T.cliff_c, n: T.cliff_n, k: .3, bump: 1.3, hue: .8, mono: MONO });
  const er = s => right(s) + .7 + (ns(s * .45, 3) * .3 + ns(s * 1.6, 8) * .14) * oR(s), rag = (s, e) => .55 * (ns(s * .5, e * 9) * .5 + .5); // 길 끝은 들쭉날쭉하다
  const NL = 16, NM = 9, NR = 22, AL = t => .8 + 330 * t * t + ss(.85, 1, t) * 350, AR = t => 300 * t * t + ss(.85, 1, t) * 250;
  const on = (s, sd, a) => { const N = sd < 0 ? NL : NR, f = sd < 0 ? leftY : rightY, at = j => far(s, sd, (sd < 0 ? AL : AR)(j / (N - 1))); let j = 0; while (j < N - 2 && at(j + 1) < a) j++; const p = at(j), q = at(j + 1); return mix(f(s, p), f(s, q), clamp((a - p) / (q - p), 0, 1)); };
  const sideL = (s, j) => { if (j === NL) { const l = left(s) - .7 + rag(s, 1); return [l, ground(s, l) - .12, 1, 1, 1]; } const t = (NL - 1 - j) / (NL - 1), A = far(s, -1, .8 + 330 * t * t + ss(.85, 1, t) * 350), l = left(s), y = mix(leftY(s, A), VY + 6, ss(.85, 1, t)), e = 1 - .2 * ss(20, 200, A); return [l - .7 - A, y, ...tone(s, y - base(s), A, e, .35 * ss(3, 20, A))]; };
  const road = (s, j) => { const q = j / (NM - 1), u = mix(left(s) - .9, oR(s) > .02 ? er(s) : right(s) + .9, q), m = Math.abs(q - .5) * 2, w = ss(.15, 0, Math.abs(Math.abs(u) - .5)) * .08; return [u, ground(s, u) - (m > .95 && oR(s) < .5 ? .1 : 0), ...sand(s, u, 1.12 - w * .8 - m * m * .16)]; };
  const sideR = (s, j) => {
    const t = j / (NR - 1), o = mix(oR(s), oF(s), ss(.02, .35, t)), r = er(s) - .7 - rag(s, 2) * (1 - oR(s)), g0 = ground(s, r + .7) - .12 * (1 - oR(s)), Dc = Math.max(40, base(s) - VY);
    const h = -Dc * Math.pow(t, 1.45), Ac = -h * .22 + (j ? fbm(s * .05 + 9, h * .03, 4) * Math.min(16, -h * .25) + Math.abs(ns(h * .2, s * .02)) * Math.min(3, -h * .2) : 0) + ss(.8, 1, t) * 420, yc = g0 + h - (j ? .1 : 0);
    const Ab = 300 * t * t + ss(.85, 1, t) * 250, yb = mix(rightY(s, Ab), VY + 3, ss(.85, 1, t));
    const A = mix(Ab, Ac, o), y = mix(yb, yc, o);
    return [r + .7 + far(s, 1, A), y, ...tone(s, y - g0, A, 1 - .25 * o * ss(0, 200, -h), mix(.35 * ss(3, 20, A), .75, o))];
  };
  const big = (g, mat, s0, s1, ds, M, f, len = 240) => {
    const n = Math.ceil((s1 - s0) / ds) + 1, P = new Float32Array(n * M * 3), Cc = new Float32Array(n * M * 3), p = v(0, 0, 0);
    for (let i = 0; i < n; i++) { const s = Math.min(s1, s0 + i * ds); for (let j = 0; j < M; j++) { const r = f(s, j), q = i * M + j; pos(s, r[0], 0, p); P.set([p.x, r[1], p.z], q * 3); Cc.set([r[2], r[3], r[4]], q * 3); } }
    const idx = (a, b) => { const x = []; for (let i = a; i < b; i++) for (let j = 0; j < M - 1; j++) { const q = i * M + j; x.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); } return x; };
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(P, 3)); w.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); w.setIndex(idx(0, n - 1)); w.computeVertexNormals();
    const step = Math.round(len / ds); for (let a = 0; a < n - 1; a += step) { const b = Math.min(n - 1, a + step), q = new THREE.BufferGeometry(), bx = new THREE.Box3(); for (const k in w.attributes) q.setAttribute(k, w.attributes[k]); q.setIndex(idx(a, b)); for (let i = a * M; i < (b + 1) * M; i++) bx.expandByPoint(p.fromArray(P, i * 3)); q.boundingBox = bx; q.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); add(g, q, mat); }
  };
  // 흰 바위 길은 바위 무늬로 따로 깐다 (모래 무늬는 너무 붉다)
  const slickM = tri({ c: T.cliff_c, n: T.cliff_n, k: .1, bump: .6, con: .6, hue: .6, mono: MONO });
  const roadS = (s, j) => { const r = road(s, j), n = fbm(s * .03, r[0] * .2 + 6, 3), b = band(s, r[0] * .7 + s * .1) * .5; return [r[0], r[1], ...PALE.map((x, i) => mix(x, ROCK[i] * 1.12, b) * (.98 + n * .2))]; };
  big(G[3], landM, 0, L, 1.5, NL + 1, sideL);
  let a0 = 0; for (const [a, b] of SLICK) { if (a > a0) ribbon(G[3], dirtM, a0, a, 1.5, NM, road); big(G[3], slickM, a, b, 1.5, NM, roadS); a0 = b; } ribbon(G[3], dirtM, a0, L, 1.5, NM, road);
  big(G[3], landM, 0, L, 2, NR, sideR); tick();
  // 점프대: 흙을 다져 쌓은 둔덕
  for (const r of K.RAMPS) {
    const m = 10; ribbon(G[1], dirtM, r.s - r.len, r.s, 1, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, lip = s > r.s - 1.3; return [u * .998, ground(s, u * .996) + .03, ...sand(s, u, lip ? 1.3 : 1.08)]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(G[1], dirtM, r.s - r.len, r.s, 1, 5, (s, j) => { const t = K.rampAt(s, r.u); return [r.u + sd * (r.w + (4 - j) / 4 * .6), ground(s, r.u + r.w * sd * 1.3) - .3 + (t + .3) * j / 4, ...sand(s, j, .9), j * 1.4 * t / 5, s]; }, { cast: 1, flip: sd > 0 });
    const p = new Pile(), y0 = ground(r.s + .1, 0) - .5, y1 = ground(r.s, 0) + .03, q = (u, y) => pos(r.s, u).setY(y); for (let i = 0; i < 6; i++) { const a = r.u - r.w + i / 3 * r.w, b = a + r.w / 3; p.quad(q(b, y0), q(a, y0), q(a, y1), q(b, y1), SOIL.map(x => x * .8)); } add(G[1], p.geo(), dirtM, { cast: 1 });
  }
  tick();
  const grp = s => s < 1000 ? 0 : s < 1900 ? 1 : 2;
  // 문: 출발과 결승
  const sign = { txt: 'NAERIMAK 노을 협곡', bg: '#5c2440' }; if (!def.cont) k.gate(G[0], 16, 8.8, 8.8, sign); if (!def.mid) k.gate(G[2], F, 5.6, 5.6, { ...sign, txt: '결승' }); // 이어 붙인 맵: 앞 맵은 결승 문, 뒤 맵은 출발 문을 뺀다
  // 관중
  const crowd = []; const fan = (s0, s1, n, U0) => { for (let i = 0; i < n; i++) { const s = rr(s0, s1), e = R() < .5 ? -1 : 1, A = rr(U0, U0 + 5), u = e < 0 ? left(s) - .7 - A : right(s) + .7 + A, y = e < 0 ? leftY(s, A) : rightY(s, A); crowd.push({ s, p: pos(s, u).setY(y + 1.2), ry: -K.head(s) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); } };
  if (!def.cont) fan(4, 40, 46, 1.2); const cG0 = crowd.splice(0); fan(F - 60, F + 30, 90, 1.2);
  people(G[0], cG0, card(T.crowd)); people(G[2], crowd, card(T.crowd));
  // 낭떠러지 쪽 말뚝
  const stakes = [[], [], []];
  for (let s = 70; s < F; s += 9) if (oR(s) > .9) stakes[grp(s)].push({ s, p: pos(s, right(s) + .62).setY(ground(s, right(s) + .62) + .45), rz: rr(-.06, .06), rx: rr(-.06, .06), k: 1, c: (s / 9 | 0) % 3 ? [.34, .26, .19] : [.07, .16, .3] });
  const stG = new THREE.CylinderGeometry(.032, .04, 1.2, 9), stM = new THREE.MeshStandardMaterial({ roughness: .85, envMapIntensity: .5 }); stakes.forEach((l, i) => one2(G[i], stG, stM, l, { cast: 1 }));
  // 덤불과 붉은 꽃: 흙길 둘레에 많이, 바위 능선에는 드문드문
  const bu = [[], [], []], wood = [[], [], []];
  for (let i = 0; i < 5200; i++) {
    const s = rr(10, F + 50), e = R() < .5 ? -1 : 1, rock = slk(s) > .5; if (rock && R() < .7) continue;
    const a = R() < .55 ? rr(.3, 5) : rr(5, 60); if (e > 0 && oR(s) > .2) continue; if (e < 0 && lwk(s) > .5 && a > 3) continue; if (fbm(s * .03 + e * 9, a * .05, 3) < -.12) continue; // 무리 지어 난다
    const u = e < 0 ? left(s) - .7 - a : right(s) + .7 + a, y = on(s, e, a), t = R(), it = { s, p: pos(s, u).setY(y - .03), ry: rr(0, 6) };
    if (a > 9 && t < .1) wood[grp(s)].push({ s, p: pos(s, u).setY(y - .2), h: rr(2.2, 4.8), row: R() < .4 ? 0 : 1, c: k.shade([1.35, 1.25, .95], rr(.75, 1.1)) });
    else if (t < .42) bu[grp(s)].push({ ...it, k: rr(.55, 1.5), q: 1, c: k.shade([1.2, 1.08, .85], rr(.8, 1.15)) });
    else if (t < .6) bu[grp(s)].push({ ...it, k: rr(.7, 2), q: 0, c: k.shade([1.25, 1.1, .85], rr(.75, 1.1)) });
    else bu[grp(s)].push({ ...it, k: rr(.35, .85), q: R() < .07 ? 6 : 3, c: k.shade([1.25, 1.12, .85], rr(.8, 1.2)) });
  }
  bu.forEach((l, i) => l.length && bushes(G[i], l)); for (let i = 0; i < 3; i++) await trees(G[i], 'leaf', wood[i]);
  tick();
  // 마른 나무: 하얗게 바랜 가지
  const dead = [0, 1, 2].map(sd => { const p = new Pile(), Q = K.rnd(sd * 77 + 5), q = (a, b) => a + (b - a) * Q(), col = [3.1, 3.2, 3.6];
    const br = (a, d, len, r, n) => { const b = a.clone().addScaledVector(d, len); const m0 = a.clone().lerp(b, .5).add(v(q(-.12, .12), 0, q(-.12, .12)).multiplyScalar(len)); p.limb([a, m0, b], n > 1 ? 9 : 6, i => r * [1, .8, .62][i] * (n > 2 && !i ? 1.5 : 1), col); if (n <= 0) return; const m = n > 2 ? 3 : 2; for (let i = 0; i < m; i++) { const nd = d.clone().add(v(q(-.9, .9), q(-.1, .5), q(-.9, .9))).normalize(); br(b, nd, len * q(.55, .75), r * .62, n - 1); } };
    br(v(0, -.3, 0), v(q(-.15, .15), 1, q(-.15, .15)).normalize(), q(1.5, 2.2), .15, 4); return p.geo(); });
  const dry = tri({ c: T.bark_c, n: T.bark_n, k: 1.4, bump: 1, hue: .6 }), dl = [[], [], []];
  for (let i = 0; i < 90; i++) { const s = rr(500, F + 40); if (slk(s) > .5) continue; const e = R() < .55 ? -1 : 1; if (e > 0 && oR(s) > .2) continue; const a = rr(2.5, 40), u = e < 0 ? left(s) - .7 - a : right(s) + .7 + a, y = on(s, e, a) - .1, kk = rr(.9, 1.8); dl[R() * 3 | 0].push({ s, p: pos(s, u).setY(y), ry: rr(0, 6), rz: rr(-.12, .12), k: kk, c: [1, 1, 1].map(x => x * rr(.8, 1.1)) }); }
  dl.forEach((l, i) => l.length && along(G[3], dead[i], dry, l, { cast: 1, reach: 330 }));
  // 바위: 길가 조약돌, 비탈의 큰 붉은 바위
  const st = [[], [], []];
  for (let i = 0; i < 520; i++) {
    const s = rr(8, F + 60), e = R(); let u, y, q;
    if (e < .45) { q = rr(.2, .6); u = left(s) - rr(.5, 1.5); y = on(s, -1, Math.max(.8, left(s) - .7 - u)); }
    else if (e < .65) { if (oR(s) > .2) continue; q = rr(.2, .6); u = right(s) + rr(.5, 1.6); y = on(s, 1, Math.max(0, u - right(s) - .7)); }
    else { if (lwk(s) > .3) continue; const A = rr(4, 70); q = rr(.8, 3.6) * (1 + A / 60); const Af = far(s, -1, A); u = left(s) - .7 - Af; y = on(s, -1, Af); }
    st[grp(s)].push({ s, p: pos(s, u).setY(y + q * .08), k: q * (e < .65 ? .75 : 1), c: rockC(s, i * 3, rr(.8, 1.05)) });
  }
  st.forEach((l, i) => boulders(G[i], l, boulder));
  [[4, 1000], [1000, 1900], [1900, L - 4]].forEach(([a, b], i) => verge(G[i], a, b, { mat: boulder, c: [.84, .62, .5], gc: [1.25, 1.12, .85], q: [3, 3, 1], k: .42, L: s => left(s) - .45, R: s => (oR(s) > .5 ? er(s) - .1 : right(s) + .45), y: (s, u) => u < left(s) - .7 ? leftY(s, left(s) - .7 - u) : u > right(s) + .7 && oR(s) < .5 ? rightY(s, u - right(s) - .7) : ground(s, u), '-1': { n: 5, kx: .24, g: 2, w: .85 }, 1: { n: 4, kx: .2, g: 1.7, w: .75, cut: s => oR(s) > .3 }, skip: (s, e) => slk(s) > .5 && (s * 7 | 0) % 3 || K.rampAt(s, 0) > .05 }));
  tick();
  farLand(k, G[3]); tick();
  // 아지랑이: 협곡 위 먼지 안개
  const haze = []; for (let i = 0; i < 26; i++) { const s = rr(0, L), p = pos(s, right(s) + rr(150, 700)); haze.push([p.setY(base(s) - rr(40, 260)), rr(120, 260), .16]); }
  bill(G[3], haze, 0, [.74, .56, .48]);
  return { vis: [[G[0], -1e9, 1120], [G[1], 520, 2000], [G[2], 1300, 1e9], [G[3], -1e9, 1e9]] };
}

// 멀리: 층층이 깎인 탁자 바위(메사)와 협곡 바닥을 흐르는 강
function farLand(k, g) {
  const { T, add, tri } = k, M = pos(1300, 0);
  const land = tri({ c: T.cliff_c, n: T.cliff_n, k: .0085, bump: 1.7, con: .75, hue: .9, tint: [.9, .5, .36], mono: [1.16, .97, .815, .75], top: { c: T.sand_c, n: T.sand_n, k: 1 / 170, tint: [1.37, 1.06, 1.08] } });
  const rx = z => M.x + 1100 + Math.sin(z * .0011) * 420 + Math.sin(z * .0031) * 90; // 강줄기
  const S = 10000, n = 270, q = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), a = q.attributes.position, col = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i) + M.x, z = a.getZ(i) + M.z, d = Math.hypot(x - M.x, (z - M.z) * .8), dr = Math.abs(x - rx(z));
    const r = fbm(x * .0007, z * .0007, 4) * .5 + .5 + fbm(x * .003 + 5, z * .003, 2) * .12, t = clamp(r * 1.6 - .25, 0, 1) * 4, f = Math.floor(t), step = (f + ss(.55, .8, t - f)) / 4; // 층계: 평평한 꼭대기와 가파른 벽
    const A = 1050 * ss(900, 2600, d) * ss(80, 420, dr), y = VY - 14 * ss(120, 20, dr) + fbm(x * .004, z * .004, 3) * 12 + A * step;
    a.setY(i, y); const h = (y - VY) / 1050, bn = ss(.3, .7, Math.sin(h * 38 + fbm(x * .002, z * .002, 2) * 2) * .5 + .5), e = .9 + fbm(x * .005 + 3, z * .005, 3) * .4;
    col.set([1.22, 1.5, 1.7].map(x => mix(1, x, bn * .8) * e), i * 3);
  }
  a.needsUpdate = true; q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.computeVertexNormals(); const m = add(g, q, land, { rec: false }); m.position.set(M.x, 0, M.z); m.updateMatrix();
  // 강물: 협곡 바닥의 흐린 청록 띠
  const P = [], Cl = []; for (let z = M.z - 5000; z < M.z + 5000; z += 40) { const w = 26 + Math.sin(z * .002) * 8; for (const [zz, s] of [[z, -1], [z, 1], [z + 40, 1], [z, -1], [z + 40, 1], [z + 40, -1]]) { P.push(rx(zz) + s * w, VY - 8, zz); Cl.push(.13, .17, .14); } }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); b.computeVertexNormals();
  const wm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, metalness: .1, side: THREE.DoubleSide }); add(g, b, wm, { rec: false });
}
