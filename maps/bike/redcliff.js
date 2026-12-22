// 붉은 절벽: 해 뜰 녘, 붉은 사암 절벽 허리에 난 바위 턱 길. 왼쪽은 솟은 벽(곳곳에 머리 위로 튀어나온 처마 바위), 오른쪽은 안개 낀 골짜기로 뚝 떨어진다. 벽에서 흘러내린 물이 길을 가로질러 낭떠러지로 쏟아진다
import * as THREE from 'three';
import * as K from '../../track.js';
import { v } from '../../kit.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const VY = -720; // 골짜기 바닥
const OPEN = [[150, 2290]]; // 오른쪽 낭떠러지
const OVH = [[250, 335], [600, 700], [1000, 1070], [1410, 1520], [1890, 1965], [2190, 2235]]; // 머리 위 처마 바위
export const WATER = [[410, 445], [820, 858], [1225, 1262], [1630, 1668], [2105, 2142]]; // 길을 건너는 물
const win = (L, s, e = 7) => { let k = 0; for (const [a, b] of L) k = Math.max(k, ss(a - e, a + e, s) * (1 - ss(b - e, b + e, s))); return k; };
const oR = s => win(OPEN, s), oF = s => win(OPEN, s, 45), ovk = s => win(OVH, s, 9), wk = s => win(WATER, s, 3);
export const def = {
  id: 'redcliff', L: 2500, finish: 2380, Z: {}, rocks: false,
  turn: [[40, 0], [120, .59], [200, -.71], [290, .51], [380, -.61], [470, .68], [560, -.51], [660, .65], [760, -.71], [860, .51], [950, -.58], [1050, .71], [1150, -.61], [1240, .51], [1330, -.68], [1430, .58], [1530, -.51], [1620, .68], [1720, -.71], [1820, .51], [1920, -.58], [2010, .65], [2110, -.51], [2200, .54], [2290, 0], [9999, 0]],
  grade: [[25, -.03], [60, -.16], [2280, -.15], [2340, -.07], [9999, -.015]],
  wl: [[60, 8], [130, 2.2], [2290, 2.2], [2340, 4], [9999, 5]],
  wr: [[60, 8], [130, 2.2], [2290, 2.2], [2340, 4], [9999, 5]],
  ramps: [{ s: 540, len: 22, h: 4, w: 2, u: 0 }, { s: 960, len: 22, h: 4.4, w: 2, u: 0 }, { s: 1350, len: 22, h: 4.4, w: 2, u: 0 }, { s: 1790, len: 22, h: 4.6, w: 2, u: 0 }, { s: 2270, len: 24, h: 5, w: 2.2, u: 0 }],
  humps: [[370, 8, .7], [1160, 8, .8], [1580, 8, .7], [2030, 8, .8]],
  bump(s, u) { const w = wk(s); return fbm(s * .07, u * .15, 2) * .2 * (1 - w * .6) + fbm(s * .25 + 4, u * .5, 2) * .07 + ss(.8, 2.2, u) * .05 * (1 - w); }, // 오른쪽 가장자리로 갈수록 살짝 높은 바위 턱
  open: s => OPEN.some(([a, b]) => s > a + 3 && s < b - 3),
  wet: s => wk(s) > .5,
  parts: [
    { dust: [.74, .46, .3], da: .4, rate: 40, bob: 1, snd: 1,
      look: { top: C(.2, .3, .5), mid: C(.62, .58, .62), hor: C(1.35, .86, .5), fog: C(.88, .74, .62), fd: .00055, hs: C(.82, .74, .7), hg: C(.5, .32, .22), hi: 1.3, sun: C(1, .78, .5), si: 3, dir: v(.12, .14, -1), cloud: .55, star: 0, ex: .9, env: .8 } }],
  tunnels: [],
  dn: s => oR(s) * .8,
  warm: [20, 300, 430, 650, 840, 1030, 1240, 1460, 1650, 1920, 2120, 2370],
};

