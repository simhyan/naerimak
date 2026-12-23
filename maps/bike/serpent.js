// 설산 뱀길: 아침 눈 덮인 고개. 화산보다 두 배 넘게 꺾이는 뱀 같은 길 → 헤어핀 둘 → 눈 다리 → 짧은 S 굽이 → 헤어핀 → 끝없는 S 굽이 → 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v, fogU } from '../../kit.js';
import { sunAt } from '../../look.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const ZZ = { b0: 985, b1: 1065 }, VY = -820; // 눈 다리, 골짜기 바닥 높이
const OPEN = [[650, 975], [1080, 1470], [2060, 2660]]; // 오른쪽 낭떠러지
const RIDGE = [[650, 975, 1], [975, 1075, 1], [1080, 1470, .7]]; // 왼쪽도 낮게 꺼진 능선
const win = (L, s, e = 7) => { let k = 0; for (const [a, b, w = 1] of L) k = Math.max(k, w * ss(a - e, a + e, s) * (1 - ss(b - e, b + e, s))); return k; };
const oR = s => win(OPEN, s), lwk = s => win(RIDGE, s, 55), oF = s => win(OPEN, s, 45);
const Gd = s => 130 * ss(ZZ.b0 + 1, ZZ.b0 + 15, s) * (1 - ss(ZZ.b1 - 15, ZZ.b1 - 1, s)); // 다리 밑 골
export const def = {
  id: 'serpent', L: 2900, finish: 2780, sun: sunAt(100, 25), Z: ZZ,
  turn: [[80, 0], [140, .9], [200, -.9], [260, .9], [320, -.9], [380, .9], [440, -.9], [500, .9], [560, -.9], [640, 0], [790, .95], [820, 0], [970, -.95], [1075, 0], [1125, -.85], [1175, .85], [1225, -.85], [1275, .85], [1325, -.85], [1375, .85], [1425, -.85], [1475, .85], [1555, 0], [1715, .95], [1785, -.9], [1855, .9], [1975, -.95], [2055, 0], [2115, -.9], [2190, .9], [2245, -.9], [2325, .9], [2390, -.9], [2460, .9], [2520, -.9], [2595, .9], [2665, -.9], [9999, 0]],
  grade: [[25, -.03], [80, -.3], [560, -.25], [975, -.2], [1075, -.1], [1555, -.21], [2055, -.19], [2680, -.16], [2760, -.1], [9999, -.015]],
  wl: [[80, 8.5], [200, 4], [560, 3.1], [975, 2.5], [1070, 1.7], [1555, 2.3], [2055, 2.7], [2660, 2.4], [2720, 3.5], [9999, 4.8]],
  wr: [[80, 8.5], [200, 4], [560, 3.1], [975, 2.5], [1070, 1.7], [1555, 2.3], [2055, 2.7], [2660, 2.4], [2720, 3.5], [9999, 4.8]],
  ramps: [{ s: 632, len: 24, h: 4.4, w: 2.7, u: 0 }, { s: 1548, len: 26, h: 5, w: 2.6, u: 0 }, { s: 2048, len: 26, h: 5.2, w: 2.7, u: 0 }],
  humps: [[2280, 9, 1.0], [2475, 10, 1.1]],
  bump(s, u) {
    let y = fbm(s * .07, u * .15, 2) * .2 * (1 - ss(ZZ.b0 - 10, ZZ.b0, s) * (1 - ss(ZZ.b1, ZZ.b1 + 10, s)));
    if (s > 2060 && s < 2680) y += fbm(s * .2 + 9, u * .4, 2) * .12; // 얼어붙은 바큇자국
    return y;
  },
  open: s => OPEN.some(([a, b]) => s > a + 3 && s < b - 3),
  parts: [
    { dust: [.92, .95, 1], da: .5, rate: 44, bob: .9, snd: 0,
      look: { top: C(.05, .15, .4), mid: C(.27, .44, .7), hor: C(.84, .86, .9), fog: C(.6, .69, .82), fd: .0002, fh: .0011, glow: .8, hs: C(.58, .71, .95), hg: C(.5, .54, .62), hi: 1, sun: C(1, .91, .77), si: 4, cloud: .4, star: 0, ex: .82, amb: .62, env: .7 } }],
  tunnels: [],
  dn: s => oR(s) * .9,
  warm: [20, 300, 640, 1000, 1300, 1600, 2000, 2300, 2600, 2770],
};

