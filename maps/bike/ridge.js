// 구름 능선: 구름바다 위로 솟은 칼날 같은 눈 능선. 양쪽이 다 구름 속으로 꺼진다
// 넓은 어깨 → 완만한 S 능선 → 눈처마 점프 → 칼날 능선(가장 좁음) → 봉우리 넘기 → 급한 내리꽂기 → 구름 바로 위 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v } from '../../kit.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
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
  id: 'ridge', L: 2900, finish: 2780,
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
      look: { top: C(.02, .1, .42), mid: C(.12, .34, .78), hor: C(.6, .78, 1), fog: C(.66, .8, .98), fd: .00007, hs: C(.5, .68, 1), hg: C(.4, .5, .72), hi: 1.0, sun: C(1, .95, .86), si: 3.3, dir: v(.5, .4, -1), cloud: .12, star: 0, ex: .8, env: .7 } }],
  tunnels: [],
  dn: s => oR(s) * .9,
  warm: [20, 300, 640, 1000, 1300, 1600, 2000, 2300, 2600, 2770],
};

export async function build(k, scene, tick) {
  const { T, add, tri, ribbon, Pile, frameAt, people, card, blob, bill } = k;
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
  const snow = (s, u, e) => { const n = fbm(s * .05, u * .05 + 2, 3), w = ss(.3, .75, fbm(s * .011 + 11, u * .018, 3)) * .5; return [(.78 + n * .06 - w * .09) * e, (.83 + n * .06 - w * .06) * e, (.93 + n * .04) * e]; }; // 바람 무늬가 진 눈: 그늘은 푸르게
  const packed = (s, u, e) => { const n = fbm(s * .08, u * .3 + 5, 3), tr = ss(.2, 0, Math.abs(Math.abs(u) - .45)) * .07; return [(.8 + n * .06 - tr) * e, (.84 + n * .06 - tr * .8) * e, (.93 + n * .04 - tr * .4) * e]; };
  const face = (s, h, e = 1) => { const st = ns(h * .22 + fbm(s * .015, h * .04, 2) * 2.5, 3) * .5 + .5, sn = ss(.34, .62, fbm(s * .017 + 4, h * .022, 3) + .5 - .25 * ss(-30, -220, h)); return [0, 1, 2].map(i => mix(mix([.26, .27, .3][i], [.46, .47, .5][i], st), [.8, .85, .95][i], sn) * e); }; // 가파른 벼랑: 눈 사이로 검은 바위 띠
  const WH = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WH.needsUpdate = true;
  const snowM = tri({ c: WH, n: T.snow_n, k: .14, bump: .9, hue: 0, rough: .62 }), cliffM = tri({ c: WH, n: T.rock_n, k: .06, bump: 1.5, hue: 0, rough: .8 }), boulder = tri({ c: T.rock_c, n: T.rock_n, k: .3, bump: 1.1, rough: 1, hue: .5 }); boulder.envMapIntensity = .25;
  const NL = 18, NM = 9, NR = 22;
  const sideL = (s, j) => { const t = (NL - 1 - j) / (NL - 1), A = far(s, -1, .8 + 620 * t * t + ss(.85, 1, t) * 380), l = left(s), y = mix(leftY(s, A), vy(s) - 130, ss(.9, 1, t)), e = 1 - .2 * ss(20, 260, A); return [l - .7 - A, y, ...snow(s, A, e * (1 - .22 * ss(5, 80, base(s) - y)))]; };
  const road = (s, j) => { const q = j / (NM - 1), u = mix(left(s) - .7, right(s) + .7, q), m = Math.abs(q - .5) * 2; return [u, ground(s, u) - (m > .95 ? .05 : 0), ...packed(s, u, 1 - m * .05)]; };
  const sideR = (s, j) => {
    const t = j / (NR - 1), o = mix(oR(s), oF(s), ss(.02, .35, t)), r = right(s), g0 = ground(s, r + .7), Dc = Math.max(60, base(s) - vy(s) + 130);
    const h = -Dc * Math.pow(t, 1.4), Ac = -h * .34 + (j ? fbm(s * .05 + 9, h * .03, 4) * Math.min(14, -h * .25) + Math.abs(ns(h * .2, s * .02)) * Math.min(3, -h * .2) : 0) + ss(.85, 1, t) * 380, yc = g0 + h - (j ? .1 : 0);
    const Ab = 420 * t * t + ss(.85, 1, t) * 300, yb = mix(rightY(s, Ab), vy(s) - 130, ss(.88, 1, t));
    const A = mix(Ab, Ac, o), y = mix(yb, yc, o), c = face(s, y - g0, 1 - .12 * ss(0, 260, -h) * o), w = snow(s, A, 1), q = o * ss(.5, 3, g0 - y); // 맨 위 눈처마는 눈빛 그대로
    return [r + .7 + far(s, 1, A), y, ...c.map((x, i) => mix(w[i], x, q))];
  };
  // 큰 땅은 240m씩 묶어 그리기 횟수를 줄인다
  const big = (g, mat, s0, s1, ds, M, f, len = 240) => {
    const n = Math.ceil((s1 - s0) / ds) + 1, P = new Float32Array(n * M * 3), Cc = new Float32Array(n * M * 3), p = v(0, 0, 0);
    for (let i = 0; i < n; i++) { const s = Math.min(s1, s0 + i * ds); for (let j = 0; j < M; j++) { const r = f(s, j), q = i * M + j; pos(s, r[0], 0, p); P.set([p.x, r[1], p.z], q * 3); Cc.set([r[2], r[3], r[4]], q * 3); } }
    const idx = (a, b) => { const x = []; for (let i = a; i < b; i++) for (let j = 0; j < M - 1; j++) { const q = i * M + j; x.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); } return x; };
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(P, 3)); w.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); w.setIndex(idx(0, n - 1)); w.computeVertexNormals();
    const step = Math.round(len / ds); for (let a = 0; a < n - 1; a += step) { const b = Math.min(n - 1, a + step), q = new THREE.BufferGeometry(), bx = new THREE.Box3(); for (const k in w.attributes) q.setAttribute(k, w.attributes[k]); q.setIndex(idx(a, b)); for (let i = a * M; i < (b + 1) * M; i++) bx.expandByPoint(p.fromArray(P, i * 3)); q.boundingBox = bx; q.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); add(g, q, mat); }
  };
  big(G[3], snowM, 0, L, 1.5, NL + NM, (s, j) => j < NL ? sideL(s, j) : road(s, j - NL)); tick();
  big(G[3], cliffM, 0, L, 2, NR, sideR); tick();
  // 점프대: 바람이 쌓아 올린 눈처마
  for (const r of K.RAMPS) {
    const m = 10; ribbon(G[1], snowM, r.s - r.len, r.s, 1, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, lip = s > r.s - 1.3; return [u * .998, ground(s, u * .996) + .03, ...(lip ? [.95, .3, .12] : snow(s, u, 1.04))]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(G[1], snowM, r.s - r.len, r.s, 1, 5, (s, j) => { const t = K.rampAt(s, r.u); return [r.u + sd * (r.w + (4 - j) / 4 * .6), ground(s, r.u + r.w * sd * 1.3) - .3 + (t + .3) * j / 4, ...snow(s, j, .92), j * 1.4 * t / 5, s]; }, { cast: 1, flip: sd > 0 });
    const p = new Pile(), y0 = ground(r.s + .1, 0) - .5, y1 = ground(r.s, 0) + .03, q = (u, y) => pos(r.s, u).setY(y); for (let i = 0; i < 6; i++) { const a = r.u - r.w + i / 3 * r.w, b = a + r.w / 3; p.quad(q(b, y0), q(a, y0), q(a, y1), q(b, y1), [.72, .8, .92]); } add(G[1], p.geo(), snowM, { cast: 1 });
  }
  tick();
  // 문: 출발과 결승
  const gate = (s, wd) => { const p = new Pile(), Fr = frameAt(s, 0, 0, 1), y = ground(s, 0) - base(s), D = [.06, .055, .055], BAND = [.75, .08, .06]; for (const e of [-1, 1]) p.box(Fr, -.35, .35, y - 1.5, y + 4.6, e * wd - .35, e * wd + .35, D); p.box(Fr, -.4, .4, y + 4.1, y + 5.2, -wd - .4, wd + .4, BAND); const n = Math.round(wd * 3.6); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const z = -wd + .5 + i * (2 * wd - 1) / n, c = (i + j) % 2 ? [.78, .76, .72] : [.03, .03, .03]; p.box(Fr, -.43, .43, y + 4.15 + j * .5, y + 4.65 + j * .5, z, z + (2 * wd - 1) / n, c); } for (const e of [-1, 1]) for (let j = 0; j < 4; j++) p.box(Fr, -.37, .37, y + .4 + j, y + .75 + j, e * wd - .37, e * wd + .37, BAND); return p.geo(); };
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }); add(G[0], gate(16, 9.3), gm, { cast: 1 }); add(G[2], gate(F, 5.6), gm, { cast: 1 });
  // 관중: 출발과 결승 둑
  const crowd = []; const fan = (s0, s1, n, U0) => { for (let i = 0; i < n; i++) { const s = rr(s0, s1), e = R() < .5 ? -1 : 1, A = rr(U0, U0 + 2.5), u = e < 0 ? left(s) - .7 - A : right(s) + .7 + A, y = e < 0 ? leftY(s, A) : rightY(s, A); crowd.push({ s, p: pos(s, u).setY(y + 1.2), ry: -K.head(s) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); } };
  fan(4, 40, 40, .4); const cG0 = crowd.splice(0); fan(F - 50, F + 30, 80, .4);
  people(G[0], cG0, card(T.crowd)); people(G[2], crowd, card(T.crowd));
  // 낭떠러지 쪽 길잡이 깃대: 붉은 대나무 장대, 칼날 능선에서는 촘촘히
  const stakes = [[], [], []], grp = s => s < 1100 ? 0 : s < 2100 ? 1 : 2;
  for (let s = 240; s < F; s += knf(s) > .5 ? 7 : 12) if (oR(s) > .9) stakes[grp(s)].push({ s, p: pos(s, right(s) + .62).setY(ground(s, right(s) + .62) + .55), rz: rr(-.08, .08), rx: rr(-.08, .08), c: (s / 3 | 0) % 3 ? [.8, .1, .07] : [.95, .55, .08] });
  const stG = new THREE.CylinderGeometry(.035, .045, 1.5, 5), stM = new THREE.MeshStandardMaterial({ roughness: .7 }); stakes.forEach((l, i) => one2(G[i], stG, stM, l, { cast: 1 }));
  // 눈 위로 드러난 바위: 길가의 작은 돌과 비탈의 검은 바위 이빨
  const stones = [blob(4, .42, 3), blob(2, .5, 17)], st = [0, 1, 2].map(() => [[], []]);
  for (let i = 0; i < 380; i++) {
    const s = rr(8, F + 60), e = R(); let u, y, q;
    if (e < .3) { q = rr(.15, .5); u = left(s) - rr(.6, 1.6); y = leftY(s, Math.max(0, left(s) - .7 - u)); }
    else if (e < .4) { if (oR(s) > .2) continue; q = rr(.2, .6); u = right(s) + rr(.6, 1.8); y = rightY(s, Math.max(0, u - right(s) - .7)); }
    else { const A = rr(10, 150); q = rr(.8, 3.6) * (1 + A / 70); const Af = far(s, -1, A); u = left(s) - .7 - Af; y = leftY(s, Af) - q * .25; }
    st[grp(s)][e < .4 ? 0 : 1].push({ s, p: pos(s, u).setY(y + q * .05), ry: rr(0, 6), rx: rr(-.4, .4), k: q, sy: q * rr(.6, 1.2), c: face(s, -i * 3, rr(.5, .8)).map((x, n) => Math.min(x, [.5, .51, .55][n])) });
  }
  st.forEach((l, gi) => l.forEach((x, i) => one2(G[gi], stones[i], boulder, x, { cast: i === 0, rec: 1 })));
  tick();
  // 능선 자락에 걸린 구름 뭉치와 마루를 넘는 눈보라
  const puffs = [];
  for (let s = 0; s < L; s += 34) for (const sd of [-1, 1]) { const A = (base(s) - vy(s)) * (sd < 0 ? 1.15 : .5) + rr(-40, 60), p = pos(s + rr(-15, 15), sd * (far(s, sd, A) + 6)); puffs.push([p.setY(vy(s) + rr(-20, 8)), rr(60, 120), rr(.35, .6)]); }
  bill(G[3], puffs, false, [1.5, 1.55, 1.65]);
  const spin = []; for (let s = 260; s < F; s += rr(26, 60)) if (oR(s) > .9) spin.push([pos(s, right(s) + rr(1.5, 5)).setY(ground(s, right(s)) + rr(.3, 1.6)), rr(3, 7), rr(.1, .22)]);
  bill(G[3], spin, false, [1.5, 1.55, 1.65]);
  tick();
  farLand(k, G[3]); tick();
  return { vis: [[G[0], -1e9, 1250], [G[1], 560, 2230], [G[2], 1450, 1e9], [G[3], -1e9, 1e9]] };
}

