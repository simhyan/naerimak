// 구름 능선: 구름바다 위로 솟은 칼날 같은 눈 능선. 양쪽이 다 구름 속으로 꺼진다
// 넓은 어깨 → 완만한 S 능선 → 눈처마 점프 → 칼날 능선(가장 좁음) → 봉우리 넘기 → 급한 내리꽂기 → 구름 바로 위 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v, fogU } from '../../kit.js';
import { sunAt, AIR, airOf } from '../../look.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const TOP = -8, CLOUD = [.62, .72, .88]; // 구름 윗면(lvl 기준)과 그늘진 구름 빛
const DEEP = 105; // 구름바다는 길보다 이만큼 아래에서 길을 따라 함께 낮아진다
let lvl = () => -600; // 그 자리의 구름바다 높이(x, z). build에서 길에 맞춰 정한다
const mkLvl = () => { const A = pos(0, 0), B = pos(def.L, 0), dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz), N = 48, lo = new Float32Array(N).fill(1e9), p = pos(0, 0);
  for (let s = 0; s <= def.L; s += 4) { pos(s, 0, 0, p); const i = clamp(Math.floor(((p.x - A.x) * dx + (p.z - A.z) * dz) / len / len * N), 0, N - 1); lo[i] = Math.min(lo[i], base(s)); }
  for (let i = 1; i < N; i++) if (lo[i] > 1e8) lo[i] = lo[i - 1]; let a = new Float32Array(N); for (let i = 0; i < N; i++) { let m = 1e9; for (let k = -2; k <= 2; k++) m = Math.min(m, lo[clamp(i + k, 0, N - 1)]); a[i] = m - DEEP; }
  for (let q = 0; q < 3; q++) { const b = new Float32Array(N); for (let i = 0; i < N; i++) b[i] = (a[clamp(i - 1, 0, N - 1)] + a[i] + a[clamp(i + 1, 0, N - 1)]) / 3; a = b; } a[N - 1] = Math.min(a[N - 1], lo[N - 1] - DEEP);
  lvl = (x, z) => { const t = clamp(((x - A.x) * dx + (z - A.z) * dz) / len / len * N - .5, 0, N - 1.001), i = t | 0; return mix(a[i], a[i + 1], t - i); }; };
