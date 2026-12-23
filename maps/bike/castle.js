// 고성: 흐린 오후. 성 꼭대기 마당 → 성벽 위 길 → 아치 성문 → 나무 비계 → 무너진 돌다리 → 아랫마을 골목 → 광장 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v, fogU } from '../../kit.js';
import { sunAt } from '../../look.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b), UP = v(0, 1, 0);
const ZZ = { yard: 72, gate: 852, gatee: 878, sc: 884, br: 1262, ramp: 1338, gape: 1348, bre: 1404, sq: 2214 };
// 흉벽이 무너져 오른쪽이 열린 곳
const GAPS = [[258, 272], [474, 486], [664, 676], [984, 996], [1116, 1128]];
const brk = s => { let k = 0; for (const [a, b] of GAPS) k = Math.max(k, ss(a - 3, a + 1.5, s) * (1 - ss(b - 1.5, b + 3, s))); return k; };
const LOOK = (o = {}) => ({ top: C(.13, .21, .34), mid: C(.3, .39, .5), hor: C(.66, .68, .68), fog: C(.52, .57, .61), fd: .0006, fh: .003, hs: C(.68, .78, .92), hg: C(.36, .33, .27), hi: 1.45, sun: C(1, .87, .7), si: 2.9, dir: v(-.4, .78, .35), cloud: .72, star: 0, ex: .86, env: .8, ...o });
export const def = {
  id: 'castle', L: 2420, finish: 2300, sun: sunAt(38, 40), Z: ZZ,
  turn: [[64, 0], [120, .51], [185, -.64], [245, .16], [310, .67], [370, -.48], [430, 0], [500, -.72], [560, .61], [625, -.16], [700, .64], [770, -.56], [892, 0], [950, -.88], [1010, .64], [1075, -.72], [1140, .8], [1200, -.64], [1420, 0], [1462, -.95], [1505, .95], [1550, -.88], [1600, .95], [1648, -.8], [1700, .95], [1752, -.95], [1800, .88], [1856, -.95], [1910, .95], [1965, -.8], [2020, .88], [2080, -.95], [2140, .8], [2190, -.48], [9999, 0]],
  grade: [[22, -.03], [64, -.1], [100, -.2], [300, -.27], [480, -.3], [640, -.24], [840, -.28], [884, -.14], [1000, -.3], [1150, -.27], [1262, -.24], [1404, -.12], [1520, -.22], [1700, -.28], [1880, -.2], [2060, -.27], [2214, -.2], [2280, -.08], [9999, -.02]],
  wl: [[74, 8.4], [300, 3.3], [520, 3.0], [842, 3.3], [884, 1.9], [1262, 2.7], [1404, 3.0], [1700, 2.8], [1950, 2.5], [2208, 2.9], [9999, 7]],
  wr: [[74, 8.4], [300, 3.6], [520, 3.2], [842, 3.4], [884, 1.9], [1262, 2.9], [1404, 3.0], [1700, 2.6], [1950, 2.8], [2208, 2.6], [9999, 7]],
  ramps: [{ s: ZZ.ramp, len: 17, h: 2.3, w: 4.2, u: 0 }],
  ledges: [], humps: [],
  bump(s, u) { return fbm(s * .15, u * .3, 2) * .04 + (s > ZZ.bre ? fbm(s * .6, u * .9, 2) * .045 : 0); },
  open: s => GAPS.some(([a, b]) => s > a && s < b),
  parts: [
    { to: 881, blend: [874, 896], dust: [.56, .55, .52], da: .26, rate: 15, bob: .9, snd: 2, look: LOOK() },
    { to: 1262, blend: [1256, 1272], dust: [.5, .42, .32], da: .2, rate: 10, bob: .8, snd: 3, look: LOOK() },
    { dust: [.5, .48, .45], da: .24, rate: 14, bob: 1.1, snd: 2, look: LOOK({ ex: 1.02, amb: .85, hs: C(.74, .78, .86), hg: C(.42, .38, .31) }) }],
  tunnels: [],
  dark: s => ss(ZZ.gate - 2, ZZ.gate + 7, s) * (1 - ss(ZZ.gatee - 7, ZZ.gatee + 2, s)) * .8,
  warm: [40, 320, 700, 865, 1000, 1200, 1320, 1600, 2000, 2280],
};

