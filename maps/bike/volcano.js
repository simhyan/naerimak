// 화산: 해 질 녘 역광. 검은 화산재 급경사 → 좁은 능선 → 헤어핀 → 바위 다리 → 점프 능선 → 아래 비탈 → 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v, fogU } from '../../kit.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const ZZ = { b0: 1245, b1: 1330 }, VY = -760; // 바위 다리, 골짜기 바닥 높이
const OPEN = [[430, 890], [925, 1895], [1990, 2340]]; // 오른쪽 낭떠러지
const RIDGE = [[430, 890, 1], [1235, 1340, 1], [1345, 1895, .7]]; // 왼쪽도 낮게 꺼진 능선
const win = (L, s, e = 7) => { let k = 0; for (const [a, b, w = 1] of L) k = Math.max(k, w * ss(a - e, a + e, s) * (1 - ss(b - e, b + e, s))); return k; };
const oR = s => win(OPEN, s), lwk = s => win(RIDGE, s, 55), oF = s => win(OPEN, s, 45);
const Gd = s => 130 * ss(ZZ.b0 + 1, ZZ.b0 + 15, s) * (1 - ss(ZZ.b1 - 15, ZZ.b1 - 1, s)); // 다리 밑 골
export const def = {
  id: 'volcano', L: 2620, finish: 2500, Z: ZZ,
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
      look: { top: C(.035, .035, .13), mid: C(.3, .16, .23), hor: C(1.05, .5, .22), fog: C(.5, .3, .22), fd: .00031, hs: C(.6, .46, .46), hg: C(.24, .13, .09), hi: 1.45, sun: C(1, .62, .34), si: 2.5, dir: v(.16, .12, -1), cloud: .35, star: 0, ex: .86, env: .75 } }],
  tunnels: [],
  dn: s => oR(s) * .9,
  warm: [20, 300, 700, 1100, 1290, 1640, 2000, 2300, 2490],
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
  const ash = (s, u, e) => { const n = fbm(s * .05, u * .05 + 2, 3), r = ss(.25, .7, fbm(s * .013 + 11, u * .02, 3)) * .5; return [(.19 + n * .06 + r * .08) * e, (.195 + n * .06 + r * .025) * e, (.215 + n * .06) * e]; };
  const rockC = (s, h, e = 1) => { const st = ns(h * .25 + fbm(s * .015, h * .04, 2) * 2.5, 3) * .5 + .5, ox = ss(.3, .75, fbm(s * .02 + 4, h * .03, 3)); return [0, 1, 2].map(i => mix(mix([.36, .31, .29][i], [.5, .43, .38][i], st), [.75, .4, .25][i], ox * .5) * e); };
  const ashM = tri({ c: T.sand_c, n: T.sand_n, k: .22, bump: 1.25, hue: .7, rough: .95 }), cliffM = tri({ c: T.rock_c, n: T.rock_n, k: .06, bump: 1.6, hue: .8 }), boulder = tri({ c: T.rock_c, n: T.rock_n, k: .3, bump: 1.1, rough: 1, hue: .5 }); boulder.envMapIntensity = .25;
  const NL = 16, NM = 9, NR = 22;
  const sideL = (s, j) => { const t = (NL - 1 - j) / (NL - 1), A = far(s, -1, .8 + 330 * t * t + ss(.85, 1, t) * 350), l = left(s); let y = mix(leftY(s, A), VY + 6, ss(.85, 1, t)); const gd = Gd(s); if (gd > .01) y = Math.min(y, base(s) - gd - fbm(s * .1, A * .1, 2) * 3 * ss(0, 20, gd)); const e = 1 - .25 * ss(20, 200, A); return [l - .7 - A, y, ...ash(s, A, e * (1 - .35 * ss(5, 60, base(s) - y)))]; };
  const road = (s, j) => { const q = j / (NM - 1), u = mix(left(s) - .7, right(s) + .7, q), m = Math.abs(q - .5) * 2, w = ss(.15, .0, Math.abs(Math.abs(u) - .9)) * .12; return [u, ground(s, u) - (m > .95 ? .06 : 0), ...ash(s, u, 1 + w - m * .1)]; };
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
    const m = 10; ribbon(G[1], ashM, r.s - r.len, r.s, 1, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, lip = s > r.s - 1.3; return [u * .998, ground(s, u * .996) + .03, ...(lip ? [.9, .42, .2] : ash(s, u, 1.15))]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(G[1], ashM, r.s - r.len, r.s, 1, 5, (s, j) => { const t = K.rampAt(s, r.u); return [r.u + sd * (r.w + (4 - j) / 4 * .6), ground(s, r.u + r.w * sd * 1.3) - .3 + (t + .3) * j / 4, ...ash(s, j, .9), j * 1.4 * t / 5, s]; }, { cast: 1, flip: sd > 0 });
    const p = new Pile(), y0 = ground(r.s + .1, 0) - .5, y1 = ground(r.s, 0) + .03, q = (u, y) => pos(r.s, u).setY(y); for (let i = 0; i < 6; i++) { const a = r.u - r.w + i / 3 * r.w, b = a + r.w / 3; p.quad(q(b, y0), q(a, y0), q(a, y1), q(b, y1), [.42, .36, .34]); } add(G[1], p.geo(), ashM, { cast: 1 });
  }
  tick();
  // 문: 출발과 결승
  const gate = (s, wd) => { const p = new Pile(), Fr = frameAt(s, 0, 0, 1), y = ground(s, 0) - base(s), D = [.06, .055, .055], BAND = [.42, .13, .05]; for (const e of [-1, 1]) p.box(Fr, -.35, .35, y - 1.5, y + 4.6, e * wd - .35, e * wd + .35, D); p.box(Fr, -.4, .4, y + 4.1, y + 5.2, -wd - .4, wd + .4, BAND); const n = Math.round(wd * 3.6); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const z = -wd + .5 + i * (2 * wd - 1) / n, c = (i + j) % 2 ? [.78, .76, .72] : [.03, .03, .03]; p.box(Fr, -.43, .43, y + 4.15 + j * .5, y + 4.65 + j * .5, z, z + (2 * wd - 1) / n, c); } for (const e of [-1, 1]) for (let j = 0; j < 4; j++) p.box(Fr, -.37, .37, y + .4 + j, y + .75 + j, e * wd - .37, e * wd + .37, BAND); return p.geo(); };
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }); if (!def.cont) add(G[0], gate(16, 9.3), gm, { cast: 1 }); if (!def.mid) add(G[2], gate(F, 5.6), gm, { cast: 1 }); // 이어 붙인 맵: 앞 맵은 결승 문, 뒤 맵은 출발 문을 뺀다
  // 관중: 출발과 결승 둑
  const crowd = []; const fan = (s0, s1, n, U0) => { for (let i = 0; i < n; i++) { const s = rr(s0, s1), e = R() < .5 ? -1 : 1, A = rr(U0, U0 + 5), u = e < 0 ? left(s) - .7 - A : right(s) + .7 + A, y = e < 0 ? leftY(s, A) : rightY(s, A); crowd.push({ s, p: pos(s, u).setY(y + 1.2), ry: -K.head(s) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); } };
  if (!def.cont) fan(4, 40, 46, 1.2); const cG0 = crowd.splice(0); fan(F - 60, F + 30, 90, 1.2);
  people(G[0], cG0, card(T.crowd)); people(G[2], crowd, card(T.crowd));
  // 낭떠러지 쪽 말뚝
  const stakes = [[], [], []], grp = s => s < 1000 ? 0 : s < 1900 ? 1 : 2;
  for (let s = 300; s < F; s += 9) if (oR(s) > .9 && !(s > B0 && s < B1)) stakes[grp(s)].push({ s, p: pos(s, right(s) + .62).setY(ground(s, right(s) + .62) + .45), rz: rr(-.06, .06), rx: rr(-.06, .06), c: (s / 9 | 0) % 3 ? [.16, .15, .15] : [.62, .26, .1] });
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
  // 김: 왼쪽 비탈 틈에서 피어오르는 연기
  const wisp = []; for (const s of [150, 520, 980, 1560, 2120]) { const A = rr(8, 20), p0 = pos(s, left(s) - .7 - A).setY(leftY(s, A)); for (let i = 0; i < 7; i++) wisp.push([p0.clone().add(v(rr(-1, 1) * i * .4, i * 2.2 + 1, rr(-1, 1) * i * .4)), 2.5 + i * 1.2, .2 - i * .02]); }
  bill(G[3], wisp, 0, [.4, .37, .36]);
  return { vis: [[G[0], -1e9, 1120], [G[1], 520, 2000], [G[2], 1300, 1e9], [G[3], -1e9, 1e9]] };
}

