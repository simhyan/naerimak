// 설산 뱀길: 아침 눈 덮인 고개. 화산보다 두 배 넘게 꺾이는 뱀 같은 길 → 헤어핀 둘 → 눈 다리 → 짧은 S 굽이 → 헤어핀 → 끝없는 S 굽이 → 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v, fogU } from '../../kit.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const ZZ = { b0: 985, b1: 1065 }, VY = -820; // 눈 다리, 골짜기 바닥 높이
const OPEN = [[650, 975], [1080, 1470], [2060, 2660]]; // 오른쪽 낭떠러지
const RIDGE = [[650, 975, 1], [975, 1075, 1], [1080, 1470, .7]]; // 왼쪽도 낮게 꺼진 능선
const win = (L, s, e = 7) => { let k = 0; for (const [a, b, w = 1] of L) k = Math.max(k, w * ss(a - e, a + e, s) * (1 - ss(b - e, b + e, s))); return k; };
const oR = s => win(OPEN, s), lwk = s => win(RIDGE, s, 55), oF = s => win(OPEN, s, 45);
const Gd = s => 130 * ss(ZZ.b0 + 1, ZZ.b0 + 15, s) * (1 - ss(ZZ.b1 - 15, ZZ.b1 - 1, s)); // 다리 밑 골
export const def = {
  id: 'serpent', L: 2900, finish: 2780, Z: ZZ,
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
      look: { top: C(.1, .25, .58), mid: C(.42, .58, .82), hor: C(.92, .93, .95), fog: C(.72, .78, .88), fd: .00024, hs: C(.72, .8, .95), hg: C(.36, .37, .4), hi: 1.25, sun: C(1, .94, .84), si: 2.9, dir: v(.35, .3, -1), cloud: .45, star: 0, ex: .9, env: .8 } }],
  tunnels: [],
  dn: s => oR(s) * .9,
  warm: [20, 300, 640, 1000, 1300, 1600, 2000, 2300, 2600, 2770],
};

