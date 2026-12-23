// 화산: 해 질 녘 역광. 검은 화산재 급경사 → 좁은 능선 → 헤어핀 → 바위 다리 → 점프 능선 → 아래 비탈 → 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v, fogU } from '../../kit.js';
import { sunAt } from '../../look.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const ZZ = { b0: 1245, b1: 1330 }, VY = -760; // 바위 다리, 골짜기 바닥 높이
const OPEN = [[430, 890], [925, 1895], [1990, 2340]]; // 오른쪽 낭떠러지
const RIDGE = [[430, 890, 1], [1235, 1340, 1], [1345, 1895, .7]]; // 왼쪽도 낮게 꺼진 능선
const win = (L, s, e = 7) => { let k = 0; for (const [a, b, w = 1] of L) k = Math.max(k, w * ss(a - e, a + e, s) * (1 - ss(b - e, b + e, s))); return k; };
const oR = s => win(OPEN, s), lwk = s => win(RIDGE, s, 55), oF = s => win(OPEN, s, 45);
const Gd = s => 130 * ss(ZZ.b0 + 1, ZZ.b0 + 15, s) * (1 - ss(ZZ.b1 - 15, ZZ.b1 - 1, s)); // 다리 밑 골
const GREY = [1.12, 1, .74, .85]; // 바위 사진의 풀빛을 뺀다
export const def = {
  id: 'volcano', L: 2620, finish: 2500, sun: sunAt(100, 25), Z: ZZ,
  turn: [[80, 0], [140, .4], [200, -.45], [260, .35], [330, -.2], [420, 0], [470, .25], [540, -.3], [610, .2], [700, -.25], [790, .3], [900, 0], [1050, .78], [1075, 0], [1215, -.78], [1245, 0], [1440, 0], [1510, -.32], [1650, 0], [1730, .32], [1840, 0], [1900, -.2], [1990, .75], [2080, -.75], [2170, .7], [2260, -.7], [2330, .4], [2390, 0], [9999, 0]],
  grade: [[25, -.03], [70, -.3], [260, -.33], [420, -.24], [900, -.16], [1245, -.18], [1330, -.1], [1900, -.17], [2390, -.15], [2480, -.1], [9999, -.015]],
  wl: [[70, 8.5], [200, 4.6], [420, 3.4], [900, 1.9], [1240, 2.6], [1330, 1.6], [1900, 2.0], [2380, 2.8], [2440, 3.5], [9999, 4.8]],
  wr: [[70, 8.5], [200, 4.6], [420, 3.4], [900, 1.9], [1240, 2.6], [1330, 1.6], [1900, 2.0], [2380, 2.8], [2440, 3.5], [9999, 4.8]],
  ramps: [{ s: 1430, len: 24, h: 4.4, w: 2.7, u: 0 }, { s: 1640, len: 26, h: 5, w: 2.7, u: 0 }, { s: 1830, len: 26, h: 5.2, w: 2.7, u: 0 }],
  humps: [[2025, 9, 1.0], [2205, 10, 1.15]],
  bump(s, u) {
    let y = fbm(s * .07, u * .15, 2) * .2 * (1 - ss(ZZ.b0 - 10, ZZ.b0, s) * (1 - ss(ZZ.b1, ZZ.b1 + 10, s)));
    if (s > 1870 && s < 2400) y += fbm(s * .2 + 9, u * .4, 2) * .14; // 굳은 용암 자갈
    return y;
  },
  open: s => OPEN.some(([a, b]) => s > a + 3 && s < b - 3),
  parts: [
    { dust: [.3, .27, .26], da: .36, rate: 40, bob: .95, snd: 4,
      look: { top: C(.05, .075, .2), mid: C(.3, .26, .34), hor: C(1.05, .56, .32), fog: C(.42, .34, .32), fd: .00023, fh: .0011, glow: .9, hs: C(.56, .57, .76), hg: C(.28, .2, .17), hi: 1.5, sun: C(1, .66, .42), si: 5.6, cloud: .5, star: 0, ex: 1.05, env: .8 } }],
  tunnels: [],
  dn: s => oR(s) * .9,
  warm: [20, 300, 700, 1100, 1290, 1640, 2000, 2300, 2490],
};