const OPEN = [[230, 1010], [1050, 1690], [1730, 2700]]; // 오른쪽 낭떠러지
const KNIFE = [1080, 1500]; // 칼날 능선
const win = (L, s, e = 7) => { let k = 0; for (const [a, b, w = 1] of L) k = Math.max(k, w * ss(a - e, a + e, s) * (1 - ss(b - e, b + e, s))); return k; };
const oR = s => win(OPEN, s), oF = s => win(OPEN, s, 45), knf = s => win([KNIFE], s, 40);
export const def = {
  id: 'ridge', L: 2900, finish: 2780, sun: sunAt(62, 28),
  turn: [[90, 0], [210, .38], [330, -.42], [450, .36], [560, -.3], [640, 0], [760, .62], [850, -.2], [990, -.62], [1080, 0], [1190, .22], [1300, -.24], [1410, .22], [1500, -.2], [1560, 0], [1680, -.7], [1790, .66], [1900, -.5], [2010, .5], [2080, 0], [2200, .72], [2330, -.72], [2450, .6], [2560, -.55], [2660, .3], [9999, 0]],
  grade: [[25, -.03], [90, -.3], [330, -.24], [560, -.17], [640, -.07], [760, -.3], [990, -.22], [1080, -.08], [1500, -.15], [1560, -.05], [1700, -.33], [2010, -.21], [2080, -.07], [2330, -.3], [2660, -.19], [2760, -.1], [9999, -.015]],
  wl: [[90, 8.5], [210, 4.2], [640, 2.9], [1070, 2.5], [1500, 1.75], [1570, 2.8], [2080, 2.5], [2660, 2.3], [2720, 3.5], [9999, 4.8]],
  wr: [[90, 8.5], [210, 4.2], [640, 2.9], [1070, 2.5], [1500, 1.75], [1570, 2.8], [2080, 2.5], [2660, 2.3], [2720, 3.5], [9999, 4.8]],
  ramps: [{ s: 634, len: 24, h: 4.2, w: 2.6, u: 0 }, { s: 1556, len: 26, h: 5, w: 2.5, u: 0 }, { s: 2076, len: 26, h: 5.2, w: 2.3, u: 0 }],
  humps: [[905, 12, 1.2], [1290, 14, 1.3], [1865, 11, 1.1], [2400, 12, 1.2]], // 능선의 작은 봉우리
  bump(s, u) { return fbm(s * .07, u * .15, 2) * .18 + fbm(s * .22 + 9, u * .5, 2) * .07 - .05 * ss(.5, 0, Math.abs(Math.abs(u) - .45)); }, // 앞사람이 낸 두 줄 자국
  open: s => OPEN.some(([a, b]) => s > a + 3 && s < b - 3),
  parts: [
    { dust: [.96, .98, 1], da: .55, rate: 48, bob: .85, snd: 0,
      look: { top: C(.025, .09, .3), mid: C(.15, .33, .64), hor: C(.62, .76, .92), fog: C(.6, .72, .88), fd: .00013, fh: .0011, glow: .9, hs: C(.56, .7, .95), hg: C(.5, .57, .7), hi: .95, sun: C(1, .92, .8), si: 3.9, cloud: .12, star: 0, ex: .85, env: .7 } }],
  tunnels: [],
  dn: s => oR(s) * .9,
  mist: p => { const y = lvl(p.x, p.z), e = 160; return [y + TOP - p.y, (lvl(p.x + e, p.z) - lvl(p.x - e, p.z)) / e / 2, (lvl(p.x, p.z + e) - lvl(p.x, p.z - e)) / e / 2, 1 / 46, ...CLOUD]; }, // 비탈과 봉우리의 밑동이 구름에 잠긴다
  warm: [20, 300, 640, 1000, 1300, 1600, 2000, 2300, 2600, 2770],
};