export async function build(k, scene, tick) {
  const { T, add, tri, flat, ribbon, Pile, frameAt, along, people, bushes, card, blob, bill, time } = k;
  const G = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); scene.add(g); return g; }); // 3: 늘 보임
  const R = K.rnd(6113), rr = (a, b) => a + (b - a) * R(), L = def.L, F = def.finish, grp = s => s < 850 ? 0 : s < 1700 ? 1 : 2;
  const kav = new Float32Array(L + 2); { const c = []; for (let s = 0; s <= L + 1; s++) c.push(K.curv(s)); for (let s = 0; s <= L + 1; s++) { let a = 0, n = 0; for (let q = -60; q <= 60; q += 4) { a += c[clamp(s + q, 0, L + 1)]; n++; } kav[s] = a / n; } }
  const ext = (s, sd) => { const q = kav[clamp(Math.round(s), 0, L + 1)] * sd; return q > 0 ? clamp(.6 / q, 25, 700) : 700; }, far = (s, sd, A) => { const e = ext(s, sd); return e * Math.tanh(A / e); };
  // 색: 주황 사암에 가로 줄무늬, 물 흐른 자리는 검게 젖는다
  const SAND = [.86, .46, .26], PALE = [1.05, .78, .55], DARK = [.42, .2, .12], GR = [.3, .4, .16];
  const strata = (s, h) => ss(.3, .75, ns(h * .55 + fbm(s * .015, h * .05, 2) * 1.4, 3) * .5 + .5);
  const rockC = (s, h, sh = 1) => { const b = strata(s, h), n = fbm(s * .05 + 2, h * .08, 3), wet = wk(s) * ss(-1, 3, h) * .6 + ss(.55, .8, fbm(s * .09 + 7, 1, 2)) * .35; return [0, 1, 2].map(i => mix(mix(SAND[i], PALE[i], b * .7) * (.88 + n * .3), DARK[i], wet) * sh); };
  const rock = tri({ c: T.rock_c, n: T.rock_n, k: .11, bump: 1.4, hue: .65, side: THREE.DoubleSide });
  const Ht = s => 16 + 34 * (fbm(s * .004 + 3, .5, 3) * .5 + .5) + 18 * ovk(s);
  // 왼쪽 벽: 먼 위쪽 → 벽 꼭대기 → 처마 끝 → 처마 밑 → 길가 벽 밑동
  const NW = 13, wallP = (s, j) => {
    const l = left(s) - .7, g0 = ground(s, l) - base(s), H = Ht(s), o = ovk(s), ov = 2.4 + .5 * fbm(s * .05, 2, 2), n = (q, a = .45) => -Math.abs(fbm(s * .14 + j * 3.1, q, 2)) * a;
    const P = [[l - 380, H + 90], [l - 150, H + 34], [l - 50, H + 10], [l - 14, H + 2.5], [l - 4.5, H], [l - 2.6 + n(1, 1), H * .62], [l - 1.5 + n(2), mix(H * .32, 7.6, o)],
      [mix(l - .9 + n(3), l + ov - .35, o), mix(5.4, 5.9, o)], [mix(l - .75, l + ov, o), mix(4.5, 4.7, o)], [mix(l - .55 + n(4), l + ov * .45, o), mix(3.5, 4.05, o)],
      [mix(l - .32 + n(5, .25), l - 1.1, o), mix(1.9, 3.3, o)], [mix(l - .18, l - 1.15, o), mix(.6, 1.3, o)], [l, -.06]][j];
    const u = j < 5 ? l - far(s, -1, l - P[0]) : P[0], y = j < 4 ? g0 + P[1] + fbm(s * .008, j, 3) * 24 * ss(2, 0, j) : g0 + P[1], sh = j >= 8 && j <= 11 ? mix(1, .55, o) : j === 12 ? .8 : 1;
    const top = j <= 3, gr = top ? .8 - j * .1 : 0, c = rockC(s, P[1], sh);
    return [j < 5 ? l - far(s, -1, l - P[0]) : u, y, ...(top ? c.map((x, i) => mix(x, GR[i] * (.8 + fbm(s * .03, j, 2) * .4), gr)) : c)];
  };
  ribbon(G[3], rock, 0, L, 1.5, NW, wallP, { rel: 1, cast: 1 }); tick();
  // 길: 붉은 흙과 바위 턱
  const dirtM = flat({ c: T.sand_c, n: T.sand_n, rep: new THREE.Vector2(1 / 2.8, 1 / 2.8), bump: 1.3, rough: .9 });
  const NM = 9, road = (s, j) => { const q = j / (NM - 1), u = mix(left(s) - .7, right(s) + .7, q), m = Math.abs(q - .5) * 2, n = fbm(s * .05, u * .3, 2), w = wk(s), lane = ss(.4, 0, Math.abs(Math.abs(u) - .55)) * .07, e = (1 + lane - m * .1) * mix(1, .62, w); return [u, ground(s, u) - (m > .95 ? .06 : 0), ...[.84, .5, .32].map((x, i) => (x + n * .08) * e * (i === 2 ? 1 + w * .2 : 1))]; };
  ribbon(G[3], dirtM, 0, L, 1.5, NM, road); tick();
  // 오른쪽: 길 끝 바위 턱에서 골짜기로 떨어지는 절벽
  const NR = 22, sideR = (s, j) => {
    const t = j / (NR - 1), o = mix(oR(s), oF(s), ss(.02, .35, t)), r = right(s), g0 = ground(s, r + .7), Dc = Math.max(60, base(s) - VY);
    const h = -Dc * Math.pow(t, 1.35), Ac = -h * .2 + (j ? fbm(s * .05 + 9, h * .03, 4) * Math.min(18, -h * .25) + Math.abs(ns(h * .22, s * .02)) * Math.min(4, -h * .2) : 0) + ss(.8, 1, t) * 420, yc = g0 + h - (j ? .1 : 0);
    const Ab = 300 * t * t + ss(.85, 1, t) * 250, yb = mix(g0 + .4 * ss(0, 2, Ab) - Ab * .1 + fbm(s * .01, Ab * .01, 3) * 8 * ss(4, 50, Ab), VY + 3, ss(.85, 1, t)), A = mix(Ab, Ac, o), y = mix(yb, yc, o);
    const c = j ? rockC(s, y - g0, 1 - .3 * ss(0, 300, -h)) : [.72, .42, .28], g = ss(.75, .95, t) * .7;
    return [r + .7 + far(s, 1, A), y, ...c.map((x, i) => mix(x, GR[i], g))];
  };
  const big = (g, mat, s0, s1, ds, M, f, len = 240) => {
    const n = Math.ceil((s1 - s0) / ds) + 1, P = new Float32Array(n * M * 3), Cc = new Float32Array(n * M * 3), p = v(0, 0, 0);
    for (let i = 0; i < n; i++) { const s = Math.min(s1, s0 + i * ds); for (let j = 0; j < M; j++) { const r = f(s, j), q = i * M + j; pos(s, r[0], 0, p); P.set([p.x, r[1], p.z], q * 3); Cc.set([r[2], r[3], r[4]], q * 3); } }
    const idx = (a, b) => { const x = []; for (let i = a; i < b; i++) for (let j = 0; j < M - 1; j++) { const q = i * M + j; x.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); } return x; };
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(P, 3)); w.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); w.setIndex(idx(0, n - 1)); w.computeVertexNormals();
    const step = Math.round(len / ds); for (let a = 0; a < n - 1; a += step) { const b = Math.min(n - 1, a + step), q = new THREE.BufferGeometry(), bx = new THREE.Box3(); for (const kk in w.attributes) q.setAttribute(kk, w.attributes[kk]); q.setIndex(idx(a, b)); for (let i = a * M; i < (b + 1) * M; i++) bx.expandByPoint(p.fromArray(P, i * 3)); q.boundingBox = bx; q.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); add(g, q, mat); }
  };
  big(G[3], tri({ c: T.rock_c, n: T.rock_n, k: .05, bump: 1.5, hue: .7 }), 0, L, 2, NR, sideR); tick();
  // 점프대: 흙을 다져 쌓은 둔덕
  for (const r of K.RAMPS) {
    const g = G[grp(r.s)], m = 10; ribbon(g, dirtM, r.s - r.len, r.s, 1, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, lip = s > r.s - 1.3; return [u * .998, ground(s, u * .996) + .03, ...(lip ? [1, .82, .5] : [.86, .52, .34])]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(g, dirtM, r.s - r.len, r.s, 1, 5, (s, j) => { const t = K.rampAt(s, r.u); return [r.u + sd * (r.w + (4 - j) / 4 * .5), ground(s, r.u + r.w * sd * 1.3) - .3 + (t + .3) * j / 4, .6, .36, .24, j * 1.4 * t / 5, s]; }, { cast: 1, flip: sd > 0 });
  }
  tick();

  // ── 물: 벽에서 흘러내려 길을 건너 낭떠러지로 쏟아진다. 흰 거품 줄이 물 따라 흐른다 ──
  const waterM = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: .1, metalness: 0, envMapIntensity: 1.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  waterM.customProgramCacheKey = () => 'water'; waterM.onBeforeCompile = s => {
    s.uniforms.t = time; s.vertexShader = 'varying vec2 vQ;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvQ=uv;');
    s.fragmentShader = 'uniform float t;varying vec2 vQ;float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p=vec2(vQ.x*.8-t*3.2,vQ.y*3.4);float f=n1(p*vec2(1.,1.3))*.6+n1(p*vec2(2.6,3.7)+7.)*.4,r=n1(p*vec2(3.,8.)+3.);f=smoothstep(.66,.86,f)*.8+smoothstep(.7,.95,r)*.3;float e=smoothstep(.0,.25,vColor.r);
      diffuseColor.rgb=mix(vec3(.36,.24,.17),vec3(.92,.88,.82),max(f,(1.-e)*.6));diffuseColor.a=mix(.32,.85,max(f,(1.-e)*.5));`);
  };
  const spray = [];
  for (const [a, b] of WATER) {
    const g = G[grp(a)], s0 = a - 2, s1 = b + 2, M = 10, edge = s => Math.min(1, ss(s0, s0 + 4, s) * ss(s1, s1 - 4, s));
    // 길 위 얇은 물막: 왼쪽 벽 밑에서 오른쪽 끝까지. 색 r에 가장자리 거품 정도를 담는다
    ribbon(g, waterM, s0, s1, .8, M, (s, j) => { const q = j / (M - 1), u = mix(left(s) - .9, right(s) + .95, q); return [u, ground(s, u) + .035 + (q > .9 ? -.08 : 0), edge(s), q, 0, u, s]; }, { rec: 1 });
    // 오른쪽 낭떠러지로 쏟아지는 물줄기
    ribbon(g, waterM, s0 + 3, s1 - 3, .8, M, (s, j) => { const q = j / (M - 1), r = right(s) + .95, d = q * q * 70, u = r + .4 * q + d * .08; return [u, ground(s, r) - d, edge(s) * (1 - q * .4), 1, 0, d * .5 + q * 3, s]; }, { rec: 0 });
    // 왼쪽 벽 위에서 길로 떨어지는 가는 물줄기
    const sm = (a + b) / 2, l = left(sm) - .7, gh = Ht(sm);
    ribbon(g, waterM, sm - 3.5, sm + 3.5, .7, 8, (s, j) => { const q = j / 7, y = mix(gh * .9, .1, q), u = l - 1.6 + q * 1.5 + ovk(s) * 0; return [u, ground(s, l) - base(s) + y + base(s), Math.min(1, ss(sm - 3.5, sm - 2, s) * ss(sm + 3.5, sm + 2, s)), 0, 0, q * gh * .5, s]; }, { rec: 0 });
    for (let i = 0; i < 9; i++) { const s = rr(a, b); spray.push([pos(s, right(s) + rr(1.5, 4)).setY(ground(s, right(s)) - rr(6, 40)), rr(3, 8), .25]); }
    for (let i = 0; i < 3; i++) spray.push([pos(sm, l - .5).setY(ground(sm, l) + rr(.2, .7)), rr(.7, 1.2), .3]);
  }
  bill(G[3], spray, 0, [1, .98, .95]);
  tick();

  // ── 풀과 나무: 벽 위 숲 가장자리, 바위 틈 풀, 길가 풀 ──
  const bushM = card(T.bush), bu = [[], [], []];
  for (let i = 0; i < 2600; i++) {
    const s = rr(0, F + 60), kind = R();
    if (kind < .45) { // 벽 꼭대기 숲
      const l = left(s) - .7, H = Ht(s), d = rr(5, 60), u = l - far(s, -1, d), y = ground(s, l) + H + 2.5 + d * .2 + fbm(s * .008, 1, 3) * 6, q = rr(5, 12);
      bu[grp(s)].push({ s, p: pos(s, u).setY(y + q * .4), ry: rr(0, 6), k: q, q: R() < .8 ? 0 : 2, c: [.36, .44, .3].map(x => x * rr(.75, 1.1)) });
    } else if (kind < .7) { // 벽에 붙은 풀
      const l = left(s) - .7, h = rr(1, Ht(s) * .7); if (ovk(s) > .3 && h < 8) continue; const u = l - 1.2 - h * .04 - rr(0, .8), q = rr(.6, 1.8);
      bu[grp(s)].push({ s, p: pos(s, u).setY(ground(s, l) + h), ry: rr(0, 6), k: q, q: 3, c: [.5, .6, .3].map(x => x * rr(.75, 1.1)) });
    } else { // 길가 풀
      const e = R() < .6 ? -1 : 1; if (wk(s) > .2) continue; const u = e < 0 ? left(s) - rr(.2, .6) : right(s) + rr(.3, .8), q = rr(.4, .9);
      bu[grp(s)].push({ s, p: pos(s, u).setY(ground(s, u) + q * .3), ry: rr(0, 6), k: q, q: 3, c: [.55, .62, .32].map(x => x * rr(.8, 1.1)) });
    }
  }
  bu.forEach((l, i) => l.length && bushes(G[i], l, bushM));
  // 길가 돌: 왼쪽 벽 밑동에 떨어진 바위 조각
  const stones = blob(3, .4, 13), stM = tri({ c: T.rock_c, n: T.rock_n, k: .3, bump: 1.1, rough: 1, hue: .5 }), st = [[], [], []];
  for (let i = 0; i < 300; i++) { const s = rr(10, F + 40); if (wk(s) > .2) continue; const q = rr(.15, .55), u = left(s) - rr(.3, .9); st[grp(s)].push({ s, p: pos(s, u).setY(ground(s, u) + q * .1), ry: rr(0, 6), rx: rr(-.4, .4), k: q, sy: q * rr(.5, .8), c: rockC(s, rr(0, 6), rr(.6, .85)) }); }
  st.forEach((l, i) => l.length && along(G[i], stones, stM, l, { cast: 1, rec: 1 }));
  tick();

  // ── 문과 관중 ──
  const gate = (s, wd) => { const p = new Pile(), Fr = frameAt(s, 0, 0, 1), y = ground(s, 0) - base(s), DD = [.06, .055, .055], BAND = [.05, .2, .42]; for (const e of [-1, 1]) p.box(Fr, -.35, .35, y - 1.5, y + 4.6, e * wd - .35, e * wd + .35, DD); p.box(Fr, -.4, .4, y + 4.1, y + 5.2, -wd - .4, wd + .4, BAND); const n = Math.round(wd * 3.6); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const z = -wd + .5 + i * (2 * wd - 1) / n, c = (i + j) % 2 ? [.78, .76, .72] : [.03, .03, .03]; p.box(Fr, -.43, .43, y + 4.15 + j * .5, y + 4.65 + j * .5, z, z + (2 * wd - 1) / n, c); } return p.geo(); };
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }); add(G[0], gate(16, 8.8), gm, { cast: 1 }); add(G[2], gate(F, 5.6), gm, { cast: 1 });
  const crowd = [], fan = (s0, s1, n) => { for (let i = 0; i < n; i++) { const s = rr(s0, s1), e = R() < .5 ? -1 : 1, A = rr(1.2, 5), u = e < 0 ? left(s) - .7 - A : right(s) + .7 + A, y = ground(s, e < 0 ? left(s) : right(s)) + (e < 0 ? .6 : -.2) * A * .3; crowd.push({ s, p: pos(s, u).setY(y + 1.2), ry: -K.head(s) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); } };
  fan(4, 40, 40); const c0 = crowd.splice(0); fan(F - 60, F + 30, 70); people(G[0], c0, card(T.crowd)); people(G[2], crowd, card(T.crowd));
  tick();

  // ── 멀리: 안개 낀 골짜기와 맞은편 붉은 절벽, 꼭대기 숲 ──
  farLand(k, G[3]); tick();
  const mist = []; for (let i = 0; i < 46; i++) { const s = rr(0, L), p = pos(s, right(s) + rr(60, 900)); mist.push([p.setY(base(s) - rr(60, 320)), rr(110, 260), .2]); } bill(G[3], mist, 0, [1, .9, .82]);
  return { vis: [[G[0], -1e9, 1000], [G[1], 700, 1850], [G[2], 1550, 1e9], [G[3], -1e9, 1e9]] };
}

// 맞은편: 층층이 깎인 붉은 절벽, 평평한 꼭대기는 초록 숲, 바닥은 안개
function farLand(k, g) {
  const { T, add, tri } = k, M = pos(1250, 0);
  const landM = tri({ c: T.rock_c, n: T.rock_n, k: .006, bump: 1.1, hue: .6 }), pts = []; for (let s = 0; s <= K.L; s += 40) pts.push(pos(s, 0));
  const S = 10000, n = 270, q = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), a = q.attributes.position, col = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i) + M.x, z = a.getZ(i) + M.z; let d = 1e9; for (const p of pts) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); d = Math.sqrt(d);
    const r = fbm(x * .0007, z * .0007, 4) * .5 + .5 + fbm(x * .003 + 5, z * .003, 2) * .1, t = clamp(r * 1.5 - .2, 0, 1) * 3, f = Math.floor(t), fr = t - f, step = (f + ss(.55, .75, fr)) / 3;
    const A = 900 * ss(700, 2000, d), y = VY + fbm(x * .004, z * .004, 3) * 14 + A * step; a.setY(i, y);
    const wall = ss(.5, .58, fr) * (1 - ss(.72, .8, fr)) * ss(.05, .2, A / 900), h = (y - VY) / 900, bn = ss(.3, .7, Math.sin(h * 44 + fbm(x * .002, z * .002, 2) * 2) * .5 + .5), e = .85 + fbm(x * .005 + 3, z * .005, 3) * .3;
    col.set([0, 1, 2].map(j => mix([.2, .3, .13][j] * e, mix([.8, .42, .24][j], [1, .76, .55][j], bn * .7) * e, wall)), i * 3);
  }
  a.needsUpdate = true; q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.computeVertexNormals(); const m = add(g, q, landM, { rec: false }); m.position.set(M.x, 0, M.z); m.updateMatrix();
}