export async function build(k, scene, tick) {
  await k.need('crag_c crag_n'); 
  const { T, add, tri, flat, ribbon, Pile, people, boulders, verge, card, bill } = k;
  const G = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); scene.add(g); return g; }); // 3: 늘 보임
  const R = K.rnd(913), rr = (a, b) => a + (b - a) * R(), L = def.L, F = def.finish;
  const one2 = (g, geo, mat, l, o) => { if (!l.length) return; const m = k.inst(g, geo, mat, l.length, (d, i) => { const e = l[i]; d.position.copy(e.p); d.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0); d.scale.set(e.k, e.sy || e.k, e.k); return e.c; }, o); m.frustumCulled = true; m.computeBoundingSphere(); };
  // 굽이 안쪽에서는 옆 땅을 짧게 (서로 겹치지 않게)
  const kav = new Float32Array(L + 2); { const c = []; for (let s = 0; s <= L + 1; s++) c.push(K.curv(s)); for (let s = 0; s <= L + 1; s++) { let a = 0, n = 0; for (let q = -60; q <= 60; q += 4) { a += c[clamp(s + q, 0, L + 1)]; n++; } kav[s] = a / n; } }
  const ext = (s, sd) => { const q = kav[clamp(Math.round(s), 0, L + 1)] * sd; return q > 0 ? clamp(.6 / q, 25, 700) : 700; }, far = (s, sd, A) => { const e = ext(s, sd); return e * Math.tanh(A / e); };
  // 왼쪽: 화산재 비탈(위로 솟음) 또는 능선(아래로 꺼짐)
  const ledge = (s, A) => 3.2 * ss(-.02, .045, fbm(s * .012 + 3, A * .035 + 1, 3)) * ss(3, 10, A) + 7 * ss(.08, .13, fbm(s * .008 + 9, A * .016, 3)) * ss(14, 30, A); // 비탈에 드러난 바위 턱
  const leftY = (s, A) => {
    const g0 = ground(s, left(s) - .7), w = lwk(s);
    const yW = Math.max(VY + 10, g0 + 1.2 * ss(0, 2.2, A) + 16 * ss(2, 45, A) * (1 + .6 * fbm(s * .008, 2.2, 2)) + fbm(s * .006, A * .007 + 3, 4) * 34 * ss(20, 160, A) + fbm(s * .02, A * .02 + 8, 3) * 6 * ss(4, 40, A) + ledge(s, A) - Math.max(0, A - 70) * .45);
    const yR = Math.max(VY + 20, g0 - .3 * ss(0, 1.2, A) - Math.max(0, A - 1) * .62 + fbm(s * .02, A * .02 + 7, 3) * 12 * ss(4, 60, A));
    return mix(yW, yR, w);
  };
  const rightY = (s, A) => { const g0 = ground(s, right(s) + .7); return Math.max(VY + 5, g0 + .9 * ss(0, 1.5, A) + 2.6 * ss(2, 14, A) + fbm(s * .013 + 5, A * .015, 4) * 10 * ss(5, 60, A) - Math.max(0, A - 35) * .55); };
  // 꼭짓점 색은 얼룩만 맡고, 바탕색은 재질이 맡는다: 완만한 곳은 화산재, 가파른 곳은 굳은 용암. 군데군데 녹슨 듯 붉다
  const tone = (s, a, e) => { const n = fbm(s * .05, a * .05 + 2, 3), r = ss(.24, .52, fbm(s * .013 + 11, a * .02 + 4.5, 3)); return [(1 + n * .3 + r * .5) * e, (1 + n * .3 + r * .05) * e, (1 + n * .3 - r * .12) * e]; };
  const ASH = [.2, .29, .5], track = (s, u, e) => { const t = tone(s, u, e * 1.4); return ASH.map((x, i) => x * t[i]); };
  const ROCK = [.52, .56, .8], landM = tri({ c: T.crag_c, n: T.crag_n, k: .075, bump: 1.8, hue: .7, mono: GREY, tint: ROCK, top: { c: T.sand_c, n: T.sand_n, k: .3, tint: ASH } });
  const pathM = flat({ c: T.sand_c, n: T.sand_n, rep: new THREE.Vector2(1 / 2.9, 1 / 2.9), bump: 1.6 }), archM = tri({ c: T.crag_c, n: T.crag_n, k: .13, bump: 1.6, hue: .7, mono: GREY, side: THREE.DoubleSide }), boulder = tri({ c: T.crag_c, n: T.crag_n, k: .34, bump: 1.4, hue: .7, mono: GREY });
  const er = s => right(s) + .7 + (ns(s * .45, 3) * .3 + ns(s * 1.6, 8) * .14) * oR(s), rag = (s, e) => .55 * (ns(s * .5, e * 9) * .5 + .5), brg = s => Gd(s) > .01; // 길 끝은 들쭉날쭉하다
  const NL = 16, NM = 9, NR = 22, AL = t => .8 + 330 * t * t + ss(.85, 1, t) * 350, AR = t => 300 * t * t + ss(.85, 1, t) * 250;
  const on = (s, sd, a) => { const N = sd < 0 ? NL : NR, f = sd < 0 ? leftY : rightY, at = j => far(s, sd, (sd < 0 ? AL : AR)(j / (N - 1))); let j = 0; while (j < N - 2 && at(j + 1) < a) j++; const p = at(j), q = at(j + 1); return mix(f(s, p), f(s, q), clamp((a - p) / (q - p), 0, 1)); }; // 그물눈 위의 높이
  const sideL = (s, j) => { if (j === NL) { const l = left(s) - .7 + rag(s, 1); return [l, ground(s, l) - .12, 1, 1, 1]; } const t = (NL - 1 - j) / (NL - 1), A = far(s, -1, .8 + 330 * t * t + ss(.85, 1, t) * 350), l = left(s); let y = mix(leftY(s, A), VY + 6, ss(.85, 1, t)); const gd = Gd(s); if (gd > .01) y = Math.min(y, base(s) - gd - fbm(s * .1, A * .1, 2) * 3 * ss(0, 20, gd)); const e = 1 - .25 * ss(20, 200, A); return [l - .7 - A, y, ...tone(s, A, e * (1 - .25 * ss(5, 60, base(s) - y)))]; };
  const road = (s, j) => { const q = j / (NM - 1), b = brg(s), u = mix(left(s) - (b ? .7 : .9), b ? right(s) + .7 : oR(s) > .02 ? er(s) : right(s) + .9, q), m = Math.abs(q - .5) * 2; return [u, ground(s, u) - (m > .95 && !b && (j === 0 || oR(s) < .5) ? .1 : 0), ...track(s, u, 1 - m * m * .1)]; };
  const sideR = (s, j) => {
    const t = j / (NR - 1), o = mix(oR(s), oF(s), ss(.02, .35, t)), r = er(s) - .7 - rag(s, 2) * (1 - oR(s)) * (brg(s) ? 0 : 1), g0 = ground(s, r + .7) - .12 * (1 - oR(s)) * (brg(s) ? 0 : 1), Dc = Math.max(40, base(s) - VY);
    const h = -Dc * Math.pow(t, 1.45), Ac = -h * .2 + (j ? fbm(s * .05 + 9, h * .03, 4) * Math.min(16, -h * .25) + Math.abs(ns(h * .2, s * .02)) * Math.min(3, -h * .2) : 0) + ss(.8, 1, t) * 420, yc = g0 + h - (j ? .1 : 0);
    const Ab = 300 * t * t + ss(.85, 1, t) * 250, yb = mix(rightY(s, Ab), VY + 3, ss(.85, 1, t));
    let A = mix(Ab, Ac, o), y = mix(yb, yc, o); const gd = Gd(s); if (j && gd > .01) y = Math.min(y, base(s) - gd);
    return [r + .7 + far(s, 1, A), y, ...tone(s, A, 1 - .25 * o * ss(0, 200, -h))];
  };
  const B0 = ZZ.b0, B1 = ZZ.b1;
  // 큰 땅은 240m씩 묶어 그리기 횟수를 줄인다 (kit의 ribbon과 같은 방식)
  const big = (g, mat, s0, s1, ds, M, f, len = 240) => {
    const n = Math.ceil((s1 - s0) / ds) + 1, P = new Float32Array(n * M * 3), Cc = new Float32Array(n * M * 3), p = v(0, 0, 0);
    for (let i = 0; i < n; i++) { const s = Math.min(s1, s0 + i * ds); for (let j = 0; j < M; j++) { const r = f(s, j), q = i * M + j; pos(s, r[0], 0, p); P.set([p.x, r[1], p.z], q * 3); Cc.set([r[2], r[3], r[4]], q * 3); } }
    const idx = (a, b) => { const x = []; for (let i = a; i < b; i++) for (let j = 0; j < M - 1; j++) { const q = i * M + j; x.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); } return x; };
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(P, 3)); w.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); w.setIndex(idx(0, n - 1)); w.computeVertexNormals();
    const step = Math.round(len / ds); for (let a = 0; a < n - 1; a += step) { const b = Math.min(n - 1, a + step), q = new THREE.BufferGeometry(), bx = new THREE.Box3(); for (const k in w.attributes) q.setAttribute(k, w.attributes[k]); q.setIndex(idx(a, b)); for (let i = a * M; i < (b + 1) * M; i++) bx.expandByPoint(p.fromArray(P, i * 3)); q.boundingBox = bx; q.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); add(g, q, mat); }
  };
  for (const [a, b] of [[0, B0], [B1, L]]) big(G[3], landM, a, b, 1.5, NL + 1, sideL);
  big(G[3], landM, B0, B1, 1.5, NL, sideL); ribbon(G[3], pathM, 0, L, 1.5, NM, road);
  big(G[3], landM, 0, L, 2, NR, sideR); tick();
  // 바위 다리 밑: 가운데가 얇은 자연 아치
  ribbon(G[1], archM, B0, B1, 1, 17, (s, j) => { const t = (s - B0) / (B1 - B0), Tb = Math.min(Gd(s) + 2, 4.5 + 90 * Math.pow(Math.abs(2 * t - 1), 5)) + fbm(s * .2, j * .5, 2) * 1.2, a = Math.PI * j / 16, l = left(s) - .7, r = right(s) + .7, c = (l + r) / 2, w = (r - l) / 2, u = c - Math.cos(a) * w * (1 + .3 * Math.sin(a) + .16 * ns(s * .5, j * .7) * Math.sin(a)), y = ground(s, u) - Tb * Math.pow(Math.sin(a), .6); return [u, y, ...k.shade(ROCK, .85 + .3 * fbm(s * .1, y * .15, 2))]; });
  // 점프대: 검은 재를 다져 쌓은 둔덕
  for (const r of K.RAMPS) {
    const m = 10; ribbon(G[1], pathM, r.s - r.len, r.s, 1, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, lip = s > r.s - 1.3; return [u * .998, ground(s, u * .996) + .03, ...(lip ? [2, 1.25, 1.1] : track(s, u, 1.1))]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(G[1], pathM, r.s - r.len, r.s, 1, 5, (s, j) => { const t = K.rampAt(s, r.u); return [r.u + sd * (r.w + (4 - j) / 4 * .6), ground(s, r.u + r.w * sd * 1.3) - .3 + (t + .3) * j / 4, ...track(s, j, .9), j * 1.4 * t / 5, s]; }, { cast: 1, flip: sd > 0 });
    const p = new Pile(), y0 = ground(r.s + .1, 0) - .5, y1 = ground(r.s, 0) + .03, q = (u, y) => pos(r.s, u).setY(y); for (let i = 0; i < 6; i++) { const a = r.u - r.w + i / 3 * r.w, b = a + r.w / 3; p.quad(q(b, y0), q(a, y0), q(a, y1), q(b, y1), ASH.map(x => x * .9)); } add(G[1], p.geo(), pathM, { cast: 1 });
  }
  tick();
  // 문: 출발과 결승
  const sign = { txt: 'NAERIMAK 화산', bg: '#7a2408' }; if (!def.cont) k.gate(G[0], 16, 9.3, 9.3, sign); if (!def.mid) k.gate(G[2], F, 5.6, 5.6, { ...sign, txt: '결승' }); // 이어 붙인 맵: 앞 맵은 결승 문, 뒤 맵은 출발 문을 뺀다
  // 관중: 출발과 결승 둑
  const crowd = []; const fan = (s0, s1, n, U0) => { for (let i = 0; i < n; i++) { const s = rr(s0, s1), e = R() < .5 ? -1 : 1, A = rr(U0, U0 + 5), u = e < 0 ? left(s) - .7 - A : right(s) + .7 + A, y = e < 0 ? leftY(s, A) : rightY(s, A); crowd.push({ s, p: pos(s, u).setY(y + 1.2), ry: -K.head(s) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); } };
  if (!def.cont) fan(4, 40, 46, 1.2); const cG0 = crowd.splice(0); fan(F - 60, F + 30, 90, 1.2);
  people(G[0], cG0, card(T.crowd)); people(G[2], crowd, card(T.crowd));
  // 낭떠러지 쪽 말뚝
  const stakes = [[], [], []], grp = s => s < 1000 ? 0 : s < 1900 ? 1 : 2;
  for (let s = 300; s < F; s += 9) if (oR(s) > .9 && !(s > B0 && s < B1)) stakes[grp(s)].push({ s, p: pos(s, right(s) + .62).setY(ground(s, right(s) + .62) + .45), rz: rr(-.06, .06), rx: rr(-.06, .06), c: (s / 9 | 0) % 3 ? [.13, .115, .105] : [.5, .17, .05] });
  const stG = new THREE.CylinderGeometry(.028, .036, 1.2, 9), stM = new THREE.MeshStandardMaterial({ roughness: .8, envMapIntensity: .5 }); stakes.forEach((l, i) => one2(G[i], stG, stM, l, { cast: 1 }));
  // 돌: 길가의 굳은 용암 덩이, 비탈의 화산탄
  const st = [[], [], []];
  for (let i = 0; i < 480; i++) {
    const s = rr(8, F + 60), e = R(); let u, y, q;
    if (e < .45) { q = rr(.2, .7); u = left(s) - rr(.5, 1.5); y = on(s, -1, Math.max(.8, left(s) - .7 - u)); }
    else if (e < .65) { if (oR(s) > .2) continue; q = rr(.2, .6); u = right(s) + rr(.5, 1.6); y = on(s, 1, Math.max(0, u - right(s) - .7)); }
    else { if (lwk(s) > .3) continue; const A = rr(4, 70); q = rr(.6, 3.2) * (1 + A / 60); const Af = far(s, -1, A); u = left(s) - .7 - Af; y = on(s, -1, Af); }
    if (s > B0 - 4 && s < B1 + 4) continue;
    st[grp(s)].push({ s, p: pos(s, u).setY(y + q * .06), k: q * (e < .65 ? .7 : 1), c: k.shade(ROCK, rr(.75, 1.15)) });
  }
  st.forEach((l, i) => boulders(G[i], l, boulder));
  [[4, 1000], [1000, 1900], [1900, L - 4]].forEach(([a, b], i) => verge(G[i], a, b, { mat: boulder, c: ROCK, gc: [1.05, .95, .7], q: [3, 3, 1], k: .4, L: s => left(s) - .45, R: s => (oR(s) > .5 ? er(s) - .1 : right(s) + .45), y: (s, u) => u < left(s) - .7 ? on(s, -1, left(s) - .7 - u) : u > right(s) + .7 && oR(s) < .5 ? on(s, 1, u - right(s) - .7) : ground(s, u), '-1': { n: 6, kx: .22, g: .5, w: .9 }, 1: { n: 5, kx: .2, g: .35, w: .8, cut: s => oR(s) > .3 }, skip: s => s > B0 - 3 && s < B1 + 3 || K.rampAt(s, 0) > .05 }));
  tick();
  await farLand(k, G[3]); tick();
  // 김: 왼쪽 비탈 틈에서 피어오르는 연기
  const wisp = []; for (const s of [150, 520, 980, 1560, 2120]) { const A = rr(8, 20), p0 = pos(s, left(s) - .7 - A).setY(leftY(s, A)); for (let i = 0; i < 7; i++) wisp.push([p0.clone().add(v(rr(-1, 1) * i * .4, i * 2.2 + 1, rr(-1, 1) * i * .4)), 2.5 + i * 1.2, .2 - i * .02]); }
  bill(G[3], wisp, 0, [.4, .37, .36]);
  return { vis: [[G[0], -1e9, 1120], [G[1], 520, 2000], [G[2], 1300, 1e9], [G[3], -1e9, 1e9]] };
}

// 멀리: 골짜기 바닥과 둘레 산줄기, 원뿔 화산, 연기 기둥
async function farLand(k, g) {
  const { T, add, tri, bill } = k, M = pos(1300, 0), cone = v(-300, VY, -4300), cone2 = v(2700, VY, -5000), pts = []; for (let s = 0; s <= def.L; s += 80) pts.push(pos(s, 0)); const near = (x, z) => { let n = 1e9; for (const p of pts) n = Math.min(n, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(n); }, dc = (x, z) => Math.min(Math.hypot(x - cone.x, z - cone.z), Math.hypot(x - cone2.x, z - cone2.z) + 400);
  await k.peaks(g, { at: M, ox: 5200, oz: 3100, rock: [.52, .56, .86], top: [.058, .054, .055], line: [.6, .78], amp: (x, z) => ss(700, 2600, near(x, z)) * ss(700, 2400, dc(x, z)), y: (x, z, h) => VY + fbm(x * .002, z * .002, 4) * 28 + Math.pow(h, 1.7) * (1000 + 500 * fbm(x * .0004 + 3, z * .0004, 2)) * ss(800, 3700, near(x, z)) * ss(900, 2600, dc(x, z)),
    col: (x, z) => { const r = ss(.1, .45, fbm(x * .0016, z * .0016, 4)), e = 1 + fbm(x * .004 + 3, z * .004, 3) * .6; return [(1 + r * .7) * e, (1 + r * .12) * e, e]; } });
  const land = tri({ c: T.crag_c, n: T.crag_n, k: .0058, bump: 2.1, hue: .7, mono: GREY, tint: [.52, .56, .86], top: { c: T.sand_c, n: T.sand_n, k: 1 / 170, tint: [.2, .29, .5] } });
  // 원뿔 화산: 기슭은 완만하고 위로 갈수록 가파르며, 빗물과 용암이 깎은 골이 방사형으로 패였다
  const cn = (o, H, Rb, Rc, sd) => (a, t) => { const c = Math.cos(a), q = Math.sin(a), m = fbm(c * 2 + sd, q * 2 + t * 2, 3) * .8, u = c * 4.2 + sd + m, w = q * 4.2 + m, g1 = Math.abs(ns(u, w + t * .5)), g2 = Math.abs(ns(u * 2.7 + 5, w * 2.7 + t * 1.3)), G = (1 - g1) * .65 + (1 - g2) * .35, k = Math.sin(Math.PI * Math.min(1, t * .9 + .06));
    const r = mix(Rb, Rc, 1 - Math.pow(1 - t, 1.85)) * (1 - (G - .55) * .34 * k), y = H * (t + ns(c * 2.1 + sd, q * 2.1) * .035 * ss(.7, 1, t)); return [v(o.x + c * r, o.y + y, o.z + q * r), G]; };
  const volc = (o, H, Rb, Rc, sd, n, m) => { const f = cn(o, H, Rb, Rc, sd), P = [], Cc = [], I = [];
    for (let j = 0; j <= m + 2; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, t = Math.min(1, j / m), [p, G] = f(a, t); if (j > m) { const q = j - m; p.x = mix(p.x, o.x, .3 * q); p.z = mix(p.z, o.z, .3 * q); p.y -= H * .05 * q; } P.push(p.x, p.y, p.z); const e = .8 + (.75 - G) * .9 + ss(.55, .95, t) * .3, r = ss(.45, .9, t + fbm(p.x * .003, p.z * .003, 3) * .5) * .7; Cc.push((1 + r * .8) * e, (1 + r * .12) * e, e); if (j < m + 2 && i < n) { const q = j * (n + 1) + i; I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); b.setIndex(I); b.computeVertexNormals(); add(g, b, land, { rec: false }); return f; };
  const at = volc(cone, 1750, 2500, 190, 1, 260, 60); volc(cone2, 1050, 1800, 120, 5, 130, 30);
  // 용암 줄기: 골을 따라 가늘게 흐르며 군데군데 식어 검다
  const lava = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), LP = [], Cl = [], hot = [];
  for (const [a0, len, w, z] of [[1.92, .4, 20, 1], [2.02, .2, 9, 5], [2.3, .25, 13, 9], [1.55, .19, 11, 13], [1.2, .12, 9, 17]]) {
    let prev = null; const n = 60 * len | 0; for (let i = 0; i <= n * 2; i++) { const q = i / (n * 2), t = 1 - q * len, a = a0 + (ns(i * .23, z) * .05 + ns(i * .7, z) * .014) * Math.min(1, q * 5), [c] = at(a, t), r = Math.hypot(c.x - cone.x, c.z - cone.z), o = v(Math.cos(a), .5, Math.sin(a)), sd = v(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(w * (1 - q * .7) * (.7 + ns(i * .9, z + 2) * .5)), k = (1 - q * .8) * (.35 + .65 * ss(-.45, .25, ns(i * .55, z + 7))); c.addScaledVector(o, 9 + r * .002); if (i % 7 === 2) hot.push([c.clone(), 60 + w * 3, .16 * k]);
      if (prev) { const [p0, s0, k0] = prev; for (const [x, kk] of [[p0.clone().sub(s0), k0], [p0.clone().add(s0), k0], [c.clone().add(sd), k], [p0.clone().sub(s0), k0], [c.clone().add(sd), k], [c.clone().sub(sd), k]]) { LP.push(x.x, x.y, x.z); Cl.push(2.1 * kk + .05, .5 * kk * kk + .012, .07 * kk * kk + .008); } } prev = [c, sd, k]; }
  }
  { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(LP, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); add(g, b, lava, { rec: false }); }
  const top = cone.clone().setY(VY + 1750 * .97); bill(g, [[top, 170, .5], ...hot], 1, [.6, .16, .035]);
  // 연기 기둥: 바람에 오른쪽으로 눕는다. 햇빛 받는 쪽은 밝고 밑동은 불빛을 받는다
  const smoke = [], lit = []; for (let i = 0; i < 40; i++) { const t = i / 39, h1 = ns(i * 3.7, 1), h2 = ns(i * 5.3, 9), p = top.clone().add(v(Math.pow(t, 1.6) * 1500 + h1 * (40 + t * 170), 40 + t * 950 + h2 * (20 + t * 120), -t * 300)), r = 95 + t * 330; smoke.push([p, r, .5 - t * .34]); if (i % 2) lit.push([p.clone().add(v(r * .3, r * .32, r * .2)), r * .62, .24 - t * .16]); }
  for (let i = 0; i < 7; i++) smoke.push([cone2.clone().add(v(i * 90, 1000 + i * 120, 0)), 80 + i * 55, .26 - i * .032]);
  bill(g, smoke, 0, [.2, .18, .2]); bill(g, lit, 0, [.62, .46, .4]);
}