export async function build(k, scene, tick) {
  await k.need('snow_c snow_n trail_n crag_c crag_n');
  const { T, add, tri, flat, ribbon, Pile, people, card, boulders, bill } = k;
  const G = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); scene.add(g); return g; }); // 3: 늘 보임
  mkLvl(); const vyA = new Float32Array(def.L + 2); { const p = pos(0, 0); for (let s = 0; s <= def.L + 1; s++) { pos(s, 0, 0, p); vyA[s] = lvl(p.x, p.z); } } const vy = s => vyA[clamp(Math.round(s), 0, def.L + 1)];
  const R = K.rnd(4417), rr = (a, b) => a + (b - a) * R(), L = def.L, F = def.finish;
  const one2 = (g, geo, mat, l, o) => { if (!l.length) return; const m = k.inst(g, geo, mat, l.length, (d, i) => { const e = l[i]; d.position.copy(e.p); d.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0); d.scale.set(e.k, e.sy || e.k, e.k); return e.c; }, o); m.frustumCulled = true; m.computeBoundingSphere(); };
  // 굽이 안쪽에서는 옆 땅을 짧게 (서로 겹치지 않게)
  const kav = new Float32Array(L + 2); { const c = []; for (let s = 0; s <= L + 1; s++) c.push(K.curv(s)); for (let s = 0; s <= L + 1; s++) { let a = 0, n = 0; for (let q = -60; q <= 60; q += 4) { a += c[clamp(s + q, 0, L + 1)]; n++; } kav[s] = a / n; } }
  const ext = (s, sd) => { const q = kav[clamp(Math.round(s), 0, L + 1)] * sd; return q > 0 ? clamp(.6 / q, 25, 900) : 900; }, far = (s, sd, A) => { const e = ext(s, sd); return e * Math.tanh(A / e); };
  // 왼쪽: 바람이 다져 놓은 눈 비탈. 길가는 살짝 솟은 눈턱, 그 너머는 구름까지 미끄러져 내린다
  const leftY = (s, A) => { const g0 = ground(s, left(s) - .7), st = mix(.85, 1.2, knf(s)) * (1 + .22 * fbm(s * .006, 3.3, 2)); return Math.max(vy(s) - 130, g0 + .45 * ss(0, .9, A) * (1 - ss(1.2, 4, A)) - Math.max(0, A - 1.2) * st + fbm(s * .02, A * .02 + 7, 3) * 13 * ss(6, 70, A) + fbm(s * .005, A * .006 + 2, 3) * 30 * ss(40, 260, A)); };
  // 오른쪽 어깨(낭떠러지가 아닌 곳): 넓은 눈밭
  const rightY = (s, A) => { const g0 = ground(s, right(s) + .7); return Math.max(vy(s) - 130, g0 + .5 * ss(0, 1.2, A) - Math.max(0, A - 6) * .5 + fbm(s * .013 + 5, A * .015, 4) * 9 * ss(5, 60, A)); };
  const snow = (s, u, e) => { const n = fbm(s * .05, u * .05 + 2, 3), w = ss(.3, .75, fbm(s * .011 + 11, u * .018, 3)) * .5; return [(.96 + n * .07 - w * .1) * e, (.97 + n * .07 - w * .06) * e, (1 + n * .05 - w * .02) * e]; }; // 바람 무늬가 진 눈: 그늘은 푸르게
  const packed = (s, u, e) => { const n = fbm(s * .08, u * .3 + 5, 3), tr = ss(.2, 0, Math.abs(Math.abs(u) - .45)) * .07; return [(.95 + n * .07 - tr) * e, (.96 + n * .07 - tr * .8) * e, (.98 + n * .05 - tr * .5) * e]; };
  const face = (s, h, e = 1) => { const st = ns(h * .22 + fbm(s * .015, h * .04, 2) * 2.5, 3) * .5 + .5, sn = ss(.34, .62, fbm(s * .017 + 4, h * .022, 3) + .5 - .25 * ss(-30, -220, h)); return [0, 1, 2].map(i => mix([.42, .55, 1.08][i], [.74, .93, 1.85][i], st) * (.85 + sn * .3) * e); }; // 가파른 벼랑: 눈 사이로 검은 바위 띠
  const CAP = [.84, .88, .95], snowM = tri({ c: T.snow_c, n: T.snow_n, k: .13, bump: .8, hue: .6, rough: .8 }), trail = flat({ c: T.snow_c, n: T.trail_n, rep: new THREE.Vector2(1 / 5.4, 1 / 5.4), bump: .42, rough: .78, env: .5, spark: 1.4 });
  const cliffM = tri({ c: T.crag_c, n: T.crag_n, k: .075, bump: 1.5, hue: .7, cap: [...CAP, .5] }), boulder = tri({ c: T.rock_c, n: T.rock_n, k: .34, bump: 1.2, hue: .7, cap: [...CAP, .55] });
  const NL = 18, NM = 9, NR = 22;
  const sideL = (s, j) => { const t = (NL - 1 - j) / (NL - 1), A = far(s, -1, .8 + 620 * t * t + ss(.85, 1, t) * 380), l = left(s), y = mix(leftY(s, A), vy(s) - 130, ss(.9, 1, t)), e = 1 - .2 * ss(20, 260, A); return [l - .7 - A, y, ...snow(s, A, e * (1 - .22 * ss(5, 80, base(s) - y)))]; };
  const road = (s, j) => { const q = j / (NM - 1), u = mix(left(s) - .72, er(s), q), m = Math.abs(q - .5) * 2; return [u, ground(s, u) - (j === NM - 1 ? .03 : 0), ...packed(s, u, 1 - m * .05)]; };
  const er = s => right(s) + .7 + (ns(s * .4, 3) * .28 + ns(s * 1.3, 8) * .12) * oR(s); // 바람에 깎인 오른쪽 끝
  const sideR = (s, j) => {
    const t = j / (NR - 1), o = mix(oR(s), oF(s), ss(.02, .35, t)), r = er(s) - .7, g0 = ground(s, r + .7), Dc = Math.max(60, base(s) - vy(s) + 130);
    const h = -Dc * Math.pow(t, 1.4), Ac = -h * .34 + (j ? fbm(s * .05 + 9, h * .03, 4) * Math.min(14, -h * .25) + Math.abs(ns(h * .2, s * .02)) * Math.min(3, -h * .2) : 0) + ss(.85, 1, t) * 380, yc = g0 + h - (j ? .1 : 0);
    const Ab = 420 * t * t + ss(.85, 1, t) * 300, yb = mix(rightY(s, Ab), vy(s) - 130, ss(.88, 1, t));
    const A = mix(Ab, Ac, o), y = mix(yb, yc, o), c = face(s, y - g0, 1 - .12 * ss(0, 260, -h) * o), q = o;
    return [r + .7 + far(s, 1, A), y, ...c.map(x => mix(.9, x, q))];
  };
  // 큰 땅은 240m씩 묶어 그리기 횟수를 줄인다
  const big = (g, mat, s0, s1, ds, M, f, len = 240) => {
    const n = Math.ceil((s1 - s0) / ds) + 1, P = new Float32Array(n * M * 3), Cc = new Float32Array(n * M * 3), p = v(0, 0, 0);
    for (let i = 0; i < n; i++) { const s = Math.min(s1, s0 + i * ds); for (let j = 0; j < M; j++) { const r = f(s, j), q = i * M + j; pos(s, r[0], 0, p); P.set([p.x, r[1], p.z], q * 3); Cc.set([r[2], r[3], r[4]], q * 3); } }
    const idx = (a, b) => { const x = []; for (let i = a; i < b; i++) for (let j = 0; j < M - 1; j++) { const q = i * M + j; x.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); } return x; };
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(P, 3)); w.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); w.setIndex(idx(0, n - 1)); w.computeVertexNormals();
    const step = Math.round(len / ds); for (let a = 0; a < n - 1; a += step) { const b = Math.min(n - 1, a + step), q = new THREE.BufferGeometry(), bx = new THREE.Box3(); for (const k in w.attributes) q.setAttribute(k, w.attributes[k]); q.setIndex(idx(a, b)); for (let i = a * M; i < (b + 1) * M; i++) bx.expandByPoint(p.fromArray(P, i * 3)); q.boundingBox = bx; q.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); add(g, q, mat); }
  };
  big(G[3], snowM, 0, L, 1.5, NL, sideL); ribbon(G[3], trail, 0, L, 1.5, NM, road); tick();
  big(G[3], cliffM, 0, L, 2, NR, sideR); tick();
  // 점프대: 바람이 쌓아 올린 눈처마
  for (const r of K.RAMPS) {
    const m = 10; ribbon(G[1], trail, r.s - r.len, r.s, 1, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, lip = s > r.s - 1.3; return [u * .998, ground(s, u * .996) + .03, ...(lip ? [.95, .36, .2] : snow(s, u, 1))]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(G[1], trail, r.s - r.len, r.s, 1, 5, (s, j) => { const t = K.rampAt(s, r.u); return [r.u + sd * (r.w + (4 - j) / 4 * .6), ground(s, r.u + r.w * sd * 1.3) - .3 + (t + .3) * j / 4, ...snow(s, j, .92), j * 1.4 * t / 5, s]; }, { cast: 1, flip: sd > 0 });
    const p = new Pile(), y0 = ground(r.s + .1, 0) - .5, y1 = ground(r.s, 0) + .03, q = (u, y) => pos(r.s, u).setY(y); for (let i = 0; i < 6; i++) { const a = r.u - r.w + i / 3 * r.w, b = a + r.w / 3; p.quad(q(b, y0), q(a, y0), q(a, y1), q(b, y1), [.72, .8, .92]); } add(G[1], p.geo(), snowM, { cast: 1 });
  }
  tick();
  // 문: 출발과 결승
  k.gate(G[0], 16, 9.3, 9.3, { txt: 'NAERIMAK 구름 능선', bg: '#8e1a14' }); k.gate(G[2], F, 5.6, 5.6, { txt: '결승', bg: '#8e1a14' });
  // 관중: 출발과 결승 둑
  const crowd = []; const fan = (s0, s1, n, U0) => { for (let i = 0; i < n; i++) { const s = rr(s0, s1), e = R() < .5 ? -1 : 1, A = rr(U0, U0 + 2.5), u = e < 0 ? left(s) - .7 - A : right(s) + .7 + A, y = e < 0 ? leftY(s, A) : rightY(s, A); crowd.push({ s, p: pos(s, u).setY(y + 1.2), ry: -K.head(s) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); } };
  fan(4, 40, 40, .4); const cG0 = crowd.splice(0); fan(F - 50, F + 30, 80, .4);
  people(G[0], cG0, card(T.crowd)); people(G[2], crowd, card(T.crowd));
  // 낭떠러지 쪽 길잡이 깃대: 붉은 대나무 장대, 칼날 능선에서는 촘촘히
  const stakes = [[], [], []], grp = s => s < 1100 ? 0 : s < 2100 ? 1 : 2;
  for (let s = 240; s < F; s += knf(s) > .5 ? 7 : 12) if (oR(s) > .9) stakes[grp(s)].push({ s, p: pos(s, right(s) + .62).setY(ground(s, right(s) + .62) + .55), rz: rr(-.08, .08), rx: rr(-.08, .08), c: (s / 3 | 0) % 3 ? [.6, .045, .03] : [.72, .32, .04] });
  const stG = new THREE.CylinderGeometry(.018, .024, 1.5, 9), stM = new THREE.MeshStandardMaterial({ roughness: .55 }); stakes.forEach((l, i) => one2(G[i], stG, stM, l, { cast: 1 }));
  // 눈 위로 드러난 바위: 길가의 작은 돌과 비탈의 검은 바위 이빨
  const st = [[], [], []];
  for (let i = 0; i < 380; i++) {
    const s = rr(8, F + 60), e = R(); let u, y, q;
    if (e < .3) { q = rr(.15, .5); u = left(s) - rr(.6, 1.6); y = leftY(s, Math.max(0, left(s) - .7 - u)); }
    else if (e < .4) { if (oR(s) > .2) continue; q = rr(.2, .6); u = right(s) + rr(.6, 1.8); y = rightY(s, Math.max(0, u - right(s) - .7)); }
    else { const A = rr(10, 150); q = rr(.8, 3.6) * (1 + A / 70); const Af = far(s, -1, A); u = left(s) - .7 - Af; y = leftY(s, Af) - q * .25; }
    st[grp(s)].push({ s, p: pos(s, u).setY(y + q * .05), k: q, sy: q * rr(.6, 1.1), c: k.shade([.5, .56, .62], rr(.7, 1.1)) });
  }
  st.forEach((l, i) => boulders(G[i], l, boulder));
  tick();
  // 능선 자락에 걸린 구름 뭉치와 마루를 넘는 눈보라
  const puffs = [];
  for (let s = 0; s < L; s += 46) for (const sd of [-1, 1]) { const A = (base(s) - vy(s)) * (sd < 0 ? 1.15 : .5) + rr(-40, 60), p = pos(s + rr(-15, 15), sd * (far(s, sd, A) + 6)); puffs.push([p.setY(vy(s) + rr(-20, 8)), rr(60, 120), rr(.35, .6)]); }
  bill(G[3], puffs, false, [.8, .87, .97]);
  const spin = []; for (let s = 260; s < F; s += rr(26, 60)) if (oR(s) > .9) spin.push([pos(s, right(s) + rr(1.5, 5)).setY(ground(s, right(s)) + rr(.3, 1.6)), rr(3, 7), rr(.1, .22)]);
  bill(G[3], spin, false, [1.2, 1.24, 1.3]);
  tick();
  await farLand(k, G[3]); tick();
  return { vis: [[G[0], -1e9, 1250], [G[1], 560, 2230], [G[2], 1450, 1e9], [G[3], -1e9, 1e9]] };
}

// 멀리: 발아래 끝없이 깔린 구름바다와 그 위로 고개를 내민 흰 봉우리들
async function farLand(k, g) {
  const { add } = k, M = pos(1450, 0), A = pos(0, 0), E = pos(def.L, 0), len = Math.hypot(E.x - A.x, E.z - A.z), fx = (E.x - A.x) / len, fz = (E.z - A.z) / len;
  { // 구름바다: 길 둘레는 촘촘한 그물, 멀수록 성긴 그물. 봉긋봉긋 부푼 뭉치와 그 사이 푸른 골
    const line = (a, b, st, end) => { const x = []; for (let q = a; q <= b; q += st) x.push(q); for (let q = b, d = st; q < end;) { d *= 1.17; q += d; x.push(q); } for (let q = a, d = st; q > -end;) { d *= 1.17; q -= d; x.unshift(q); } return x; };
    const X = line(-620, 620, 15, 8200), Z = line(-500, len + 700, 17, 8600), nx = X.length, nz = Z.length, P = new Float32Array(nx * nz * 3), B = new Float32Array(nx * nz), I = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = A.x + fx * Z[j] - fz * X[i], z = A.z + fz * Z[j] + fx * X[i], w = fbm(x * .0011 + 4, z * .0011, 2) * 420, far = ss(900, 3500, Math.abs(X[i])), r = (f, a, b) => 1 - Math.pow(1 - Math.abs(ns((x + w) * f + a, (z - w) * f + b)), 1.7);
      const b = r(.0019, 0, 5) * .4 + r(.0049, 9, 1) * .33 + r(.0118, 3, 7) * .18 * (1 - far) + r(.026, 6, 2) * .09 * (1 - far), q = j * nx + i, y = lvl(x, z) - 48 + b * 108 + fbm(x * .0003, z * .0003 + 7, 2) * 34;
      P.set([x, y, z], q * 3); B[q] = b; if (j < nz - 1 && i < nx - 1) I.push(q, q + nx, q + 1, q + 1, q + nx, q + nx + 1);
    }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('b', new THREE.BufferAttribute(B, 1)); q.setIndex(I); q.computeVertexNormals(); { const n = q.attributes.normal; let up = 0; for (let i = 0; i < n.count; i += 97) up += n.getY(i); if (up < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; q.setIndex(I); q.computeVertexNormals(); } }
    const m = new THREE.ShaderMaterial({ uniforms: { tB: { value: billow(k.an) }, sun: { value: k.sun }, t: k.time, cL: { value: v(1.3, 1.25, 1.18) }, cS: { value: v(.4, .52, .74) }, ...airOf(fogU) },
      vertexShader: 'attribute float b;varying vec3 w,n,r;varying float vb;void main(){w=(modelMatrix*vec4(position,1.)).xyz;r=w-cameraPosition;n=normal;vb=b;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: AIR + `uniform sampler2D tB;uniform vec3 sun,cL,cS,fc;uniform float t,fd;varying vec3 w,n,r;varying float vb;
void main(){float d=length(r);vec2 p=w.xz+vec2(t*1.1,t*.5);vec4 a=texture2D(tB,p/610.),b=texture2D(tB,p.yx/173.+.3),c=texture2D(tB,p/58.+.6);float nf=1.-smoothstep(250.,1500.,d);
vec2 g=(a.xy*2.-1.)*.5+(b.yx*2.-1.)*.42*(.35+.65*nf)+(c.xy*2.-1.)*.3*nf;vec3 N=normalize(normalize(n)+vec3(g.x,0.,g.y));
float hi=clamp(vb*1.15+(a.w-.5)*.35+(b.w-.5)*.3*(.4+.6*nf)+(c.w-.5)*.16*nf,0.,1.),l=dot(N,sun)*.5+.5;l=smoothstep(.34,1.,l);
float s=max(dot(r/d,sun),0.);s*=s;s*=s;vec3 k=mix(cS,cL,l*mix(.42,1.,smoothstep(.08,.62,hi)));k+=cL*s*(.12+.25*(1.-hi));gl_FragColor=vec4(airMix(k,r,fc,fd),1.);}` });
    m.onBeforeRender = () => {}; add(g, q, m, { rec: false });
  }
  // 봉우리와 둘레의 산줄기: 진짜 알프스 높낮이에서 구름 위로 솟은 데만 보인다. 능선이 이어지는 다음 봉우리와 떠나온 꼭대기는 원뿔 위에 같은 결을 얹는다
  const f = K.dirF(def.L), r = K.dirR(def.L), pts = []; for (let s = 0; s <= def.L; s += 60) pts.push(pos(s, 0));
  const near = (x, z) => { let n = 1e9; for (const p of pts) n = Math.min(n, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(n); };
  const TOPS = [[E.x + f.x * 1500 + r.x * 300, E.z + f.z * 1500 + r.z * 300, 700, 1150], [A.x - 700, A.z + 1100, 1150, 1500]];
  await k.peaks(g, { at: M, ox: 3100, oz: 900, TL: 9800, na: 360, nr: 88, r: [1500, 2050, 9400], k: .0078, rock: [.86, 1.02, 1.62], top: [.84, .88, .95], line: [.6, .77], amp: (x, z) => .55 + .45 * ss(500, 1500, near(x, z)),
    y: (x, z, h) => { const b = lvl(x, z); let y = b - 760 + h * 2050 * ss(1500, 5200, near(x, z)); for (const [cx, cz, H, Rb] of TOPS) { const c = 1 - Math.hypot(x - cx, z - cz) / Rb; if (c > 0) y = Math.max(y, b - 130 + H * Math.pow(c, 1.25) + (h - .6) * H * 1.5 * Math.sqrt(c) * (1 - .55 * c)); } return y; } });
}
// 뭉게구름 결: 이어 붙여도 티가 나지 않는 면 방향 그림
function billow(an) {
  const N = 256, h = new Float32Array(N * N), lat = (f, sd) => { const R = K.rnd(sd), g = Float32Array.from({ length: f * f }, () => R() * 2 - 1); return (x, y) => { x *= f / N; y *= f / N; const i = x | 0, j = y | 0, a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), q = (m, n) => g[(n % f) * f + m % f]; return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), w); }; };
  [[5, 1], [11, .55], [23, .3], [47, .16]].forEach(([f, a], o) => { const n = lat(f, 31 + o); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] += (1 - Math.pow(1 - Math.min(1, Math.abs(n(x, y)) * 1.5), 2)) * a; }); let lo = 9, hi = -9; for (const q of h) { lo = Math.min(lo, q); hi = Math.max(hi, q); }
  const d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = (a, b) => h[((y + b + N) % N) * N + (x + a + N) % N], X = (q(-1, 0) - q(1, 0)) * 5, Y = (q(0, -1) - q(0, 1)) * 5, l = Math.hypot(X, Y, 1); d.set([(X / l * .5 + .5) * 255, (Y / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255, (q(0, 0) - lo) / (hi - lo) * 255], (y * N + x) * 4); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; return t;
}