export async function build(k, scene, tick) {
  await k.need('keep_c keep_n wall_c wall_n lime_c lime_n cobble_c cobble_n plaster_c stucco_n slate_c slate_n plank_c plank_n wood_c wood_n hill_c hill_n ivy');
  const { T, add, tri, flat, card, ribbon, Pile, frameAt, inst, people, bushes, boulders, verge, trees, ivy, pane, bill, grid } = k;
  const R = K.rnd(9137), rr = (a, b) => a + (b - a) * R(), V2 = (a, b) => new THREE.Vector2(a, b);
  const GR = [[0, 450, -1e9, 560], [450, ZZ.sc, 200, 1010], [ZZ.sc, ZZ.bre, 640, 1560], [ZZ.bre, 1850, 1160, 2000], [1850, 1e9, 1560, 1e9]];
  const G = [...GR, 0].map(() => { const g = new THREE.Group(); scene.add(g); return g; }), FAR = G[GR.length];
  const gi = s => { for (let i = 0; i < GR.length - 1; i++) if (s < GR[i][1]) return i; return GR.length - 1; }, grp = s => G[gi(s)];
  // 구간 묶음 경계에서 나눠 띠를 깐다
  const rib = (mat, s0, s1, ds, Mn, f, o) => { for (let a = s0; a < s1 - .01;) { const i = gi(a + .01), b = Math.min(s1, i < GR.length - 1 ? GR[i][1] : 1e9); ribbon(G[i], mat, a, b, ds, Mn, f, o); a = b; } };
  const M = {
    wall: tri({ c: T.wall_c, n: T.wall_n, k: .4, bump: 1.2, hue: .5 }), block: tri({ c: T.keep_c, n: T.keep_n, k: .3, bump: 1.35, hue: .6 }),
    trim: tri({ c: T.rock_c, n: T.rock_n, k: .7, bump: .8, hue: .3 }), cliff: tri({ c: T.lime_c, n: T.lime_n, k: .11, bump: 1.4 }),
    plaster: tri({ c: T.plaster_c, n: T.stucco_n, k: .31, bump: 1, hue: .9 }), roof: tri({ c: T.slate_c, n: T.slate_n, k: .5, bump: 1, hue: .8 }), tile: flat({ c: T.slate_c, n: T.slate_n, rep: V2(.46, .46), bump: 1.3 }),
    wood: tri({ c: T.plank_c, n: T.plank_n, k: .62, bump: 1.1, hue: .8 }), glass: pane.m, slit: new THREE.MeshStandardMaterial({ color: '#08090b', roughness: .95, envMapIntensity: .3 }),
  }, NAMES = Object.keys(M);
  const forest = { c: T.wood_c, n: T.wood_n }, hillM = tri({ c: T.hill_c, n: T.hill_n, k: .06, bump: 1.3, top: { ...forest, k: 1 / 46, tint: [.92, 1, .8] } }), rockM = tri({ c: T.rock_c, n: T.rock_n, k: .42, bump: 1.2, hue: .7 });
  const flagF = flat({ c: T.wall_c, n: T.wall_n, rep: V2(1 / 3, 1 / 3), bump: 1 }), deckF = flat({ c: T.plank_c, n: T.plank_n, rep: V2(1 / 2.4, 1 / 2.1), bump: 1.3 }), roadF = flat({ c: T.cobble_c, n: T.cobble_n, rep: V2(1 / 2.1, 1 / 2.1), bump: 1.3, rough: .85 });

  // 100m마다 재질별로 모아 한 번에 그린다
  const ch = {}, at = s => { const i = Math.floor(s / 100); return ch[i] ||= Object.fromEntries([['s', i * 100], ...NAMES.map(n => [n, new Pile()])]); };
  // 길을 바라보는 틀: x 오른쪽, y 위, z 뒤쪽
  const FR = (s, u = 0, h = 0) => { const O = pos(s, u, h), f = K.dirF(s), r = K.dirR(s); return { O, P: (x, y, z) => O.clone().addScaledVector(r, x).addScaledVector(UP, y).addScaledVector(f, -z) }; };
  // 아래로 갈수록 어둡게
  const shade = (p, n0, y0, h = 2.5, lo = .5) => { for (let i = n0; i < p.p.length / 3; i++) { const q = mix(lo, 1, ss(-.3, h, p.p[i * 3 + 1] - y0)); p.c[i * 3] *= q; p.c[i * 3 + 1] *= q; p.c[i * 3 + 2] *= q; } };
  const boxS = (p, F, x0, x1, y0, y1, z0, z1, col, gy, h, lo) => { const n = p.p.length / 3; p.box(F, x0, x1, y0, y1, z0, z1, col); if (gy !== undefined) shade(p, n, gy, h, lo); };
  // 길 따라 이은 면을 조각 더미에 넣는다(부드러운 음영). f(s,j) → [u, 높이, r, g, b]
  const strip = (name, s0, s1, ds, Mn, f, flip) => {
    for (let a = s0; a < s1 - .01;) {
      const b = Math.min(s1, (Math.floor(a / 100) + 1) * 100), n = Math.max(1, Math.ceil((b - a) / ds)), P = [], Cc = [], I = [], p = v(0, 0, 0);
      for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n; for (let j = 0; j < Mn; j++) { const r = f(s, j); pos(s, r[0], 0, p); P.push(p.x, r[1], p.z); Cc.push(r[2], r[3], r[4]); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < Mn - 1; j++) { const q = i * Mn + j; if (flip) I.push(q, q + Mn, q + 1, q + 1, q + Mn, q + Mn + 1); else I.push(q, q + 1, q + Mn, q + 1, q + Mn + 1, q + Mn); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal.array, pl = at(a)[name];
      for (const q of I) { pl.p.push(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]); pl.n.push(N[q * 3], N[q * 3 + 1], N[q * 3 + 2]); pl.c.push(Cc[q * 3], Cc[q * 3 + 1], Cc[q * 3 + 2]); pl.t.push(0, 0); }
      a = b;
    }
  };
  const vine = GR.map(() => []), bush = GR.map(() => []), wood = GR.map(() => []), rub = [];
  const STONE = [1.12, 1.07, .98], BLK = [1.16, 1.14, 1.1], TRIM = [.86, .83, .76], CL = [.74, .71, .66];
  // 벽에 붙은 담쟁이. dir: 벽이 보는 쪽(1 길 오른쪽, -1 왼쪽, 'b' 출발 쪽). up: 밑동에서 타고 오른다
  const addIvy = (s, u, y, w, h, dir = 1, up = 0) => vine[gi(s)].push({ s, p: pos(s, u).setY(y), n: dir === 'b' ? K.dirF(s).clone().negate().setY(0).normalize() : K.dirR(s).clone().multiplyScalar(dir), k: w, h, up });
  // 담 밑과 틈에 난 풀, 덤불. y는 땅 높이
  const addBush = (s, u, y, kk, q) => bush[gi(s)].push({ s, p: pos(s, u).setY(y), ry: rr(0, 6), k: kk, q: q ?? [3, 5, 3, 1][R() * 4 | 0], c: k.shade([.95, 1, .85], rr(.8, 1.15)) });
  const addRub = (s, u, q, y) => rub.push({ s, p: pos(s, u).setY((y ?? ground(s, u)) + q * .1), k: q, c: k.shade([.62, .6, .56], rr(.75, 1.1)) });

  castle(); tick(); scaffold(); tick(); bridge(); tick(); village(); tick(); far(); tick();
  // 가장자리의 잔돌과 풀: 성벽 길은 담 밑에만, 마을은 집 밑동에
  for (let i = 0; i < GR.length; i++) { const a = i ? GR[i][0] : 4, b = Math.min(GR[i][1], K.L - 4); verge(G[i], a, b, { L: s => left(s) - .02, R: s => right(s) - .02, n: 3.4, g: 1.9, q: [3, 3, 5], k: .34, gc: [.9, 1, .8], w: .42, cut: 2, kx: .09, c: s => s > ZZ.bre ? [.34, .32, .29] : [.55, .52, .47], skip: s => s > ZZ.gate - 2 && s < ZZ.br && brk(s) < .3 || s > ZZ.ramp - 20 && s < ZZ.gape + 3 || s > ZZ.sq }); }

  for (const key in ch) { const c = ch[key], g = grp(c.s); for (const n of NAMES) if (c[n].p.length) add(g, c[n].geo(), M[n], { cast: n !== 'glass' && n !== 'slit' && n !== 'trim' }); }
  for (let i = 0; i < GR.length; i++) { ivy(G[i], vine[i]); bushes(G[i], bush[i]); await trees(G[i], 'leaf', wood[i]); boulders(G[i], rub.filter(e => gi(e.s) === i), rockM); }
  return { vis: [...GR.map((r, i) => [G[i], r[2], r[3]]), [FAR, -1e9, 1e9]] };

  // ── 성 꼭대기 마당과 성벽 위 길 ──
  function castle() {
    rib(flagF, 0, ZZ.gatee + 6, 1, 11, (s, j) => { const l = left(s) - .25, r = right(s) + .1, u = mix(l, r, j / 10), e = Math.min(u - l, r - u), q = mix(.5, 1, ss(0, 1.3, e)) * (.88 + fbm(s * .07, u * .25, 2) * .3) * (1 - .5 * ss(ZZ.gate - 4, ZZ.gate + 6, s) * (1 - ss(ZZ.gatee - 6, ZZ.gatee + 4, s))); return [u, ground(s, u), 1.22 * q, 1.18 * q, 1.1 * q]; });
    { const p = at(0).block, F = FR(0, 0, ground(0, 0) - base(0)); p.quad(F.P(-9, 0, 9), F.P(9, 0, 9), F.P(9, 0, 0), F.P(-9, 0, 0), BLK); } // 출발선 뒤 바닥
    // 오른쪽: 총안 흉벽과 바깥 성벽 면
    const Hw = s => 21 + fbm(s * .012, 3, 3) * 14 + 4 * ss(780, 850, s);
    const ph = s => mix(1.05 + ns(s * .7, 4) * .05, -.2 + ns(s * .9, 2) * .35 + ns(s * 3.1, 7) * .12, brk(s));
    strip('block', 0, ZZ.gate + 1, 1, 7, (s, j) => {
      const r = right(s), y = ground(s, r), h = ph(s), H = Hw(s), b = brk(s), w = ns(s * .3, 1);
      const P = [[r - .05, -.1], [r + .06, 0], [r + .06, h], [r + .72, h + .03], [r + .78, h - .16], [r + .95 + .15 * w, -H * .45], [r + 1.7 + .3 * w, -H]][j];
      const sh = [.55, .6, 1, 1.08, .95, .8, .42][j] * (1 - b * .15), st = j > 4 ? 1 - .38 * ss(.35, .85, ns(s * .33, 9) * .5 + .5) : 1, m = j > 4 ? ss(.2, .7, fbm(s * .05, 4, 3)) * .35 : 0;
      return [P[0], y + P[1], BLK[0] * sh * st * (1 - m * .3), BLK[1] * sh * st, BLK[2] * sh * st * (1 - m * .4)];
    });
    // 총안: 흉벽 위 머리돌. 무너진 곳 둘레는 빠졌다
    for (let s = 3, i = 0; s < ZZ.gate - 3; s += 2.35, i++) {
      if (brk(s) > .02 || brk(s - 4) > .1 || brk(s + 4) > .1 && R() < .7 || R() < .08) continue;
      const r = right(s), y = ground(s, r) + ph(s), F = FR(s, r + .4, y - base(s)), hh = rr(.72, .9) - (R() < .1 ? rr(.2, .5) : 0), c = BLK.map(x => x * rr(.85, 1.05));
      boxS(at(s).block, F, -.33, .33, 0, hh, -.56, .56, c, y, .6, .8);
    }
    for (const [a, b] of GAPS) if (a < ZZ.gate) for (let i = 0; i < 16; i++) { const s = rr(a - 2, b + 2); addRub(s, right(s) + rr(-.6, .5), rr(.15, .5)); }
    // 왼쪽: 안쪽 건물과 담. 거친 돌·마름돌·회벽을 길이를 달리해 섞는다
    const yard0 = s => s < ZZ.yard; const segs = []; for (let s = -2; s < ZZ.gate;) { const yard = s < ZZ.yard - 6, len = Math.min(ZZ.gate - s, yard ? ZZ.yard + 4 - s : rr(16, 52)), t = yard ? 'block' : ['block', 'wall', 'plaster', 'block', 'wall'][R() * 5 | 0], H = yard ? 15 : t === 'plaster' ? rr(6, 10) : rr(3.4, 8.5); segs.push([s, s + len, t, H]); s += len; }
    for (const [a, b, t, H] of segs) {
      const tone = t === 'plaster' ? [1.75, 1.72, 1.7] : t === 'block' ? BLK : STONE, pl = t === 'plaster';
      strip(t, Math.max(0, a), b, .8, 7, (s, j) => {
        const l = left(s), y = ground(s, l), e = fbm(s * .2, j * .5 + H, 2), P = [[l - 1.5, H + .1], [l - .22, H + .1], [l - .16 - e * .08, H * .66], [l - .12 - e * .12, H * .3], [l - .1, 1.1], [l - .06, .15], [l + .04, -.08]][j];
        const q = [1.08, 1.0, .9, .82, .7, .55, .45][j], st = j > 1 && j < 6 ? 1 - .3 * ss(.3, .8, ns(s * .4 + H, 3) * .5 + .5) * ss(H * .2, H, P[1]) : 1, wet = pl ? ss(.3, .8, fbm(s * .1, P[1] * .2, 3) * .5 + .5) * .38 + ss(.4, .9, ns(s * .6, 21) * .5 + .5) * .3 * ss(H, 1, P[1]) : 0;
        return [P[0], y + P[1], tone[0] * q * st * (1 - wet), tone[1] * q * st * (1 - wet * .9), tone[2] * q * st * (1 - wet * .8)];
      });
      // 회벽 아래 돌 굽도리, 이음마다 기둥돌
      if (pl) strip('wall', Math.max(0, a), b, 1, 3, (s, j) => { const l = left(s), y = ground(s, l), P = [[l - .25, 1.15], [l - .02, 1.08], [l + .05, -.06]][j], q = [1.1, .85, .5][j]; return [P[0], y + P[1], STONE[0] * q, STONE[1] * q, STONE[2] * q]; });
      if (a > 1) { const F = FR(a, left(a) - .3, ground(a, left(a)) - base(a)), y = ground(a, left(a)); boxS(at(a).block, F, -1.1, .32, -.5, Math.max(H, 3) + rr(.3, 1.2), -.7, .7, BLK.map(x => x * rr(.85, 1)), y, 2.5, .5); }
      // 창 틈과 담쟁이
      if (H > 5) for (let s = a + 3; s < b - 2; s += rr(5, 9)) { const l = left(s), y = ground(s, l), F = FR(s, l - .16, y - base(s)), h = rr(2.2, H - 1.8); at(s).slit.box(F, -.06, .02, h, h + rr(.9, 1.6), -.16, .16, [.4, .4, .4]); }
      for (let s = a + 1.5; s < b - 1; s += rr(2, 6)) { const l = left(s), y = ground(s, l), t = R(); if (t < .3 && !yard0(s)) addIvy(s, l - .14, y - .05, rr(1.2, 3), rr(1.4, Math.max(2, H * .85)), 1, 1); else if (t < .5 && !pl) addIvy(s, l - .2, y + H + .08, rr(1.4, 3), rr(1, Math.max(1.6, H * .5)), 1); else addBush(s, l - .02, y - .03, rr(.3, .75)); }
    }
    // 마당: 탑 건물 정면의 창, 상자·통
    for (let s = 6; s < ZZ.yard - 4; s += 7) for (const y of [4.5, 8.2, 11.6]) { const l = left(s), F = FR(s, l - .2, ground(s, l) - base(s)); at(s).slit.box(F, -.04, .06, y, y + 1.7, -.42, .42, [.6, .6, .6]); for (const [x0, x1, y0, y1, z0, z1] of [[-.1, .2, y - .2, y, -.6, .6], [-.1, .14, y + 1.7, y + 1.95, -.6, .6], [-.1, .14, y, y + 1.7, -.6, -.42], [-.1, .14, y, y + 1.7, .42, .6]]) at(s).trim.box(F, x0, x1, y0, y1, z0, z1, TRIM); }
    for (const [s, u] of [[30, -7.4], [33, -7.6], [47, -7.3], [52, 7.2], [55, 7.0]]) { const F = FR(s, u, ground(s, u) - base(s)), y = ground(s, u), w = rr(.45, .65); boxS(at(s).wood, F, -w, w, 0, w * 1.6, -w, w, k.shade([.9, .82, .72], rr(.8, 1.1)), y, 1, .6); }
    for (const [s, u] of [[24, -7.6], [25.2, -7.5], [42, 7.4]]) { const p = pos(s, u).setY(ground(s, u)); at(s).wood.tube(p, p.clone().setY(p.y + 1.1), .42, .4, [.85, .72, .6], 10); }
    // 출발선 뒤 성채 벽과 출발 문
    { const F = FR(0, 0, ground(0, 0) - base(0)), y = ground(0, 0), p = at(0).block; boxS(p, F, -14, 14, -2, 17, 9, 12, BLK, y, 3, .5); for (const x of [-9, -4.5, 0, 4.5, 9]) for (const h of [6, 10.5]) at(0).slit.box(F, x - .45, x + .45, h, h + 1.8, 8.9, 9.02, [.5, .5, .5]); for (let x = -13.6; x < 14; x += 2.3) p.box(F, x, x + 1.1, 17, 17.9, 9, 12, BLK); }
    { const F = FR(16, 0, ground(16, 0) - base(16)), p = at(16).wood, y = ground(16, 0), D = [.32, .25, .2], RED = [1.1, .3, .22]; for (const e of [-1, 1]) boxS(p, F, e * 7.6 - .3, e * 7.6 + .3, -1, 5.2, -.3, .3, D, y, 1, .7); p.box(F, -8, 8, 4.4, 5.3, -.36, .36, RED); for (let i = 0; i < 30; i++) for (let j = 0; j < 2; j++) { const x = -7.2 + i * .48, c = (i + j) % 2 ? [1.6, 1.55, 1.45] : [.12, .12, .13]; p.box(F, x, x + .48, 4.48 + j * .38, 4.86 + j * .38, -.4, .4, c); } }
    // 왼쪽 네모 탑(담 뒤로 솟음)과 오른쪽 둥근 탑(성벽 밖으로 튀어나옴)
    for (const s of [150, 430, 715]) {
      const l = left(s), y = ground(s, l), F = FR(s, l - 1.3, y - base(s)), H = rr(16, 22), p = at(s).block, c = BLK.map(x => x * .95);
      boxS(p, F, -7.5, 0, -2, H, -3.6, 3.6, c, y, 6, .55); p.box(F, -7.8, .3, H, H + .45, -3.9, 3.9, c);
      for (let i = 0; i < 4; i++) { p.box(F, -7.8 + i * 2.2, -7.8 + i * 2.2 + 1.1, H + .45, H + 1.4, 3.3, 3.9, c); p.box(F, -7.8 + i * 2.2, -7.8 + i * 2.2 + 1.1, H + .45, H + 1.4, -3.9, -3.3, c); p.box(F, -.3, .3, H + .45, H + 1.4, -3.9 + i * 2.2, -3.9 + i * 2.2 + 1.1, c); }
      for (const h of [H * .55, H * .8]) at(s).slit.box(F, .0, .05, h, h + 1.5, -.18, .18, [.4, .4, .4]);
      for (let i = 0; i < 3; i++) addIvy(s + rr(-2.6, 2.6), l - 1.3, y + H, rr(1.6, 3), rr(3, 7));
    }
    for (const s of [330, 572, 800]) tower(s, right(s) + 5.4, ground(s, right(s)) - Hw(s) - 4, ground(s, right(s)) + 8.5, 3.9, 1);
    // 성벽 밑 언덕
    hill(0, ZZ.gate + 1, s => right(s) + 1.7 + .3 * ns(s * .3, 1), s => ground(s, right(s)) - Hw(s));
    for (let s = 20; s < ZZ.gate; s += rr(4, 11)) { const r = right(s), y = ground(s, r); if (R() < .4) addIvy(s, r + .82, y - .2, rr(1.6, 3.4), rr(2, 7)); if (R() < .5) addBush(s, r + .02, y - .02, rr(.25, .45), 3); }
    gatehouse();
  }

  // 둥근 탑: 몸통, 총안 고리, 뾰족 지붕
  function tower(s, u, y0, y1, r, roof) {
    const o = pos(s, u).setY(y0), p = at(s).block, n = 18, top = y1;
    { const n0 = p.p.length / 3; p.tube(o, o.clone().setY(top), r, r * .97, BLK, n); shade(p, n0, top - 14, 14, .45); }
    p.tube(o.clone().setY(top), o.clone().setY(top + .5), r + .35, r + .35, BLK, n);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, F = { P: (x, y, z) => o.clone().add(v(Math.cos(a) * (r + .1 + z) - Math.sin(a) * x, top + .5 + y, Math.sin(a) * (r + .1 + z) + Math.cos(a) * x)) }; p.box(F, -.5, .5, 0, .9, -.1, .5, BLK); }
    if (roof) at(s).roof.tube(o.clone().setY(top + .4), o.clone().setY(top + r * 2.4), r + .6, .03, [.78, .82, .92], n);
    for (const h of [3, 7]) { const a = rr(2, 4), q = o.clone().add(v(Math.cos(a) * r * 1.01, top - h, Math.sin(a) * r * 1.01)); at(s).slit.box({ P: (x, y, z) => q.clone().add(v(x * Math.cos(a + 1.57) + z * Math.cos(a), y, x * Math.sin(a + 1.57) + z * Math.sin(a))) }, -.18, .18, 0, 1.4, -.05, .03, [.4, .4, .4]); }
  }
  // 길 오른쪽 아래 언덕 비탈 (숲과 바위)
  function hill(s0, s1, uF, yF) {
    const A = [0, 3, 10, 24, 46, 75, 105, 118], D = [0, 1.2, 5, 14, 30, 50, 70, 150], hy = (s, j) => yF(s) - D[j] + (j ? fbm(s * .02 + 3, A[j] * .03, 3) * 6 * ss(3, 30, A[j]) : 0) - (j === 1 ? .4 : 0), yAt = (s, a) => { let j = 0; while (j < 6 && A[j + 1] < a) j++; return mix(hy(s, j), hy(s, j + 1), (a - A[j]) / (A[j + 1] - A[j])); };
    rib(hillM, s0, s1, 3, 8, (s, j) => { const q = .8 + fbm(s * .03, A[j] * .05, 3) * .5; return [uF(s) + A[j], hy(s, j), 1.5 * q, 1.45 * q, 1.3 * q]; });
    for (let i = 0; i < (s1 - s0) / 10; i++) { const s = rr(s0, s1), a = rr(1, 20); addRub(s, uF(s) + a, rr(.8, 3.2), yAt(s, a)); }
    for (let i = 0; i < (s1 - s0) / 3.2; i++) { const s = rr(s0, s1), a = 4 + Math.pow(R(), 1.2) * 98, h = rr(6, 12); wood[gi(s)].push({ s, p: pos(s, uF(s) + a).setY(yAt(s, a) - .5), h, row: R() < .3 ? 0 : 1, c: [.9, 1, .75] }); }
    for (let i = 0; i < (s1 - s0) / 5; i++) { const s = rr(s0, s1), a = rr(.5, 12); addBush(s, uF(s) + a, yAt(s, a) - .1, rr(1, 2.4), [0, 2][R() * 2 | 0]); }
  }

  // ── 아치 성문: 문 안은 어둡고 폭이 좁다 ──
  function gatehouse() {
    const s0 = ZZ.gate, s1 = ZZ.gatee, sm = (s0 + s1) / 2, y = ground(sm, 0), F = FR(sm, 0, y - base(sm)), P = F.P, p = at(s0).block, w = right(sm) + .35, sp = 2.5, OUT = w + 6.5, TOP = 12.5, half = (s1 - s0) / 2, n = 14;
    const arc = i => [Math.cos(Math.PI * (1 - i / n)) * w, sp + Math.sin(Math.PI * (1 - i / n)) * w], DK = BLK.map(x => x * .9);
    for (const e of [1, -1]) { // e=1: 들어가는 쪽(뒤를 봄), e=-1: 나가는 쪽
      const z = e * half, q = (a, b, c, d) => e > 0 ? p.quad(a, b, c, d, DK) : p.quad(a, d, c, b, DK);
      for (let i = 0; i < n; i++) { const [x, yy] = arc(i), [X, Y] = arc(i + 1); q(P(x, yy, z), P(X, Y, z), P(X, TOP, z), P(x, TOP, z)); }
      q(P(-OUT, -8, z), P(-w, -8, z), P(-w, TOP, z), P(-OUT, TOP, z)); q(P(w, -8, z), P(OUT, -8, z), P(OUT, TOP, z), P(w, TOP, z));
      for (let i = 0; i <= n; i++) { const [x, yy] = arc(i), a = Math.PI * (1 - i / n); p.box(F, x - .3, x + .3, yy - .1, yy + .5, z - .12 * e, z + .25 * e, [1.25, 1.2, 1.1].map(c => c * BLK[0] * .55)); }
    }
    boxS(p, F, -OUT, -w - .2, -8, TOP, -half + .2, half - .2, BLK, y, 3, .5); boxS(p, F, w + .2, OUT, -8, TOP, -half + .2, half - .2, BLK, y, 3, .5); p.box(F, -w - .2, w + .2, sp + w + .3, TOP, -half + .2, half - .2, BLK);
    p.box(F, -OUT - .3, OUT + .3, TOP, TOP + .45, -half - .3, half + .3, BLK);
    for (let x = -OUT; x < OUT - .5; x += 2.2) for (const z of [-half - .3, half - .05]) p.box(F, x, x + 1.1, TOP + .45, TOP + 1.4, z, z + .35, BLK);
    // 문 안 굴: 벽에서 둥근 천장까지
    strip('block', s0 - .3, s1 + .3, .5, 17, (s, j) => { const l = left(s) - .35, r = right(s) + .35, c = (l + r) / 2, ww = (r - l) / 2, yy = ground(s, c), d = ss(s0, s0 + 9, s) * (1 - ss(s1 - 9, s1, s)), q = mix(.85, .4, d); let u, h; if (j === 0) { u = c - ww; h = -.3; } else if (j === 16) { u = c + ww; h = -.3; } else { const a = Math.PI * (1 - (j - 1) / 14); u = c + Math.cos(a) * ww; h = sp + Math.sin(a) * ww; } return [u, yy + h, BLK[0] * q, BLK[1] * q, BLK[2] * q]; }, 1);
    for (const e of [-1, 1]) tower(s0 + 2, e * (OUT + 1.2), y - 26, y + TOP + 2.5, 3.2, 1);
    for (let i = 0; i < 9; i++) { const x = (i % 2 ? 1 : -1) * rr(w + .8, OUT - .5); if (i < 5) addIvy(s0 - .02, x, y + TOP - .1, rr(1.6, 3), rr(3, 7), 'b'); else addIvy(s0 - .02, x, y - .2, rr(1.5, 2.6), rr(3, 6), 'b', 1); }
  }

  // ── 나무 비계: 왼쪽은 성의 바깥벽, 오른쪽은 낭떠러지 ──
  function scaffold() {
    const a = ZZ.gatee, b = ZZ.br;
    rib(flagF, a, ZZ.sc + 1.5, .5, 7, (s, j) => { const l = left(s) - .2, r = right(s) + .2, u = mix(l, r, j / 6); return [u, ground(s, u), 1.15, 1.12, 1.05]; });
    rib(deckF, ZZ.sc, b + 1, .5, 7, (s, j, i) => { const l = left(s) - .1, r = right(s) + .16, u = mix(l, r, j / 6), t = .82 + .26 * Math.abs(ns(i * .73, 3)), e = Math.min(u - l, r - u), q = t * mix(.7, 1, ss(0, .6, e)); return [u, ground(s, u) + .02, 1.25 * q, 1.18 * q, 1.08 * q]; });
    // 판 끝면, 장선, 난간, 비계 기둥
    strip('wood', ZZ.sc, b, 1, 3, (s, j) => { const r = right(s) + .16, y = ground(s, r) + .02; return [[r - .02, y + .01, .9, .8, .7], [r, y - .02, .7, .6, .5], [r + .01, y - .36, .4, .34, .28]][j]; });
    const posts = []; for (let s = ZZ.sc + .5; s < b; s += 2.4) posts.push(s);
    for (let i = 0; i < posts.length; i++) {
      const s = posts[i], c = at(s), r = right(s), y = ground(s, r), F = FR(s, 0, y - base(s)), br = brk(s) > .05, W = k.shade([.82, .7, .58], rr(.8, 1.1));
      c.wood.box(F, left(s) - .2, r + .45, -.48, -.2, -.1, .1, W); // 장선 끝이 밖으로 보인다
      const top = br ? rr(.2, .5) : 1.15; c.wood.box(F, r + .04, r + .2, -.5, top, -.08, .08, W);
      const n = posts[i + 1]; if (n && !br && brk(n) < .05) { const q = pos(n, right(n) + .12).setY(ground(n, right(n)) + 1.08), o = pos(s, r + .12).setY(y + 1.08); c.wood.tube(o, q, .055, .055, W, 4); c.wood.tube(o.clone().setY(y + .58), q.clone().setY(q.y - .5), .045, .045, W, 4); }
      else if (br && R() < .5) { const o = pos(s, r + .12).setY(y + top), q = pos(s + 1.6, r + .9).setY(y - 1.4); c.wood.tube(o, q, .05, .05, W, 4); }
      if (i % 2 === 0) { // 아래로 내린 비계
        const n2 = posts[i + 2], o = pos(s, r + .12).setY(y - .3), d = pos(s, r + .9).setY(y - 17); c.wood.tube(o, d, .1, .1, W, 5);
        if (n2) { const y2 = ground(n2, right(n2)); for (const h of [4.5, 9.5, 14]) c.wood.tube(pos(s, r + .12 + h * .045).setY(y - h), pos(n2, right(n2) + .12 + h * .045).setY(y2 - h), .06, .06, W, 4); c.wood.tube(pos(s, r + .3).setY(y - 4.5), pos(n2, right(n2) + .55).setY(y2 - 9.5), .05, .05, W, 4); }
        c.wood.tube(pos(s, r).setY(y - .45), pos(s, left(s) + 1.2).setY(y - 5.2), .07, .07, W, 4);
      }
    }
    // 왼쪽: 아래는 거친 바위, 위는 성벽
    const hr = s => 3 + fbm(s * .03, 2, 3) * 4 + 1.5 * ns(s * .11, 5);
    strip('cliff', a, b + 2, .8, 6, (s, j) => { const l = left(s), y = ground(s, l), h = hr(s), e = fbm(s * .09, j * .7, 3), P = [[l - 2.2 - e * .5, h], [l - 1.6 - e * .4, h * .8], [l - .9 - e * .6, h * .5], [l - .35 - e * .3, h * .22], [l - .12, .2], [l + .06, -.1]][j], q = [1, .95, .85, .72, .58, .45][j]; return [P[0], y + P[1], CL[0] * q, CL[1] * q, CL[2] * q]; });
    strip('block', a, b + 2, 1, 5, (s, j) => { const l = left(s), y = ground(s, l), h = hr(s), P = [[l - 3.6, 27], [l - 3.1, 26.5], [l - 2.7, 15], [l - 2.35, h + 3], [l - 2.1, h - .4]][j], st = 1 - .32 * ss(.35, .8, ns(s * .27, 13) * .5 + .5) * (j > 1 ? 1 : 0), q = [1.05, 1, .95, .85, .7][j]; return [P[0], y + P[1], BLK[0] * q * st, BLK[1] * q * st, BLK[2] * q * st]; });
    for (let s = a + 4; s < b; s += rr(3, 7)) { const l = left(s), y = ground(s, l), h = hr(s), e = fbm(s * .09, 0, 3); if (R() < .6) addIvy(s, l - 2.12, y + h - .4, rr(1.6, 3.4), rr(3, 9), 1, 1); else addBush(s, l - 1.9 - e * .5, y + h - .15, rr(.7, 1.6), [0, 1, 2][R() * 3 | 0]); if (R() < .6) addBush(s + 1, left(s + 1) - .08, ground(s + 1, left(s + 1)) + .05, rr(.25, .5), 3); }
    for (let s = a + 30; s < b; s += rr(14, 26)) { const l = left(s), y = ground(s, l), F = FR(s, l - 2.5, y - base(s)), h = rr(8, 20); at(s).slit.box(F, -.1, .05, h, h + rr(1.2, 2), -.2, .2, [.4, .4, .4]); }
    // 판자길 밑 절벽과 언덕
    strip('cliff', a, b + 2, 1.2, 6, (s, j) => { const l = left(s), r = right(s), y = ground(s, 0), e = fbm(s * .05 + 7, j * .8, 3), P = [[l - .25, -.5], [l + .9 + e, -4], [(l + r) / 2 + e * 2, -9], [r + 3 + e * 2, -18], [r + 9 + e * 3, -31], [r + 14, -44]][j], q = [.32, .45, .55, .62, .66, .66][j] * (.75 + .5 * Math.abs(ns(s * .09 + j * 1.7, 3))) * (1 - .3 * ss(.2, .7, ns(s * .5, j + 4) * .5 + .5)), m = ss(-.1, .4, fbm(s * .04 + j, 11, 3)) * (j > 1 ? .55 : 0); return [P[0], y + P[1], CL[0] * 1.35 * q * (1 - m * .5), CL[1] * 1.35 * q * (1 - m * .28), CL[2] * 1.35 * q * (1 - m * .62)]; });
    hill(a, b + 2, s => right(s) + 14, s => ground(s, 0) - 44);
    for (let s = a; s < b; s += rr(5, 10)) { const r = right(s), y = ground(s, 0), j = 3 + (R() * 2 | 0), e = fbm(s * .05 + 7, j * .8, 3); addBush(s, r + (j === 3 ? 3 + e * 2 : 9 + e * 3) + .2, y - (j === 3 ? 18.2 : 31.2), rr(1.4, 3), [0, 2][R() * 2 | 0]); }
    for (const [s0, s1] of GAPS) if (s0 > a) for (let i = 0; i < 5; i++) { const s = rr(s0, s1); addRub(s, right(s) + rr(-.5, .2), rr(.1, .25)); }
  }

  // ── 무너진 돌다리: 아치 사이 한 칸이 무너져 점프로 넘는다 ──
  function bridge() {
    const a = ZZ.br, b = ZZ.bre, piers = [a, 1298, 1334, 1370, b], pw = 2.6;
    const D = s => { for (const p of piers) if (Math.abs(s - p) < pw) return 72; for (let i = 0; i < piers.length - 1; i++) { const x0 = piers[i] + pw, x1 = piers[i + 1] - pw; if (s >= x0 && s <= x1) { const h = (x1 - x0) / 2, x = s - (x0 + x1) / 2; return 1.4 + h - Math.sqrt(Math.max(0, h * h - x * x)); } } return 72; };
    const brkB = s => Math.max(s < ZZ.ramp + 1 ? ss(ZZ.ramp - 4, ZZ.ramp, s) : 0, s > ZZ.gape - 1 ? 1 - ss(ZZ.gape, ZZ.gape + 4, s) : 0);
    const hp = s => mix(.88 + ns(s * .8, 6) * .05, -.1 + ns(s * 1.7, 2) * .3, brkB(s));
    for (const [s0, s1] of [[a - 2, ZZ.ramp], [ZZ.gape, b + 2]]) {
      rib(flagF, s0, s1, .5, 9, (s, j) => { const l = left(s) - .1, r = right(s) + .1, u = mix(l, r, j / 8), e = Math.min(u - l, r - u), lip = brkB(s) > .5 ? (ns(u * 2.3, s) * .5 + .5) * .5 * ss(.5, 1, brkB(s)) : 0, q = mix(.5, 1, ss(0, 1, e)) * (.88 + fbm(s * .07, u * .25, 2) * .3); return [u, ground(s, u) - lip, 1.2 * q, 1.16 * q, 1.08 * q]; });
      for (const e of [-1, 1]) strip('block', s0, s1, .5, 7, (s, j) => {
        const E = e > 0 ? right(s) : left(s), y = ground(s, E), h = hp(s), d = D(s), sd = e > 0 ? j : 6 - j, P = [[-.05, -.1], [.06, 0], [.06, h], [.58, h + .02], [.64, h - .14], [.66, -1.3], [.7, -d]][sd], q = [.55, .6, 1, 1.08, .95, .82, .5][sd], st = sd > 4 ? 1 - .35 * ss(.3, .8, ns(s * .4 + e, 9) * .5 + .5) : 1;
        return [E + e * P[0], y + P[1], BLK[0] * q * st, BLK[1] * q * st, BLK[2] * q * st];
      });
      strip('block', s0, s1, .5, 2, (s, j) => { const u = j ? right(s) + .7 : left(s) - .7, d = D(s), q = d > 60 ? .7 : mix(.45, .62, ss(2, 14, d)); return [u, ground(s, 0) - d, BLK[0] * q, BLK[1] * q, BLK[2] * q]; }, 1);
    }
    // 끊긴 단면
    for (const [s, e] of [[ZZ.ramp, -1], [ZZ.gape, 1]]) { const p = at(s).block, d = D(s), n = 10, l = left(s) - .7, r = right(s) + .7; for (let i = 0; i < n; i++) { const u0 = mix(l, r, i / n), u1 = mix(l, r, (i + 1) / n), t0 = ground(s, u0) - .1, t1 = ground(s, u1) - .1, b0 = ground(s, 0) - d * (.55 + .45 * Math.abs(ns(i * .8, s))), b1 = ground(s, 0) - d * (.55 + .45 * Math.abs(ns((i + 1) * .8, s))), A = pos(s, u0).setY(t0), B = pos(s, u1).setY(t1), Cq = pos(s, u1).setY(b1), Dq = pos(s, u0).setY(b0), col = BLK.map(x => x * .55); if (e > 0) p.quad(Dq, Cq, B, A, col); else p.quad(A, B, Cq, Dq, col); } }
    // 점프대: 무너진 끝에 걸쳐 놓은 판자
    rib(deckF, ZZ.ramp - 17, ZZ.ramp, .5, 7, (s, j, i) => { const u = mix(-3.6, 3.6, j / 6), t = .85 + .25 * Math.abs(ns(i * .61, 5)); return [u, ground(s, u) + .05, 1.15 * t, 1.08 * t, .98 * t]; }, { cast: 1 });
    { const s = ZZ.ramp - .2, F = FR(s, 0, ground(s, 0) - base(s)), W = [.6, .5, .42]; for (const x of [-3.3, -1.1, 1.1, 3.3]) at(s).wood.box(F, x - .14, x + .14, -3.4, .1, -.14, .14, W); at(s).wood.box(F, -3.7, 3.7, -.2, .05, -.12, .12, W); }
    for (let i = 0; i < 26; i++) { const s = rr(ZZ.ramp - 1, ZZ.gape + 1), u = rr(-4, 4) * 2.6; addRub(s, u, rr(.7, 2.3)); rub.at(-1).fall = rr(.1, .5); } // 무너져 내린 돌은 골짜기 바닥에 쌓인다. 높이는 땅을 만든 뒤 far()에서 맞춘다
    for (let i = 0; i < 18; i++) { const s = rr(a, b), e = R() < .5 ? -1 : 1, E = e > 0 ? right(s) : left(s); addIvy(s, E + e * .68, ground(s, E) - .1, rr(1.6, 3), rr(1.4, 5), e); }
    // 다리 양쪽 골짜기 비탈
    const mists = []; for (let i = 0; i < 22; i++) mists.push([pos(rr(a, b), rr(-90, 90), -rr(40, 70)), rr(14, 30), rr(.12, .28)]); bill(G[2], mists, 0, [.72, .76, .8]);
  }

  // ── 아랫마을 자갈 골목과 광장 ──
  function village() {
    const a = ZZ.bre, L = K.L, F0 = K.FINISH, ext = s => ss(ZZ.sq - 14, ZZ.sq + 2, s) * 4.3 + .3;
    rib(roadF, a - 2, L, 1.2, 13, (s, j) => { const l = left(s) - ext(s), r = right(s) + ext(s), u = mix(l, r, j / 12), e = Math.min(u - l, r - u), q = mix(.42, 1, ss(.05, 1.2, e)) * (.86 + fbm(s * .05, u * .2, 3) * .35), gut = Math.exp(-(((Math.abs(u - (left(s) + right(s)) / 2)) / .35) ** 2)) * .12; return [u, ground(s, mix(left(s), right(s), clamp((u - left(s)) / (right(s) - left(s)), 0, 1))) - gut, 3.5 * q, 3.35 * q, 3.1 * q]; });
    const TONES = [[1.8, 1.72, 1.56], [1.78, 1.58, 1.3], [1.62, 1.62, 1.58], [1.8, 1.62, 1.52], [1.9, 1.86, 1.78], [1.5, 1.42, 1.32], [1.7, 1.66, 1.5]];
    const ROOFS = [[1.55, .82, .6], [1.25, .88, .72], [.86, .9, .98], [1.4, .72, .52], [1.05, .95, .9]], SHUT = [[.62, .72, .58], [.5, .58, .7], [.66, .46, .34], [.56, .5, .44], null, null];
    const win = (c, F, x, y, w, h, sh, z = 0) => { // z: 벽 앞면. 유리는 창틀보다 안쪽에 들어가 있다
      const A = x - w / 2, B = x + w / 2, v = rr(.7, 1.1), g = z + .012; c.glass.quad(F.P(A, y, g), F.P(B, y, g), F.P(B, y + h, g), F.P(A, y + h, g), [v, v, v], pane.uv(R() * 4 | 0)); const T1 = TRIM.map(q => q * rr(.9, 1.08));
      for (const [a, b, d, e, o] of [[A - .13, A, y, y + h, .07], [B, B + .13, y, y + h, .07], [A - .17, B + .17, y + h, y + h + .17, .1], [A - .2, B + .2, y - .12, y, .16]]) c.trim.box(F, a, b, d, e, z - .03, z + o, T1);
      if (sh) for (const d of [-1, 1]) { const q = x + d * (w * .75 + .16), a = q - w * .25, b = q + w * .25; c.wood.box(F, a, b, y, y + h, z + .01, z + .055, sh); for (const t of [.12, .82]) c.wood.box(F, a, b, y + h * t, y + h * (t + .06), z + .055, z + .075, sh.map(q => q * .8)); } };
    const house = (s, e, W, fl, set) => {
      const c = at(s), u = (e < 0 ? left(s) : right(s)) + e * set, y = ground(s, u), F = frameAt(s, u, y - base(s), e), H = fl * 3 + .7, D = rr(7, 10), w2 = W / 2, tone = TONES[R() * TONES.length | 0].map((x, i) => x * rr(.92, 1.05) * [.95, .98, 1.05][i]), sh = SHUT[R() * SHUT.length | 0], ston = STONE.map(x => x * rr(.9, 1.1));
      boxS(c.plaster, F, -w2, w2, 2.9, H, -D, 0, tone, y, 6, .78); boxS(c.wall, F, -w2 - .16, w2 + .16, -14, 3.05, -D, .06, ston, y, 2.4, .45); boxS(c.plaster, F, -w2 - .16, w2 + .16, 2.9, H - .25, -D * .6, -.12, tone.map(q => q * .7), y, 6, .78); // 옆집과 사이가 벌어지지 않게
      if (R() < .25) for (const x of [-w2, w2 - .42]) for (let yy = 3.1; yy < H - .3; yy += 1.12) c.trim.box(F, x - .02, x + .44, yy, yy + .46, -.06, .05, TRIM);
      const nB = Math.max(1, Math.round(W / 2.6)), bw = W / nB, door = R() * nB | 0;
      for (let f = 1; f < fl; f++) for (let i = 0; i < nB; i++) win(c, F, -w2 + (i + .5) * bw, f * 3 + .85, .92, 1.45, sh);
      for (let i = 0; i < nB; i++) { const x = -w2 + (i + .5) * bw; if (i === door) { c.wood.box(F, x - .62, x + .62, -.2, 2.35, -.04, .02, [.5, .4, .32].map(q => q * rr(.8, 1.2))); c.trim.box(F, x - .82, x + .82, 2.35, 2.6, -.05, .14, TRIM); for (const d of [-.82, .62]) c.trim.box(F, x + d, x + d + .2, -.2, 2.35, -.05, .12, TRIM); } else win(c, F, x, 1.05, .8, 1.15, null, .06); }
      const rh = rr(2.2, 3.4), o = .5, y1 = H, P = F.P, rc = ROOFS[R() * ROOFS.length | 0].map(x => x * rr(.88, 1.06)), rl = P(-w2 - o, y1 + rh, -D / 2), rq = P(w2 + o, y1 + rh, -D / 2);
      c.tile.quadM(P(-w2 - o, y1 - .2, o), P(w2 + o, y1 - .2, o), rq, rl, rc); c.tile.quadM(P(w2 + o, y1 - .2, -D - o), P(-w2 - o, y1 - .2, -D - o), rl, rq, rc);
      c.roof.box(F, -w2 - o, w2 + o, y1 - .32, y1 - .18, -.02, o + .02, rc.map(x => x * .55));
      for (const x of [-w2, w2]) { const A = P(x, y1 - .1, 0), B = P(x, y1 - .1, -D), t = P(x, y1 + rh * .95, -D / 2); x < 0 ? c.plaster.quad(B, A, t, t, tone) : c.plaster.quad(A, B, t, t, tone); }
      if (R() < .6) c.wall.box(F, W * .2, W * .2 + .7, y1 + .6, y1 + rh + .9, -D * .7, -D * .7 + .6, ston);
      if (R() < .35) for (let i = 0; i < 3; i++) { const S = s + rr(-w2, w2) * .8; addIvy(S, (e < 0 ? left(S) : right(S)) + e * (set - .1), y - .1, rr(1.2, 2.4), rr(2, H * .85), -e, 1); }
      for (let i = 0; i < 3; i++) { const S = s + rr(-w2, w2), U = (e < 0 ? left(S) : right(S)) + e * rr(.05, .25); if (R() < .6) addBush(S, U, ground(S, U) - .02, rr(.25, .5)); }
    };
    // 골목 아치(집과 집 사이를 건너지른 돌다리)
    const arches = [1560, 1832, 2096];
    const arch = s => { const c = at(s).block, l = left(s) - .4, r = right(s) + .4, cx = (l + r) / 2, y = ground(s, cx), F = FR(s, cx, y - base(s)), P = F.P, rad = (r - l) / 2, sp = 3.4, top = sp + rad + 1.6, t = .9, n = 12, out = rad + 2.2, arc = i => [Math.cos(Math.PI * (1 - i / n)) * rad, sp + Math.sin(Math.PI * (1 - i / n)) * rad], col = BLK.map(x => x * .9);
      for (const z of [t, -t]) { const q = (A, B, Cq, Dq) => z > 0 ? c.quad(A, B, Cq, Dq, col) : c.quad(A, Dq, Cq, B, col); for (let i = 0; i < n; i++) { const [x, yy] = arc(i), [X, Y] = arc(i + 1); q(P(x, yy, z), P(X, Y, z), P(X, top, z), P(x, top, z)); } q(P(-out, -2, z), P(-rad, -2, z), P(-rad, top, z), P(-out, top, z)); q(P(rad, -2, z), P(out, -2, z), P(out, top, z), P(rad, top, z)); }
      for (let i = 0; i < n; i++) { const [x, yy] = arc(i), [X, Y] = arc(i + 1); c.quad(P(x, yy, t), P(x, yy, -t), P(X, Y, -t), P(X, Y, t), col.map(q => q * .6)); }
      c.box(F, -out - .1, out + .1, top, top + .3, -t - .15, t + .15, col); at(s).roof.box(F, -out, out, top + .3, top + .5, -t - .3, t + .3, [1.3, .8, .62]); };
    arches.forEach(arch);
    for (const e of [-1, 1]) for (let s = a + 4; s < L - 4;) {
      const sq = s > ZZ.sq - 6, W = sq ? rr(9, 13) : rr(5.5, 9.5), m = s + W / 2;
      if (!sq && R() < .12) { const l = W; strip('wall', s, s + l, 1, 4, (q, j) => { const E = e < 0 ? left(q) : right(q), y = ground(q, E), h = 2.6 + ns(q * .2, e) * .3, P = [[-.05, -.1], [.12, 1], [.14, h], [1.2, h]][e < 0 ? 3 - j : j]; return [E + e * P[0], y + P[1], STONE[0] * (P[1] > 1 ? 1 : .55), STONE[1] * (P[1] > 1 ? .97 : .55), STONE[2] * (P[1] > 1 ? .9 : .5)]; }); for (let i = 0; i < 6; i++) { const q = rr(s, s + l), E = e < 0 ? left(q) : right(q); addBush(q, E + e * rr(.5, 1.6), ground(q, E) + 2.45, rr(1.2, 2.4), [0, 2][R() * 2 | 0]); if (i < 2) addIvy(q, E + e * .1, ground(q, E) + 2.62, rr(1.2, 2.2), rr(.8, 2), -e); if (!i) wood[gi(q)].push({ s: q, p: pos(q, E + e * 4.5).setY(ground(q, E) + 1.6), h: rr(5, 8), row: 1, c: [.9, 1, .75] }); } s += l; continue; }
      house(m, e, W - .25, sq ? 3 + (R() * 2 | 0) : 2 + (R() * 3 | 0), sq ? ext(m) + .2 : .35); s += W;
    }
    // 광장: 나무 울타리, 관중, 결승 문
    const crowd = [];
    for (let s = ZZ.sq + 20; s < L - 30; s += 2) for (const e of [-1, 1]) { const E = e < 0 ? left(s) : right(s), F = FR(s + 1, E + e * .45, ground(s, E) - base(s)), y = ground(s, E); boxS(at(s).wood, F, -.05, .05, 0, 1.05, -1, 1, [.85, .74, .6], y, .5, .6); at(s).wood.box(F, -.07, .07, .85, 1.0, -1, 1, [.95, .82, .66]); for (let i = 0; i < 3; i++) if (R() < .85) { const S = s + rr(0, 2), U = E + e * rr(1, 3.9), q = rr(.6, 1); crowd.push({ s: S, p: pos(S, U).setY(ground(S, E)), ry: -K.head(S) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0, c: [q, q * .95, q * .92] }); } }
    people(G[GR.length - 1], crowd, card(T.people));
    { const s = F0, F = FR(s, 0, ground(s, 0) - base(s)), p = at(s).wood, y = ground(s, 0), Dk = [.32, .25, .2], RED = [1.1, .3, .22], w = right(s) + .4; for (const e of [-1, 1]) boxS(p, F, e * w - .3, e * w + .3, -1, 5.4, -.3, .3, Dk, y, 1, .7); p.box(F, -w - .4, w + .4, 4.5, 5.4, -.36, .36, RED); for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { const x = -w + i * (w * 2 / 32), c = (i + j) % 2 ? [1.6, 1.55, 1.45] : [.12, .12, .13]; p.box(F, x, x + w * 2 / 32, 4.58 + j * .38, 4.96 + j * .38, -.4, .4, c); } }
  }

  // ── 먼 풍경: 골짜기, 언덕, 안개 속 성탑 ──
  function far() {
    const g = FAR, smp = [], dep = s => mix(mix(mix(30, 50, ss(840, 900, s)), 80, ss(1240, 1270, s)), 9, ss(1395, 1420, s));
    for (let s = 0; s <= K.L; s += 10) { const p = pos(s, 0); smp.push([p.x, p.z, base(s), dep(s)]); }
    const cen = pos(1300, 0);
    const H = (x, z) => { let d2 = 1e18, b = 0, dp = 0; for (const q of smp) { const dx = x - q[0], dz = z - q[1], e = dx * dx + dz * dz; if (e < d2) { d2 = e; b = q[2]; dp = q[3]; } } const d = Math.sqrt(d2), hills = b - 215 + fbm(x * .0011 + 3, z * .0011, 5) * mix(40, 280, ss(200, 2600, d)) + ss(500, 2600, d) * 520 + Math.abs(fbm(x * .003, z * .003, 3)) * 50, ridge = b - dp - .5 * d + fbm(x * .008, z * .008, 3) * 14 * ss(20, 140, d); return Math.min(Math.max(hills, ridge), b - dp - .2 * d + ss(150, 500, d) * 1e5); };
    const S = 7000, n = 96, mg = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), A = mg.attributes.position, uv = mg.attributes.uv, col = new Float32Array(A.count * 3);
    for (let i = 0; i < A.count; i++) { const x = A.getX(i) + cen.x, z = A.getZ(i) + cen.z; A.setY(i, H(x, z)); uv.setXY(i, x / 170, z / 170); }
    mg.computeVertexNormals(); const N = mg.attributes.normal, lay = grid(n, n, (i, j) => A.getY(j * (n + 1) + i)), HM = (x, z) => lay((x - cen.x + S / 2) / S * n, (z - cen.z + S / 2) / S * n); // 그려진 땅의 높이
    for (const e of rub) if (e.fall) e.p.y = HM(e.p.x, e.p.z) - e.k * e.fall;
    for (let i = 0; i < A.count; i++) { const st = ss(.8, .55, N.getY(i)), w = .85 + fbm(A.getX(i) * .004, A.getZ(i) * .004, 3) * .5; col.set([mix(.7, .8, st) * w, mix(.7, .78, st) * w, mix(.6, .72, st) * w], i * 3); }
    mg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const tm = add(g, mg, tri({ c: T.lime_c, n: T.lime_n, k: .02, bump: 1.6, top: { ...forest, k: 1 / 78, tint: [.95, 1, .78] } }), { rec: false }); tm.position.set(cen.x, 0, cen.z); tm.updateMatrix();
    // 먼 성탑들
    const fp = new Pile(), D = pos(K.L, 0).sub(pos(0, 0)).setY(0).normalize(), Q = v(-D.z, 0, D.x), o0 = pos(700, 0), TW = [.95, .93, .9];
    const tw = (p, r, h, cone) => { fp.tube(p.clone().setY(p.y - 20), p.clone().setY(p.y + h), r, r * .95, TW, 12); fp.tube(p.clone().setY(p.y + h), p.clone().setY(p.y + h + 1.5), r * 1.12, r * 1.12, TW, 12); if (cone) fp.tube(p.clone().setY(p.y + h + 1.2), p.clone().setY(p.y + h + r * 2.6), r * 1.2, .05, [1.5, 1.45, 1.45], 12); else for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, q = p.clone().add(v(Math.cos(a) * r * 1.05, h + 1.5, Math.sin(a) * r * 1.05)); fp.box({ P: (x, y, z) => q.clone().add(v(x, y, z)) }, -.8, .8, 0, 1.6, -.8, .8, TW); } };
    const spot0 = (f, r) => { const p = o0.clone().addScaledVector(D, f).addScaledVector(Q, r); p.y = H(p.x, p.z) - 3; return p; }, spot = (f, r) => { let b = null; for (let i = 0; i < 14; i++) { const p = spot0(f + rr(-140, 140), r + rr(-140, 140)); if (!b || p.y > b.y) b = p; } return b; };
    const TP = []; for (const [f, r, rad, h, c] of [[700, 520, 9, 48, 1], [1300, 650, 10, 54, 1], [2100, -480, 10, 58, 1], [400, -600, 8, 44, 0], [2600, 600, 9, 50, 1], [1000, -800, 8, 46, 1], [1900, 900, 11, 52, 0], [2900, -200, 9, 50, 0]]) { const p = spot(f, r); p.y = HM(p.x, p.z) - 3; TP.push(p); tw(p, rad, h, c); if (R() < .7) { const q = p.clone().addScaledVector(Q, rr(30, 50) * (R() < .5 ? -1 : 1)).addScaledVector(D, rr(-25, 25)); q.y = HM(q.x, q.z) - 3; tw(q, rad * .7, h * .7, 1 - c); const Fm = { P: (x, y, z) => p.clone().lerp(q, x).add(v(0, y, 0)).addScaledVector(q.clone().sub(p).normalize().cross(v(0, 1, 0)), z) }; fp.box(Fm, 0, 1, -16, h * .45, -1.6, 1.6, TW); } }
    add(g, fp.geo(), M.block, { rec: false });
    const haze = []; for (let i = 0; i < 18; i++) { const p = spot0(rr(200, 2600), rr(-1300, 1300)); p.y += rr(15, 45); haze.push([p, rr(60, 110), rr(.05, .12)]); } bill(g, haze, 0, [.7, .74, .78]);
    // 아랫마을 둘레 비탈의 지붕들
    const unit = new Pile(), ONE = [1, 1, 1], RF = [.55, .3, .22]; unit.box({ P: v }, -.5, .5, -1.2, 1, -.5, .5, ONE); unit.quad(v(-.58, .98, .6), v(.58, .98, .6), v(.58, 1.55, 0), v(-.58, 1.55, 0), RF); unit.quad(v(.58, .98, -.6), v(-.58, .98, -.6), v(-.58, 1.55, 0), v(.58, 1.55, 0), RF);
    const spots = []; for (let i = 0; i < 900 && spots.length < 260; i++) { const s = rr(ZZ.bre + 20, K.L), e = R() < .5 ? -1 : 1, d = rr(22, 170), u = (e < 0 ? left(s) : right(s)) + e * d, p = pos(s, u); p.y = HM(p.x, p.z) - .3; if (smp.every(q => (q[0] - p.x) ** 2 + (q[1] - p.z) ** 2 > 17 * 17)) spots.push(p); }
    inst(g, unit.geo(), tri({ c: T.plaster_c, n: T.stucco_n, k: .4, hue: .5 }), spots.length, (d, i) => { const q = rr(6, 10), w = rr(1.3, 1.9); d.position.copy(spots[i]); d.rotation.set(0, rr(0, 6.28), 0); d.scale.set(q * rr(.9, 1.4), rr(4.5, 8), q); return [1.0 * w, .92 * w, .8 * w]; });
  }
}