export async function build(k, scene, tick) {
  await k.need('snow_c snow_n trail_n crag_c crag_n'); 
  const { T, add, tri, flat, ribbon, Pile, people, boulders, trees, verge, card } = k;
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
  // 꼭짓점 색은 얼룩만 맡고, 바탕색은 재질이 맡는다: 완만한 곳은 눈, 가파른 곳은 바위
  const tone = (s, a, e) => { const n = fbm(s * .05, a * .05 + 2, 3), w = ss(.1, .6, fbm(s * .013 + 11, a * .02, 3)); return [(1 + n * .08 - w * .07) * e, (1 + n * .08 - w * .04) * e, (1 + n * .06) * e]; };
  const track = (s, u, e) => { const n = fbm(s * .08, u * .3 + 5, 3), d = ss(.02, .5, n + .34 * ss(.5, .1, Math.abs(Math.abs(u) - .6)) - .1) * .42; return [(.97 + n * .07) * (1 - d * .34) * e, (.97 + n * .07) * (1 - d * .43) * e, (.99 + n * .06) * (1 - d * .56) * e]; }; // 바퀴에 눌려 흙이 비치는 눈
  const ROCK = [.78, .94, 1.6], CAP = [.84, .88, .95], landM = tri({ c: T.crag_c, n: T.crag_n, k: .075, bump: 1.15, hue: .7, tint: ROCK, cap: [...CAP, .56], top: { c: T.snow_c, n: T.snow_n, k: .13, tint: [.97, .98, 1] } });
  const pathM = flat({ c: T.snow_c, n: T.trail_n, rep: new THREE.Vector2(1 / 5.4, 1 / 5.4), bump: .45, rough: .78, env: .5, spark: 1.4 }), archM = tri({ c: T.crag_c, n: T.crag_n, k: .13, bump: 1.6, hue: .7, side: THREE.DoubleSide }), boulder = tri({ c: T.rock_c, n: T.rock_n, k: .34, bump: 1.2, hue: .7, cap: [...CAP, .55] });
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
    const m = 10; ribbon(G[1], pathM, r.s - r.len, r.s, 1, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, lip = s > r.s - 1.3; return [u * .998, ground(s, u * .996) + .03, ...(lip ? [.42, .6, .95] : track(s, u, 1.02))]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(G[1], pathM, r.s - r.len, r.s, 1, 5, (s, j) => { const t = K.rampAt(s, r.u); return [r.u + sd * (r.w + (4 - j) / 4 * .6), ground(s, r.u + r.w * sd * 1.3) - .3 + (t + .3) * j / 4, ...track(s, j, .9), j * 1.4 * t / 5, s]; }, { cast: 1, flip: sd > 0 });
    const p = new Pile(), y0 = ground(r.s + .1, 0) - .5, y1 = ground(r.s, 0) + .03, q = (u, y) => pos(r.s, u).setY(y); for (let i = 0; i < 6; i++) { const a = r.u - r.w + i / 3 * r.w, b = a + r.w / 3; p.quad(q(b, y0), q(a, y0), q(a, y1), q(b, y1), [.86, .9, .97]); } add(G[1], p.geo(), pathM, { cast: 1 });
  }
  tick();
  // 문: 출발과 결승
  const sign = { txt: 'NAERIMAK 설산 고개', bg: '#123a6b' }; if (!def.cont) k.gate(G[0], 16, 9.3, 9.3, sign); if (!def.mid) k.gate(G[2], F, 5.6, 5.6, { ...sign, txt: '결승' }); // 이어 붙인 맵: 앞 맵은 결승 문, 뒤 맵은 출발 문을 뺀다
  // 관중: 출발과 결승 둑
  const crowd = []; const fan = (s0, s1, n, U0) => { for (let i = 0; i < n; i++) { const s = rr(s0, s1), e = R() < .5 ? -1 : 1, A = rr(U0, U0 + 5), u = e < 0 ? left(s) - .7 - A : right(s) + .7 + A, y = e < 0 ? leftY(s, A) : rightY(s, A); crowd.push({ s, p: pos(s, u).setY(y + 1.2), ry: -K.head(s) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); } };
  if (!def.cont) fan(4, 40, 46, 1.2); const cG0 = crowd.splice(0); fan(F - 60, F + 30, 90, 1.2);
  people(G[0], cG0, card(T.crowd)); people(G[2], crowd, card(T.crowd));
  // 낭떠러지 쪽 말뚝
  const stakes = [[], [], []], grp = s => s < 1100 ? 0 : s < 2100 ? 1 : 2;
  for (let s = 300; s < F; s += 9) if (oR(s) > .9 && !(s > B0 && s < B1)) stakes[grp(s)].push({ s, p: pos(s, right(s) + .62).setY(ground(s, right(s) + .62) + .45), rz: rr(-.06, .06), rx: rr(-.06, .06), c: (s / 9 | 0) % 3 ? [.55, .045, .035] : [.72, .7, .66] });
  const stG = new THREE.CylinderGeometry(.028, .036, 1.2, 9), stM = new THREE.MeshStandardMaterial({ roughness: .8, envMapIntensity: .5 }); stakes.forEach((l, i) => one2(G[i], stG, stM, l, { cast: 1 }));
  // 돌: 길가의 굳은 용암 덩이, 비탈의 화산탄
  const st = [[], [], []];
  for (let i = 0; i < 480; i++) {
    const s = rr(8, F + 60), e = R(); let u, y, q;
    if (e < .45) { q = rr(.2, .7); u = left(s) - rr(.5, 1.5); y = on(s, -1, Math.max(.8, left(s) - .7 - u)); }
    else if (e < .65) { if (oR(s) > .2) continue; q = rr(.2, .6); u = right(s) + rr(.5, 1.6); y = on(s, 1, Math.max(0, u - right(s) - .7)); }
    else { if (lwk(s) > .3) continue; const A = rr(4, 70); q = rr(.6, 3.2) * (1 + A / 60); const Af = far(s, -1, A); u = left(s) - .7 - Af; y = on(s, -1, Af); }
    if (s > B0 - 4 && s < B1 + 4) continue;
    st[grp(s)].push({ s, p: pos(s, u).setY(y + q * .06), k: q * (e < .65 ? .7 : 1), c: k.shade([.5, .56, .62], rr(.75, 1.15)) });
  }
  st.forEach((l, i) => boulders(G[i], l, boulder));
  [[4, 1100], [1100, 2100], [2100, L - 4]].forEach(([a, b], i) => verge(G[i], a, b, { mat: boulder, c: [.5, .56, .62], gc: [1.35, 1.12, .8], q: [3, 3, 1], k: .4, L: s => left(s) - .45, R: s => (oR(s) > .5 ? er(s) - .1 : right(s) + .45), y: (s, u) => u < left(s) - .7 ? on(s, -1, left(s) - .7 - u) : u > right(s) + .7 && oR(s) < .5 ? on(s, 1, u - right(s) - .7) : ground(s, u), '-1': { n: 2.2, kx: .24, g: .8, w: .9 }, 1: { n: 1.8, kx: .2, g: .7, w: .8, cut: s => oR(s) > .3 }, skip: s => s > B0 - 3 && s < B1 + 3 || K.rampAt(s, 0) > .05 }));
  // 비탈의 전나무: 눈을 뒤집어쓰고 무리 지어 선다
  const wood = []; for (let i = 0; i < 2600; i++) { const s = rr(20, F + 60), e = R() < .7 ? -1 : 1; if (e < 0 ? lwk(s) > .25 : oF(s) > .15) continue; const a = rr(11, 120), t = ns(s * .017 + 3, a * .025) * .5 + .5; if (R() > ss(.36, .7, t) * ss(8, 32, a)) continue; const A = far(s, e, a); wood.push({ s, p: pos(s, e < 0 ? left(s) - .7 - A : right(s) + .7 + A).setY(on(s, e, A) - .2), h: rr(4.5, 12), c: [2.3, 2.5, 3.1] }); } await trees(G[3], 'fir', wood);
  tick();
  await farLand(k, G[3]); tick();
  return { vis: [[G[0], -1e9, 1250], [G[1], 560, 2230], [G[2], 1450, 1e9], [G[3], -1e9, 1e9]] };
}

// 멀리: 골짜기 바닥과 둘레 산줄기
async function farLand(k, g) {
  const M = pos(1450, 0), pts = []; for (let s = 0; s <= def.L; s += 80) pts.push(pos(s, 0)); const near = (x, z) => { let n = 1e9; for (const p of pts) n = Math.min(n, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(n); };
  await k.peaks(g, { at: M, ox: 2300, oz: 700, rock: [.8, .96, 1.62], top: [.86, .9, .97], line: [.66, .8], hi: [VY + 500, .00012], amp: (x, z) => ss(700, 2600, near(x, z)), y: (x, z, h) => VY + fbm(x * .002, z * .002, 4) * 28 + Math.pow(h, 1.7) * (1750 + 900 * fbm(x * .0004 + 3, z * .0004, 2)) * ss(800, 3700, near(x, z)),
    col: (x, z, y) => { const w = ss(-.06, .1, fbm(x * .0021, z * .0021, 4) + fbm(x * .011, z * .011, 2) * .35) * ss(420, 180, y - VY), e = .97 + fbm(x * .004 + 3, z * .004, 3) * .16; return [mix(1, .14, w) * e, mix(1, .18, w) * e, mix(1, .17, w) * e]; } }); // 골짜기의 어두운 전나무 숲
}