export async function build(k, scene, tick) {
  const { T, add, tri, ribbon, Pile, frameAt, along, people, card, rock, rock2, bill, blob } = k;
  const G = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); scene.add(g); return g; }); // 3: 늘 보임
  const R = K.rnd(913), rr = (a, b) => a + (b - a) * R(), L = def.L, F = def.finish;
  const one2 = (g, geo, mat, l, o) => { if (!l.length) return; const m = k.inst(g, geo, mat, l.length, (d, i) => { const e = l[i]; d.position.copy(e.p); d.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0); d.scale.set(e.k, e.sy || e.k, e.k); return e.c; }, o); m.frustumCulled = true; m.computeBoundingSphere(); };
  // 굽이 안쪽에서는 옆 땅을 짧게 (서로 겹치지 않게)
  const kav = new Float32Array(L + 2); { const c = []; for (let s = 0; s <= L + 1; s++) c.push(K.curv(s)); for (let s = 0; s <= L + 1; s++) { let a = 0, n = 0; for (let q = -60; q <= 60; q += 4) { a += c[clamp(s + q, 0, L + 1)]; n++; } kav[s] = a / n; } }
  const ext = (s, sd) => { const q = kav[clamp(Math.round(s), 0, L + 1)] * sd; return q > 0 ? clamp(.6 / q, 25, 700) : 700; }, far = (s, sd, A) => { const e = ext(s, sd); return e * Math.tanh(A / e); };
  // 왼쪽: 화산재 비탈(위로 솟음) 또는 능선(아래로 꺼짐)
  const leftY = (s, A) => {
    const g0 = ground(s, left(s) - .7), w = lwk(s);
    const yW = Math.max(VY + 10, g0 + 1.2 * ss(0, 2.2, A) + 16 * ss(2, 45, A) * (1 + .6 * fbm(s * .008, 2.2, 2)) + fbm(s * .006, A * .007 + 3, 4) * 34 * ss(20, 160, A) + fbm(s * .02, A * .02 + 8, 3) * 6 * ss(4, 40, A) - Math.max(0, A - 70) * .45);
    const yR = Math.max(VY + 20, g0 - .3 * ss(0, 1.2, A) - Math.max(0, A - 1) * .62 + fbm(s * .02, A * .02 + 7, 3) * 12 * ss(4, 60, A));
    return mix(yW, yR, w);
  };
  const rightY = (s, A) => { const g0 = ground(s, right(s) + .7); return Math.max(VY + 5, g0 + .9 * ss(0, 1.5, A) + 2.6 * ss(2, 14, A) + fbm(s * .013 + 5, A * .015, 4) * 10 * ss(5, 60, A) - Math.max(0, A - 35) * .55); };
  const ash = (s, u, e) => { const n = fbm(s * .05, u * .05 + 2, 3), r = ss(.25, .7, fbm(s * .013 + 11, u * .02, 3)) * .5; return [(.8 + n * .06 - r * .06) * e, (.84 + n * .06 - r * .05) * e, (.92 + n * .05) * e]; };
  const dirt = (s, u, e) => { const n = fbm(s * .08, u * .3 + 5, 3), sn = ss(.55, 1.05, Math.abs(u) / (right(s) + .7) + fbm(s * .04, u, 2) * .25); return [mix(.47 + n * .06, .8, sn) * e, mix(.45 + n * .06, .84, sn) * e, mix(.46 + n * .05, .92, sn) * e]; };
  const rockC = (s, h, e = 1) => { const st = ns(h * .25 + fbm(s * .015, h * .04, 2) * 2.5, 3) * .5 + .5, ox = ss(.3, .75, fbm(s * .02 + 4, h * .03, 3)); return [0, 1, 2].map(i => mix(mix([.34, .35, .38][i], [.52, .53, .56][i], st), [.9, .93, 1][i], ox * .8) * e); };
  const WH = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WH.needsUpdate = true; // 눈은 무늬 없이 색만
  const ashM = tri({ c: WH, n: T.snow_n, k: .14, bump: .9, hue: 0, rough: .7 }), cliffM = tri({ c: T.rock_c, n: T.rock_n, k: .06, bump: 1.6, hue: .8 }), boulder = tri({ c: T.rock_c, n: T.rock_n, k: .3, bump: 1.1, rough: 1, hue: .5 }); boulder.envMapIntensity = .25;
  const NL = 16, NM = 9, NR = 22;
  const sideL = (s, j) => { const t = (NL - 1 - j) / (NL - 1), A = far(s, -1, .8 + 330 * t * t + ss(.85, 1, t) * 350), l = left(s); let y = mix(leftY(s, A), VY + 6, ss(.85, 1, t)); const gd = Gd(s); if (gd > .01) y = Math.min(y, base(s) - gd - fbm(s * .1, A * .1, 2) * 3 * ss(0, 20, gd)); const e = 1 - .25 * ss(20, 200, A); return [l - .7 - A, y, ...ash(s, A, e * (1 - .35 * ss(5, 60, base(s) - y)))]; };
  const road = (s, j) => { const q = j / (NM - 1), u = mix(left(s) - .7, right(s) + .7, q), m = Math.abs(q - .5) * 2, w = ss(.15, .0, Math.abs(Math.abs(u) - .9)) * .12; return [u, ground(s, u) - (m > .95 ? .06 : 0), ...dirt(s, u, 1 + w - m * .1)]; };
  const sideR = (s, j) => {
    const t = j / (NR - 1), o = mix(oR(s), oF(s), ss(.02, .35, t)), r = right(s), g0 = ground(s, r + .7), Dc = Math.max(40, base(s) - VY);
    const h = -Dc * Math.pow(t, 1.45), Ac = -h * .2 + (j ? fbm(s * .05 + 9, h * .03, 4) * Math.min(16, -h * .25) + Math.abs(ns(h * .2, s * .02)) * Math.min(3, -h * .2) : 0) + ss(.8, 1, t) * 420, yc = g0 + h - (j ? .1 : 0);
    const Ab = 300 * t * t + ss(.85, 1, t) * 250, yb = mix(rightY(s, Ab), VY + 3, ss(.85, 1, t));
    let A = mix(Ab, Ac, o), y = mix(yb, yc, o); const gd = Gd(s); if (j && gd > .01) y = Math.min(y, base(s) - gd);
    return [r + .7 + far(s, 1, A), y, ...rockC(s, y - g0, j ? 1 - .3 * ss(0, 200, -h) * o : .8)];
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
  for (const [a, b] of [[0, B0], [B1, L]]) big(G[3], ashM, a, b, 1.5, NL + NM, (s, j) => j < NL ? sideL(s, j) : road(s, j - NL));
  big(G[3], ashM, B0, B1, 1.5, NM, road); big(G[3], ashM, B0, B1, 1.5, NL, sideL);
  big(G[3], cliffM, 0, L, 2, NR, sideR); tick();
  // 바위 다리 밑: 가운데가 얇은 자연 아치
  ribbon(G[1], rock2, B0, B1, 1, 13, (s, j) => { const t = (s - B0) / (B1 - B0), Tb = Math.min(Gd(s) + 2, 4.5 + 90 * Math.pow(Math.abs(2 * t - 1), 5)) + fbm(s * .2, j * .5, 2) * 1.2, a = Math.PI * j / 12, l = left(s) - .7, r = right(s) + .7, c = (l + r) / 2, w = (r - l) / 2, u = c - Math.cos(a) * w * (1 + .3 * Math.sin(a)), y = ground(s, u) - Tb * Math.pow(Math.sin(a), .6); return [u, y, ...rockC(s, y - base(s), .75)]; });
  // 점프대: 검은 재를 다져 쌓은 둔덕
  for (const r of K.RAMPS) {
    const m = 10; ribbon(G[1], ashM, r.s - r.len, r.s, 1, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, lip = s > r.s - 1.3; return [u * .998, ground(s, u * .996) + .03, ...(lip ? [.15, .35, .8] : ash(s, u, 1.05))]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(G[1], ashM, r.s - r.len, r.s, 1, 5, (s, j) => { const t = K.rampAt(s, r.u); return [r.u + sd * (r.w + (4 - j) / 4 * .6), ground(s, r.u + r.w * sd * 1.3) - .3 + (t + .3) * j / 4, ...ash(s, j, .9), j * 1.4 * t / 5, s]; }, { cast: 1, flip: sd > 0 });
    const p = new Pile(), y0 = ground(r.s + .1, 0) - .5, y1 = ground(r.s, 0) + .03, q = (u, y) => pos(r.s, u).setY(y); for (let i = 0; i < 6; i++) { const a = r.u - r.w + i / 3 * r.w, b = a + r.w / 3; p.quad(q(b, y0), q(a, y0), q(a, y1), q(b, y1), [.75, .8, .88]); } add(G[1], p.geo(), ashM, { cast: 1 });
  }
  tick();
  // 문: 출발과 결승
  const gate = (s, wd) => { const p = new Pile(), Fr = frameAt(s, 0, 0, 1), y = ground(s, 0) - base(s), D = [.06, .055, .055], BAND = [.05, .2, .5]; for (const e of [-1, 1]) p.box(Fr, -.35, .35, y - 1.5, y + 4.6, e * wd - .35, e * wd + .35, D); p.box(Fr, -.4, .4, y + 4.1, y + 5.2, -wd - .4, wd + .4, BAND); const n = Math.round(wd * 3.6); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const z = -wd + .5 + i * (2 * wd - 1) / n, c = (i + j) % 2 ? [.78, .76, .72] : [.03, .03, .03]; p.box(Fr, -.43, .43, y + 4.15 + j * .5, y + 4.65 + j * .5, z, z + (2 * wd - 1) / n, c); } for (const e of [-1, 1]) for (let j = 0; j < 4; j++) p.box(Fr, -.37, .37, y + .4 + j, y + .75 + j, e * wd - .37, e * wd + .37, BAND); return p.geo(); };
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }); if (!def.cont) add(G[0], gate(16, 9.3), gm, { cast: 1 }); if (!def.mid) add(G[2], gate(F, 5.6), gm, { cast: 1 }); // 이어 붙인 맵: 앞 맵은 결승 문, 뒤 맵은 출발 문을 뺀다
  // 관중: 출발과 결승 둑
  const crowd = []; const fan = (s0, s1, n, U0) => { for (let i = 0; i < n; i++) { const s = rr(s0, s1), e = R() < .5 ? -1 : 1, A = rr(U0, U0 + 5), u = e < 0 ? left(s) - .7 - A : right(s) + .7 + A, y = e < 0 ? leftY(s, A) : rightY(s, A); crowd.push({ s, p: pos(s, u).setY(y + 1.2), ry: -K.head(s) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); } };
  if (!def.cont) fan(4, 40, 46, 1.2); const cG0 = crowd.splice(0); fan(F - 60, F + 30, 90, 1.2);
  people(G[0], cG0, card(T.crowd)); people(G[2], crowd, card(T.crowd));
  // 낭떠러지 쪽 말뚝
  const stakes = [[], [], []], grp = s => s < 1100 ? 0 : s < 2100 ? 1 : 2;
  for (let s = 300; s < F; s += 9) if (oR(s) > .9 && !(s > B0 && s < B1)) stakes[grp(s)].push({ s, p: pos(s, right(s) + .62).setY(ground(s, right(s) + .62) + .45), rz: rr(-.06, .06), rx: rr(-.06, .06), c: (s / 9 | 0) % 3 ? [.75, .1, .08] : [.85, .85, .85] });
  const stG = new THREE.CylinderGeometry(.045, .055, 1.2, 5), stM = new THREE.MeshStandardMaterial({ roughness: .7 }); stakes.forEach((l, i) => one2(G[i], stG, stM, l, { cast: 1 }));
  // 돌: 길가의 굳은 용암 덩이, 비탈의 화산탄
  const stones = [blob(4, .42, 3), blob(2, .48, 17)], st = [0, 1, 2].map(() => [[], []]);
  for (let i = 0; i < 480; i++) {
    const s = rr(8, F + 60), e = R(); let u, y, q;
    if (e < .45) { q = rr(.2, .7); u = left(s) - rr(.5, 1.5); y = leftY(s, Math.max(0, left(s) - .7 - u)); }
    else if (e < .65) { if (oR(s) > .2) continue; q = rr(.2, .6); u = right(s) + rr(.5, 1.6); y = rightY(s, Math.max(0, u - right(s) - .7)); }
    else { if (lwk(s) > .3) continue; const A = rr(4, 70); q = rr(.6, 3.2) * (1 + A / 60); const Af = far(s, -1, A); u = left(s) - .7 - Af; y = leftY(s, Af); }
    if (s > B0 - 4 && s < B1 + 4) continue;
    st[grp(s)][e < .65 ? 0 : 1].push({ s, p: pos(s, u).setY(y + q * .05), ry: rr(0, 6), rx: rr(-.4, .4), k: q, sy: q * rr(.55, .9), c: rockC(s, i, rr(.35, .55)) });
  }
  st.forEach((l, gi) => l.forEach((x, i) => one2(G[gi], stones[i], boulder, x, { cast: i === 0, rec: 1 })));
  tick();
  farLand(k, G[3]); tick();
  return { vis: [[G[0], -1e9, 1250], [G[1], 560, 2230], [G[2], 1450, 1e9], [G[3], -1e9, 1e9]] };
}