// 멀리: 발아래 끝없이 깔린 구름바다와 그 위로 고개를 내민 흰 봉우리들
function farLand(k, g) {
  const { T, add, tri } = k, M = pos(1450, 0);
  { // 구름바다: 뭉게뭉게 부푼 윗면. 골은 푸른 그늘
    const S = 16000, n = 380, q = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), a = q.attributes.position, col = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i) + M.x, z = a.getZ(i) + M.z, w = fbm(x * .0006 + 4, z * .0006, 2) * 900;
      const b = Math.abs(ns((x + w) * .0011, (z - w) * .0011)) * .58 + Math.abs(ns(x * .0034 + 9, z * .0034 + w * .001)) * .3 + Math.abs(ns(x * .009 + 3, z * .009)) * .12, sw = fbm(x * .00025, z * .00025 + 7, 2);
      a.setY(i, lvl(x, z) - 42 + b * 95 + sw * 40); const e = ss(.05, .5, b);
      col.set([mix(.5, .95, e), mix(.62, .96, e), mix(.86, 1, e)], i * 3);
    }
    a.needsUpdate = true; q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.computeVertexNormals();
    const m = add(g, q, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: .9 }), { rec: false }); m.position.set(M.x, 0, M.z); m.updateMatrix();
  }
  const WH = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WH.needsUpdate = true; const land = tri({ c: WH, n: T.rock_n, k: .004, bump: 1.6, hue: 0, rough: .8 });
  const peak = (o, H, Rb, sd) => { // 뾰족한 눈 봉우리: 골마다 바위가 드러난다
    const n = 96, m = 26, P = [], Cc = [], I = [];
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const a = i / n * 6.2832, t = j / m, ca = Math.cos(a), sa = Math.sin(a), rid = Math.pow(1 - Math.abs(ns(ca * 2.2 + sd, sa * 2.2 - sd)), 1.6) * .65 + Math.pow(1 - Math.abs(ns(ca * 5.3 - sd, sa * 5.3 + sd * 2 + t * 1.5)), 2) * .45, gul = fbm(ca * 6 + sd, sa * 6 + t * 5, 4);
      const r = Rb * Math.pow(1 - t, 1.25) * (.6 + .75 * rid + .22 * gul) + (j === m ? 0 : 4), y = H * (1 - Math.pow(1 - t, 1.7)) * (.82 + .22 * rid + .1 * gul * (1 - t)) - 60;
      const lean = Rb * .22 * t * t; P.push(o.x + ca * r + Math.cos(sd) * lean, lvl(o.x, o.z) + y, o.z + sa * r + Math.sin(sd) * lean); const sn = ss(.3, .62, .5 + gul * .9 + rid * .25 - .28 * t), e = .88 + gul * .25; Cc.push(mix(.2, .8, sn) * e, mix(.22, .85, sn) * e, mix(.28, .95, sn) * e);
      if (j < m && i < n) { const q = j * (n + 1) + i; I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
    }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); b.setIndex(I); b.computeVertexNormals(); add(g, b, land, { rec: false });
  };
  const E = pos(def.L, 0), f = K.dirF(def.L), r = K.dirR(def.L), S0 = pos(0, 0);
  peak(v(E.x + f.x * 1500 + r.x * 300, 0, E.z + f.z * 1500 + r.z * 300), 760, 1100, 2); // 능선이 이어지는 다음 봉우리
  peak(v(S0.x - 700, 0, S0.z + 1100), 1250, 1500, 8); // 떠나온 꼭대기
  const R = K.rnd(77); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.2832 + R() * .4, d = 4300 + R() * 2800; peak(v(M.x + Math.cos(a) * d, 0, M.z + Math.sin(a) * d * .9), 500 + R() * 1000, 1100 + R() * 1300, 11 + i * 3); }
}