// 멀리: 골짜기 바닥과 둘레 산, 원뿔 화산, 산 틈 붉은 빛, 연기 기둥
function farLand(k, g) {
  const { T, add, tri, bill } = k, M = pos(1300, 0), cone = v(-300, VY, -4300), cone2 = v(2700, VY, -5000);
  const land = tri({ c: T.rock_c, n: T.rock_n, k: .006, bump: 1.1, hue: .6 });
  { // 바닥과 둘레 산
    const S = 10000, n = 130, q = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), a = q.attributes.position, col = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i) + M.x, z = a.getZ(i) + M.z, d = Math.hypot(x - M.x, (z - M.z) * .85), dc = Math.min(Math.hypot(x - cone.x, z - cone.z), Math.hypot(x - cone2.x, z - cone2.z) + 400);
      let r = 0, f = .0006, w = 1; for (let o = 0; o < 4; o++) { r += w * Math.pow(1 - Math.abs(ns(x * f + o * 7, z * f - o * 3)), 1.3); f *= 2.05; w *= .35; } r = r * .7 + (fbm(x * .0009, z * .0009, 3) + .4) * .5;
      const A = 760 * ss(1700, 4300, d) * ss(700, 2300, dc), y = VY + fbm(x * .002, z * .002, 4) * 28 + A * r * .8;
      a.setY(i, y); const h = clamp((y - VY) / 900, 0, 1), e = .9 + fbm(x * .004 + 3, z * .004, 3) * .5; col.set([(.42 + h * .1) * e, (.36 + h * .08) * e, (.35 + h * .1) * e], i * 3);
    }
    a.needsUpdate = true; q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.computeVertexNormals(); const m = add(g, q, land, { rec: false }); m.position.set(M.x, 0, M.z); m.updateMatrix();
  }
  const volc = (o, H, Rb, Rc, sd) => { // 원뿔 화산: 위가 오목하고 골이 진 비탈
    const n = 120, m = 30, P = [], Cc = [], I = [];
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const a = i / n * 6.2832, t = j / m, top = j === m, gul = Math.abs(ns(a * 9 + sd, t * 4)) * .07 + fbm(Math.cos(a) * 3 + sd, Math.sin(a) * 3 + t * 2, 4) * .12;
      let r = top ? Rc * .55 : mix(Rb, Rc, 1 - Math.pow(1 - t, 1.7)) * (1 + gul * (1 - t * .6)), y = top ? H * .93 : H * t * (1 - gul * .25 * (1 - t));
      P.push(o.x + Math.cos(a) * r, o.y + y, o.z + Math.sin(a) * r); const ashy = ss(.55, .95, t), dk = .85 + gul * 2.5; Cc.push((.4 + ashy * .14) * dk, (.33 + ashy * .12) * dk, (.32 + ashy * .13) * dk);
      if (j < m && i < n) { const q = j * (n + 1) + i; I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
    }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); b.setIndex(I); b.computeVertexNormals(); add(g, b, land, { rec: false });
  };
  volc(cone, 1750, 2300, 210, 1); volc(cone2, 1050, 1700, 120, 5);
  // 용암 줄기: 꼭대기 아래로 가늘게 몇 줄만
  const lava = new THREE.MeshBasicMaterial({ vertexColors: true }), P = [], Cl = [];
  for (const [a0, len, w] of [[1.9, .32, 26], [2.25, .2, 18], [1.55, .14, 14]]) {
    let prev = null; for (let i = 0; i <= 24; i++) { const t = 1 - i / 24 * len, a = a0 + ns(i * .3, a0) * .05, r = mix(2300, 210, 1 - Math.pow(1 - t, 1.7)) + 6, y = 1750 * t + 3, c = v(cone.x + Math.cos(a) * r, VY + y, cone.z + Math.sin(a) * r), sd = v(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(w * (1 - i / 30)), k = 1 - i / 26;
      if (prev) { const [p0, s0, k0] = prev; for (const [q, kk] of [[p0.clone().sub(s0), k0], [p0.clone().add(s0), k0], [c.clone().add(sd), k], [p0.clone().sub(s0), k0], [c.clone().add(sd), k], [c.clone().sub(sd), k]]) { P.push(q.x, q.y, q.z); Cl.push(1.5 * kk + .2, .42 * kk + .05, .08 * kk); } } prev = [c, sd, k]; }
  }
  { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3)); const m = add(g, b, lava, { rec: false }); m.material.side = THREE.DoubleSide; }
  const top = cone.clone().setY(VY + 1750 * .95), glow = [[top, 140, .5], [v(1500, VY + 90, -5600), 260, .2]];
  bill(g, glow, 1, [.55, .16, .04]);
  // 연기 기둥: 바람에 오른쪽으로 눕는다
  const smoke = []; for (let i = 0; i < 26; i++) { const t = i / 25; smoke.push([top.clone().add(v(t * t * 1300 + Math.sin(i * 1.7) * 60, 60 + t * 900, -t * 300)), 130 + t * 420, .5 - t * .3]); }
  for (let i = 0; i < 6; i++) smoke.push([cone2.clone().add(v(i * 90, 1000 + i * 120, 0)), 90 + i * 60, .3 - i * .04]);
  bill(g, smoke, 0, [.36, .3, .31]);
}