// 멀리: 골짜기 바닥과 둘레 산, 원뿔 화산, 산 틈 붉은 빛, 연기 기둥
function farLand(k, g) {
  const { T, add, tri, bill } = k, M = pos(1300, 0), cone = v(-300, VY, -4300), cone2 = v(2700, VY, -5000);
  const land = tri({ c: T.rock_c, n: T.rock_n, k: .006, bump: 1.1, hue: .6 });
  { // 바닥과 둘레 산
    const S = 10000, n = 260, q = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), a = q.attributes.position, col = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i) + M.x, z = a.getZ(i) + M.z, d = Math.hypot(x - M.x, (z - M.z) * .85), dc = Math.min(Math.hypot(x - cone.x, z - cone.z), Math.hypot(x - cone2.x, z - cone2.z) + 400);
      let r = 0, f = .0006, w = 1; for (let o = 0; o < 4; o++) { r += w * Math.pow(1 - Math.abs(ns(x * f + o * 7, z * f - o * 3)), 1.3); f *= 2.05; w *= .35; } r = r * .7 + (fbm(x * .0009, z * .0009, 3) + .4) * .5;
      const A = 760 * ss(1700, 4300, d) * ss(700, 2300, dc), y = VY + fbm(x * .002, z * .002, 4) * 28 + A * r * .8;
      a.setY(i, y); const h = clamp((y - VY) / 900, 0, 1), e = .9 + fbm(x * .004 + 3, z * .004, 3) * .5; const sn = ss(.08, .45, h + fbm(x * .003, z * .003, 2) * .15); col.set([mix(.4, .93, sn) * e, mix(.4, .95, sn) * e, mix(.43, 1, sn) * e], i * 3);
    }
    a.needsUpdate = true; q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.computeVertexNormals(); const m = add(g, q, land, { rec: false }); m.position.set(M.x, 0, M.z); m.updateMatrix();
  }
  const volc = (o, H, Rb, Rc, sd) => { // 원뿔 화산: 위가 오목하고 골이 진 비탈
    const n = 120, m = 30, P = [], Cc = [], I = [];
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const a = i / n * 6.2832, t = j / m, top = j === m, gul = Math.abs(ns(a * 9 + sd, t * 4)) * .07 + fbm(Math.cos(a) * 3 + sd, Math.sin(a) * 3 + t * 2, 4) * .12;
      let r = top ? Rc * .55 : mix(Rb, Rc, 1 - Math.pow(1 - t, 1.7)) * (1 + gul * (1 - t * .6)), y = top ? H * .93 : H * t * (1 - gul * .25 * (1 - t));
      P.push(o.x + Math.cos(a) * r, o.y + y, o.z + Math.sin(a) * r); const sn = ss(.25, .6, t + gul), dk = .85 + gul * 2.5; Cc.push(mix(.38 * dk, .95, sn), mix(.38 * dk, .97, sn), mix(.42 * dk, 1, sn));
      if (j < m && i < n) { const q = j * (n + 1) + i; I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
    }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); b.setIndex(I); b.computeVertexNormals(); add(g, b, land, { rec: false });
  };
  volc(cone, 1450, 2300, 160, 1); volc(cone2, 1100, 1700, 120, 5);
}
