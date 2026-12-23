// 피오르: 눈 덮인 고개 찻길(노란 중앙선) → 바다 위 풀밭 능선 외길(오른쪽 낭떠러지) → 비 오는 피오르 마을(젖은 찻길, 빨간·검은 나무집, 풀 지붕) → 바닷가 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v } from '../../kit.js';
import { sunAt } from '../../look.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const P1 = 880, P2 = 1500; // 고개 → 능선 → 마을
const OPEN = [[935, 1465]]; // 오른쪽 낭떠러지
const win = (L, s, e = 7) => { let k = 0; for (const [a, b] of L) k = Math.max(k, ss(a - e, a + e, s) * (1 - ss(b - e, b + e, s))); return k; };
const w0 = s => 1 - ss(P1 - 40, P1 + 20, s), w2 = s => ss(P2 - 30, P2 + 30, s), w1 = s => (1 - w0(s)) * (1 - w2(s)), oR = s => win(OPEN, s), oF = s => win(OPEN, s, 45);
const LOOK = o => ({ top: C(.05, .15, .4), mid: C(.27, .44, .7), hor: C(.84, .86, .9), fog: C(.6, .69, .82), fd: .00024, fh: .0014, glow: .8, hs: C(.58, .71, .95), hg: C(.4, .42, .34), hi: 1, sun: C(1, .92, .79), si: 4.3, cloud: .35, star: 0, ex: .84, env: .75, amb: .62, ...o });
export const def = {
  id: 'fjord', L: 2700, finish: 2580, sun: sunAt(112, 50), Z: {}, rocks: false,
  turn: [[40, 0], [115, .85], [190, -.95], [265, .94], [335, -.85], [420, .95], [480, -.68], [560, .85], [640, -.95], [720, .77], [800, -.51], [880, 0], [960, .26], [1040, -.34], [1120, .31], [1210, -.27], [1300, .34], [1400, -.26], [1500, 0], [1560, .59], [1625, -.71], [1700, .51], [1790, -.54], [1880, .44], [1980, -.61], [2080, .51], [2180, -.44], [2280, .34], [2380, -.37], [2460, 0], [9999, 0]],
  grade: [[25, -.03], [60, -.21], [880, -.19], [1500, -.2], [2300, -.13], [2450, -.07], [9999, -.015]],
  wl: [[60, 8], [120, 4.6], [870, 4.6], [905, 3], [935, 1.8], [1470, 1.8], [1500, 3], [1530, 3.8], [2440, 3.8], [9999, 5]],
  wr: [[60, 8], [120, 4.6], [870, 4.6], [905, 3], [935, 1.8], [1470, 1.8], [1500, 3], [1530, 3.8], [2440, 3.8], [9999, 5]],
  ramps: [{ s: 330, len: 22, h: 4.2, w: 2.6, u: 0 }, { s: 700, len: 24, h: 5, w: 2.8, u: 0 }, { s: 1130, len: 20, h: 3.8, w: 1.6, u: 0 }, { s: 1385, len: 22, h: 4.4, w: 1.6, u: 0 }, { s: 2060, len: 22, h: 4.2, w: 2.6, u: 0 }],
  humps: [[520, 9, .7], [1030, 8, .8], [1260, 8, .9], [1760, 9, .8], [2300, 9, .9]],
  bump(s, u) { const d = w1(s); return fbm(s * .06, u * .14, 2) * (.06 + .22 * d) + d * fbm(s * .25 + 4, u * .5, 2) * .09; },
  open: s => OPEN.some(([a, b]) => s > a + 3 && s < b - 3),
  parts: [
    { to: P1, blend: [P1 - 50, P1 + 10], free: 1, dust: [.55, .55, .58], da: .18, rate: 10, bob: .6, snd: 2, look: LOOK() },
    { to: P2, blend: [P2 - 30, P2 + 30], dust: [.5, .38, .26], da: .36, rate: 30, bob: 1.1, snd: 1, amb: .14,
      look: LOOK({ top: C(.15, .25, .43), mid: C(.42, .53, .68), hor: C(.86, .87, .88), fog: C(.66, .72, .79), fd: .0004, hs: C(.68, .76, .9), hg: C(.34, .37, .25), hi: 1.15, sun: C(1, .93, .82), si: 3.1, cloud: .65, ex: .84 }) },
    { dust: [.42, .44, .47], da: .14, rate: 18, bob: .8, snd: 2, amb: .3,
      look: LOOK({ top: C(.15, .18, .23), mid: C(.34, .38, .44), hor: C(.7, .69, .66), fog: C(.45, .49, .53), fd: .00095, fh: .002, glow: .35, hs: C(.56, .61, .69), hg: C(.2, .23, .17), hi: 1.3, sun: C(1, .87, .68), si: 1.3, cloud: 1, ex: .95, env: 1 }) }],
  tunnels: [],
  dn: s => oR(s) * .7,
  warm: [20, 300, 600, 870, 950, 1200, 1480, 1550, 1900, 2300, 2560],
};

export async function build(k, scene, tick) {
  await k.need('crag_c crag_n turf_c turf_n tar_c tar_n plank_c plank_n wall_c wall_n keep_c keep_n slate_c slate_n snow_c trail_n');
  const { T, add, tri, flat, ribbon, Pile, frameAt, people, bushes, boulders, trees, verge, card, bill, pane, time, an } = k;
  const G = [0, 1, 2, 3, 4].map(() => { const g = new THREE.Group(); scene.add(g); return g; }); // 0 고개, 1 능선, 2 마을, 3 늘 보임, 4 비
  const R = K.rnd(1905), rr = (a, b) => a + (b - a) * R(), L = def.L, F = def.finish, SEA = base(F) - 2.2; tick();
  const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = an; return t; };

  // ── 길과 양옆 땅 ──
  const kav = new Float32Array(L + 2); { const c = []; for (let s = 0; s <= L + 1; s++) c.push(K.curv(s)); for (let s = 0; s <= L + 1; s++) { let a = 0, n = 0; for (let q = -60; q <= 60; q += 4) { a += c[clamp(s + q, 0, L + 1)]; n++; } kav[s] = a / n; } }
  const ext = (s, sd) => { const q = kav[clamp(Math.round(s), 0, L + 1)] * sd; return q > 0 ? clamp(.6 / q, 25, 700) : 700; }, far = (s, sd, A) => { const e = ext(s, sd); return e * Math.tanh(A / e); };
  const leftY = (s, A) => {
    const g0 = ground(s, left(s) - .7), n = fbm(s * .006, A * .007 + 3, 4), a = w0(s), b = w1(s), c = w2(s);
    const yP = g0 + 1 * ss(0, 2, A) + A * .42 + n * 30 * ss(15, 150, A) + fbm(s * .03, A * .03, 3) * 3 * ss(3, 30, A);
    const yR = g0 - .3 * ss(0, 1.2, A) - Math.max(0, A - 1) * .85 + fbm(s * .02, A * .02 + 7, 3) * 8 * ss(4, 60, A);
    const yV = g0 + .5 * ss(0, 2, A) + A * .16 + Math.max(0, A - 70) * .7 + n * 40 * ss(60, 250, A);
    return Math.max(SEA - 8, a * yP + b * yR + c * yV);
  };
  const rightY = (s, A) => {
    const g0 = ground(s, right(s) + .7), n = fbm(s * .013 + 5, A * .015, 4), a = w0(s), b = w1(s), c = w2(s);
    const yP = g0 + .3 * ss(0, 1.5, A) - A * .34 + n * 9 * ss(5, 60, A);
    const yR = g0 - .2 - Math.max(0, A - .4) * 2.4 + n * Math.min(14, A * .2);
    const yV = g0 + .3 * ss(0, 1.5, A) - A * .2 + n * 3 * ss(8, 40, A);
    return Math.max(SEA - 8, a * yP + b * yR + c * yV);
  };
  // 눈이 덮인 만큼(0~1): 고갯마루는 온통 눈, 내려오면서 응달에만 남는다
  const snowQ = (s, A, y) => clamp(w0(s) * ss(.02, .3, fbm(s * .02 + 9, A * .03, 3)) * .9 + ss(SEA + 320, SEA + 415, y + fbm(s * .04, A * .04, 3) * 45), 0, 1);
  // 꼭짓점 색은 얼룩: 고개는 누렇고 마을은 짙푸르다. 파랑에 눈을 얹는다
  const land = (s, A, y, side) => {
    const n = fbm(s * .04, A * .04 + side, 3), d = ss(-.15, .45, fbm(s * .013 + 4, A * .02 + side, 3) + w0(s) * .25 - w2(s) * .2), e = (.92 + n * .28) * (y < SEA + 1.5 ? .6 : 1) * (1 - .16 * ss(20, 200, A));
    const r = mix(.86, 1.45, d) * e; return [r, mix(1, 1.08, d) * e, r + 4 * snowQ(s, A, y)];
  };
  const landM = tri({ c: T.crag_c, n: T.crag_n, k: .075, bump: 1.6, hue: .7, tint: [.95, 1.12, 1.8], lay: [.74, .77, .83], top: { c: T.turf_c, n: T.turf_n, k: 1 / 12, tint: [1.02, 1.24, 1.05] } });
  const er = s => right(s) + .7 + (ns(s * .45, 3) * .3 + ns(s * 1.6, 8) * .14) * oR(s), rag = (s, e) => .6 * (ns(s * .5, e * 9) * .5 + .5); // 길 끝은 들쭉날쭉하다
  const NL = 16, NM = 9, NR = 20, AL = t => .8 + 330 * t * t + ss(.85, 1, t) * 350, AR = t => 300 * t * t + ss(.85, 1, t) * 250;
  const on = (s, sd, a) => { const N = sd < 0 ? NL : NR, f = sd < 0 ? leftY : rightY, at = j => far(s, sd, (sd < 0 ? AL : AR)(j / (N - 1))); let j = 0; while (j < N - 2 && at(j + 1) < a) j++; const p = at(j), q = at(j + 1); return mix(f(s, p), f(s, q), clamp((a - p) / (q - p), 0, 1)); }; // 그물눈 위의 높이
  const sideL = (s, j) => { const t = (NL - 1 - j) / (NL - 1), A = far(s, -1, .8 + 330 * t * t + ss(.85, 1, t) * 350), y = mix(leftY(s, A), SEA - 6, ss(.85, 1, t)); return [left(s) - .7 - A, y, ...land(s, A, y, -1)]; };
  const sideR = (s, j) => {
    const t = j / (NR - 1), o = mix(oR(s), oF(s), ss(.02, .35, t)), r = er(s) - .7 - rag(s, 2) * (1 - oR(s)), g0 = ground(s, r + .7) - .1 * (1 - oR(s)), Dc = Math.max(30, g0 - SEA);
    const h = -Dc * Math.pow(t, 1.3), Ac = -h * .32 + (j ? fbm(s * .05 + 9, h * .03, 4) * Math.min(14, -h * .25) : 0) + ss(.8, 1, t) * 420, yc = g0 + h - (j ? .1 : 0);
    const Ab = 300 * t * t + ss(.85, 1, t) * 250, yb = mix(rightY(s, Ab), SEA - 6, ss(.85, 1, t)), A = mix(Ab, Ac, o), y = mix(yb, yc, o);
    return [r + .7 + far(s, 1, A), y, ...land(s, A, y, 1)];
  };
  const big = (g, mat, s0, s1, ds, M, f, len = 240) => {
    const n = Math.ceil((s1 - s0) / ds) + 1, Pp = new Float32Array(n * M * 3), Cc = new Float32Array(n * M * 3), p = v(0, 0, 0);
    for (let i = 0; i < n; i++) { const s = Math.min(s1, s0 + i * ds); for (let j = 0; j < M; j++) { const r = f(s, j), q = i * M + j; pos(s, r[0], 0, p); Pp.set([p.x, r[1], p.z], q * 3); Cc.set([r[2], r[3], r[4]], q * 3); } }
    const idx = (a, b) => { const x = []; for (let i = a; i < b; i++) for (let j = 0; j < M - 1; j++) { const q = i * M + j; x.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); } return x; };
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(Pp, 3)); w.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); w.setIndex(idx(0, n - 1)); w.computeVertexNormals();
    const step = Math.round(len / ds); for (let a = 0; a < n - 1; a += step) { const b = Math.min(n - 1, a + step), q = new THREE.BufferGeometry(), bx = new THREE.Box3(); for (const kk in w.attributes) q.setAttribute(kk, w.attributes[kk]); q.setIndex(idx(a, b)); for (let i = a * M; i < (b + 1) * M; i++) bx.expandByPoint(p.fromArray(Pp, i * 3)); q.boundingBox = bx; q.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); add(g, q, mat); }
  };
  big(G[3], landM, 0, L, 1.5, NL + 1, (s, j) => { if (j < NL) return sideL(s, j); const u = left(s) - .7 + rag(s, 1), y = ground(s, u) - .1; return [u, y, ...land(s, 0, y, -1)]; });
  big(G[3], landM, 0, L, 2, NR, sideR); tick();
  // 찻길(고개·마을): 바랜 아스팔트. 마을은 젖어 번들거린다. 능선은 흙 외길
  const REP = new THREE.Vector2(1 / 3.4, 1 / 3.4), dryRd = flat({ c: T.tar_c, n: T.tar_n, rep: REP, bump: .8, rough: .88 }), wetRd = flat({ c: T.tar_c, n: T.tar_n, rep: REP, bump: .6, wet: 1, env: 1.15 });
  const dirtM = flat({ c: T.sand_c, n: T.sand_n, rep: new THREE.Vector2(1 / 2.6, 1 / 2.6), bump: 1.3, rough: .95 }), NK = 13;
  const road = (s, j) => { const q = j / (NK - 1), u = mix(left(s) - .9, right(s) + .9, q), m = Math.abs(q - .5) * 2, n = fbm(s * .05, u * .3, 3), h = Math.max(1, (right(s) - left(s)) / 4), t = Math.exp(-(((Math.abs(Math.abs(u) - h) - .75) / .45) ** 2)), e = (1.02 + n * .22 - t * .13) * (m > .9 ? .8 : 1) * mix(1, .5, w2(s)); return [u, ground(s, u) - (m > .95 ? .1 : 0), e, e, e * 1.02]; }; // 바퀴가 다니는 자리는 닳아 조금 어둡다
  const DIRT = [.62, .84, 1.12], trail = (s, j) => { const q = j / (NM - 1), u = mix(left(s) - .9, oR(s) > .02 ? er(s) : right(s) + .9, q), m = Math.abs(q - .5) * 2, n = fbm(s * .12, u * .5, 3), e = 1 + n * .3 - .18 * Math.exp(-u * u * 1.6); return [u, ground(s, u) - (m > .95 && (j === 0 || oR(s) < .5) ? .09 : 0), ...k.shade(DIRT, e)]; };
  ribbon(G[3], dryRd, 0, P1 + 30, 1.5, NK, road); ribbon(G[3], dirtM, P1 + 30, P2 - 10, 1.5, NM, trail); ribbon(G[3], wetRd, P2 - 10, L, 1.5, NK, road); tick();
  // 차선: 고개는 노란 두 줄, 마을은 흰 점선. 양 가장자리는 흰 줄
  const lineM = flat({ c: T.tar_c, n: T.tar_n, rep: REP, bump: .5, rough: .75, wear: .79, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const stripe = (p, s0, s1, uf, w, col, dash = 0, gap = 0) => { for (let s = s0; s < s1; s += dash ? dash + gap : 1.5) { const e = Math.min(s1, s + (dash || 1.5)); const a = uf(s), b = uf(e), q = (ss_, u) => pos(ss_, u).setY(ground(ss_, u) + .018); p.quad(q(s, a - w), q(s, a + w), q(e, b + w), q(e, b - w), col, [a - w, s, a + w, s, b + w, e, b - w, e]); } };
  const YL = [3.9, 2.7, .42], WH = [4, 4.1, 4];
  { const p = new Pile(); for (const o of [-.13, .13]) stripe(p, 24, P1 - 8, () => o, .055, YL); for (const sd of [-1, 1]) stripe(p, 24, P1 - 8, s => sd < 0 ? left(s) + .3 : right(s) - .3, .07, WH); add(G[0], p.geo(), lineM, { rec: 1 }); }
  { const p = new Pile(); stripe(p, P2 + 30, F + 40, () => 0, .07, WH, 3, 6); for (const sd of [-1, 1]) stripe(p, P2 + 30, F + 40, s => sd < 0 ? left(s) + .3 : right(s) - .3, .07, WH); add(G[2], p.geo(), lineM, { rec: 1 }); }
  tick();
  // 점프대: 고개와 마을은 나무판, 능선은 흙 둔덕
  const deckM = flat({ c: T.plank_c, n: T.plank_n, rep: new THREE.Vector2(1 / 2.4, 1 / 2.4), bump: 1, rough: .85 });
  for (const r of K.RAMPS) {
    const wood = r.s < P1 || r.s > P2, m = 10, g = r.s < P1 ? G[0] : r.s < P2 ? G[1] : G[2], mat = wood ? deckM : dirtM, B = wood ? k.shade([1, 1, 1], r.s > P2 ? .55 : .95) : DIRT, LIP = wood ? [2.3, 1.95, .5] : [2, 2.4, .9];
    ribbon(g, mat, r.s - r.len, r.s, 1, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, lip = s > r.s - 1.3; return [u * .998, ground(s, u * .996) + .03, ...k.shade(lip ? LIP : B, .92 + .16 * (ns(s * 2.3, j * 3) * .5 + .5))]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(g, mat, r.s - r.len, r.s, 1, 5, (s, j) => { const t = K.rampAt(s, r.u); return [r.u + sd * (r.w + (4 - j) / 4 * (wood ? .04 : .7)), ground(s, r.u + r.w * sd * 1.3) - .3 + (t + .3) * j / 4, ...k.shade(B, .72), s, j * (t + .3) / 4]; }, { cast: 1, flip: sd > 0 });
    const p = new Pile(), y0 = ground(r.s + .1, 0) - .5, y1 = ground(r.s, 0) + .03, q = (u, y) => pos(r.s, u).setY(y); for (let i = 0; i < 6; i++) { const a = r.u - r.w + i / 3 * r.w, b = a + r.w / 3; p.quadM(q(b, y0), q(a, y0), q(a, y1), q(b, y1), k.shade(B, .6)); } add(g, p.geo(), mat, { cast: 1 });
  }
  tick();

  // ── 고개: 길가 눈 무더기, 전나무, 안내 기둥 ──
  const pines = [[], [], []], birch = [[], [], []], grp = s => s < P1 + 40 ? 0 : s < P2 + 20 ? 1 : 2, uOf = (s, e, a) => e < 0 ? left(s) - .7 - a : right(s) + .7 + a, gy = (s, e, a) => on(s, e, a);
  // 제설차가 밀어 놓은 눈 둑: 길을 따라 이어지며 높낮이가 들쭉날쭉하다
  const snowM = flat({ c: T.snow_c, n: T.trail_n, rep: new THREE.Vector2(1 / 3.1, 1 / 3.1), bump: 1.1, rough: .8, env: .5, spark: 1 });
  for (const e of [-1, 1]) ribbon(G[0], snowM, 60, 640, .8, 9, (s, j) => {
    const x = [-.25, .1, .45, .85, 1.3, 1.8, 2.4, 3.1, 3.9][e < 0 ? 8 - j : j], H = (.28 + .75 * (fbm(s * .05 + e * 5, 2, 3) * .5 + .5)) * ss(640, 330, s) - .22 * ss(300, 620, s) - 1.1 * ss(200, 460, s) * ss(.1, -.12, fbm(s * .021 + e * 4, 1, 2)), f = Math.sin(Math.PI * clamp((x + .3) / 4.2, 0, 1) ** .62), u = uOf(s, e, x - .35), b = (e < 0 ? leftY : rightY)(s, Math.max(0, x - .35)), y = b - .12 + H * f * (1 + .35 * fbm(s * .6, x * 1.4 + e, 3)), g = .86 + .14 * ns(s * .35, x * .8), w = .72 * ss(1.5, -.1, x + ns(s * .7, 4) * .7) + .16 * ss(.1, .5, ns(s * .22, x * .5 + 9)); // 길 쪽은 튄 흙으로 지저분하다
    return [u, y, mix(.84, .4, w) * g, mix(.87, .36, w) * g, mix(.93, .32, w) * g]; }, { cast: 1 });
  // 나무: 고개는 눈 얹힌 전나무, 아래로 갈수록 자작나무가 섞인다
  for (let i = 0; i < 6400; i++) {
    const s = rr(10, F + 40), e = R() < .5 ? -1 : 1, d = w1(s); if (d > .5 && R() < .85) continue; if (e > 0 && oR(s) > .2) continue;
    const a = far(s, e, R() < .25 ? rr(3.5, 16) : rr(12, 170)), y = gy(s, e, a); if (R() > ss(-.14, .1, fbm(s * .011 + 3, e * a * .016, 3)) * .96 + .04) continue; // 숲은 무리 지어 난다
    if (y < SEA + 2) continue; if (s > P2 && a < 18) continue;
    const sq = snowQ(s, a, y), h = (3.4 + 9.5 * Math.pow(R(), 1.5)) * (1 + a / 400) * mix(.7, 1, ss(200, 900, s)), t = { s, low: R() < .86 ? 1 : 0, p: pos(s, uOf(s, e, a)).setY(y - .15), h, c: k.shade([mix(1.4, 2.3, sq), mix(1.55, 2.5, sq), mix(1.15, 3.1, sq)], rr(.75, 1.15)) };
    if (sq < .3 && R() < .3) birch[grp(s)].push({ ...t, h: h * .62, row: 1, c: k.shade([1.05, 1.1, .8], rr(.75, 1.1)) }); else pines[grp(s)].push(t);
  }
  for (const i of [0, 1, 2]) { await trees(G[i], 'fir', pines[i]); await trees(G[i], 'leaf', birch[i]); } tick();
  // 풀 무더기: 고개 아래쪽, 능선 둘레, 마을 둑
  const grass = [[], [], []]; for (let i = 0; i < 3300; i++) { const s = rr(380, F + 40), e = R() < .5 ? -1 : 1, d = w1(s), a = rr(.25, d > .5 ? 8 : 12) * rr(.35, 1); if (e > 0 && oR(s) > .2 && a > 1.2) continue; if (R() > ns(s * .11 + e * 7, a * .4) * .5 + .75) continue; const y = gy(s, e, a); if (snowQ(s, a, y) > .35) continue; const q = R(); grass[grp(s)].push({ s, p: pos(s, uOf(s, e, a)).setY(y - .03), ry: rr(0, 6), k: q < .82 ? rr(.35, .85) : rr(.5, 1.1), q: q < .82 ? 3 : q < .9 ? 6 : q < .96 ? 5 : 1, c: k.shade(q < .82 && R() < .22 ? [1.2, 1.12, .85] : [.95, 1.08, .8], rr(.75, 1.15)) }); }
  grass.forEach((l, i) => l.length && bushes(G[i], l));
  // 길가: 부서진 아스팔트 조각, 자갈, 풀
  const stM = tri({ c: T.rock_c, n: T.rock_n, k: .4, bump: 1.2, hue: .6 }), gc = [.98, 1.1, .8];
  verge(G[0], 30, 420, { mat: stM, c: [.62, .62, .6], n: 2.4, kx: .16, g: 0, w: .4, L: s => left(s) - .5, R: s => right(s) + .5 });
  verge(G[0], 420, P1 + 20, { mat: stM, c: [.6, .6, .57], n: 4, kx: .26, g: 1.4, k: .42, q: [3, 3, 1], gc, w: .6, L: s => left(s) - .45, R: s => right(s) + .45, skip: (s, e) => snowQ(s, .5, ground(s, e < 0 ? left(s) : right(s))) > .3 && ns(s, 5) > -.4 });
  verge(G[1], P1 + 20, P2 - 10, { mat: stM, c: [.6, .58, .52], q: [3, 3, 3, 6], k: .45, gc, w: .6, L: s => left(s) - .4, R: s => er(s) - .1, '-1': { n: 5, kx: .22, g: 2 }, 1: { n: 3.4, kx: .24, g: 1.2, cut: 1 }, skip: s => K.rampAt(s, 0) > .05 });
  verge(G[2], P2 - 10, L - 4, { mat: stM, c: [.42, .43, .42], n: 3, kx: .2, g: 2, q: [3, 3, 5, 6], k: .45, gc, w: .5, L: s => left(s) - .45, R: s => right(s) + .45 });

  // ── 마을: 가로 나무판 집, 흰 창틀, 풀 덮인 지붕, 돌담, 가로등 ──
  const wallM = tri({ c: T.plank_c, n: T.plank_n, k: .62, bump: .9, hue: .35, rough: .82, mono: [1, 1, 1, .85] }), trimM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, envMapIntensity: .7 });
  const roofM = [flat({ c: T.turf_c, n: T.turf_n, rep: new THREE.Vector2(1 / 3.2, 1 / 3.2), bump: 1.3 }), flat({ c: T.slate_c, n: T.slate_n, rep: new THREE.Vector2(1 / 2.3, 1 / 2.3), bump: 1.2, rough: .75 })], stoneM = tri({ c: T.wall_c, n: T.wall_n, k: .42, bump: 1.4, hue: .4 }), dryM = tri({ c: T.keep_c, n: T.keep_n, k: .5, bump: 1.6, hue: .6, cap: [.075, .09, .035, .86] });
  const ch = {}, at = s => ch[s / 220 | 0] ||= { wall: new Pile(), trim: new Pile(), sod: new Pile(), slate: new Pile(), stone: new Pile(), glass: new Pile() };
  // 칠: 팔루 빨강, 타르 먹인 검정, 바랜 흰색, 황토
  const TONE = [[1.7, .27, .17], [1.7, .27, .17], [1.35, .22, .15], [.2, .19, .18], [.2, .19, .18], [2.75, 2.65, 2.4], [2.1, 1.2, .34]], WT = [.6, .59, .55], DR = [[.6, .59, .55], [.05, .1, .13], [.09, .15, .1], [.3, .16, .06]];
  const lamps = [], glow = [], tuft = [];
  // 창: 흰 문얼굴 안에 유리
  const win = (c, Fr, x, y, w, h) => { const P = Fr.P, x0 = x - w / 2, x1 = x + w / 2; c.glass.quad(P(x0, y, .035), P(x1, y, .035), P(x1, y + h, .035), P(x0, y + h, .035), R() < .25 ? [1.9, 1.45, .95] : [1, 1, 1], pane.uv(R() * 4 | 0)); for (const [a, b, d, e, z] of [[x0 - .1, x0, y - .02, y + h + .02, .055], [x1, x1 + .1, y - .02, y + h + .02, .055], [x0 - .15, x1 + .15, y + h, y + h + .13, .075], [x0 - .15, x1 + .15, y - .11, y, .1]]) c.trim.box(Fr, a, b, d, e, -.05, z, WT); };
  function house(s, side, a) {
    const u = uOf(s, side, a), y = (side < 0 ? leftY : rightY)(s, a) - base(s), Fr = frameAt(s, u, y, side), P = Fr.P, c = at(s), W = rr(6, 9.5), w2 = W / 2, D = rr(6, 8), fl = R() < .42 ? 2 : 1, H = fl * 2.7 + .6, tone = k.shade(TONE[R() * TONE.length | 0], rr(.82, 1.12));
    c.wall.box(Fr, -w2, w2, .3, H, -D, 0, tone); c.stone.box(Fr, -w2 - .08, w2 + .08, -5, .42, -D - .08, .08, [.72, .72, .72]);
    for (const x of [-w2, w2]) for (const z of [0, -D]) c.trim.box(Fr, x - .075, x + .075, .42, H, z - .075, z + .075, WT);
    c.trim.box(Fr, -w2 - .03, w2 + .03, .42, .58, -D - .03, .03, WT);
    const nb = Math.max(2, Math.round(W / 2.3)), door = R() * nb | 0;
    for (let b = 0; b < nb; b++) { const x = -w2 + (b + .5) * W / nb; for (let f = 0; f < fl; f++) { if (!f && b === door) { c.trim.box(Fr, x - .46, x + .46, .42, 2.45, -.08, .03, DR[R() * DR.length | 0]); for (const [q0, q1, r0, r1] of [[-.58, -.46, .42, 2.55], [.46, .58, .42, 2.55], [-.66, .66, 2.45, 2.6]]) c.trim.box(Fr, x + q0, x + q1, r0, r1, -.05, .07, WT); c.stone.box(Fr, x - .75, x + .75, -1.5, .4, 0, .95, [.6, .6, .6]); c.stone.box(Fr, x - .95, x + .95, -1.5, .2, 0, 1.3, [.6, .6, .6]); continue; } win(c, Fr, x, 1.15 + f * 2.7, .82, 1.15); if (R() < .3) glow.push([P(x, 1.7 + f * 2.7, .3), .7, .28]); } }
    // 옆벽(박공) 창: 달려오며 가장 먼저 보이는 면
    const rh = D / 2 * rr(.62, .86), top = H + rh, o = .42;
    for (const e of [-1, 1]) { const Q = { P: (x, h, z) => P(e * (w2 + z), h, -D / 2 - e * x) }; for (let f = 0; f < fl; f++) for (const x of D > 7 ? [-D / 4, D / 4] : [0]) if (R() < .85) win(c, Q, x, 1.15 + f * 2.7, .82, 1.15); win(c, Q, 0, H + .15, .6, .75); }
    const yE = H - o * rh / (D / 2) + .2, sod = R() < .55, rf = sod ? c.sod : c.slate, col = k.shade(sod ? [1.05, 1.25, 1] : [.6, .6, .62], rr(.8, 1.15));
    rf.slab(P(-w2 - o, yE, o), P(w2 + o, yE, o), P(w2 + o, top + .2, -D / 2), P(-w2 - o, top + .2, -D / 2), .2, col, WT, c.trim); rf.slab(P(w2 + o, yE, -D - o), P(-w2 - o, yE, -D - o), P(-w2 - o, top + .2, -D / 2), P(w2 + o, top + .2, -D / 2), .2, col, WT, c.trim);
    for (const x of [-w2, w2]) { const p0 = P(x, H, 0), p1 = P(x, H, -D), t = P(x, top, -D / 2); x < 0 ? c.wall.quad(p1, p0, t, t, tone) : c.wall.quad(p0, p1, t, t, tone); }
    if (sod && a < 16) for (let i = 0; i < 9; i++) { const t = i < 4 ? 0 : R(); tuft.push({ s, p: P(rr(-w2, w2), mix(top, yE, t) + .16, mix(-D / 2, o, t)), ry: rr(0, 6), k: rr(.28, .5), q: R() < .85 ? 3 : 6, c: k.shade([1.05, 1.1, .75], rr(.75, 1.1)) }); } // 지붕에 자란 풀
    if (R() < .7) { const x = rr(-w2 + 1, w2 - 1.5); c.stone.box(Fr, x, x + .62, H + rh * .4, top + 1, -D * .55, -D * .55 + .62, [.62, .6, .6]); c.trim.box(Fr, x - .06, x + .68, top + 1, top + 1.1, -D * .55 - .06, -D * .55 + .68, [.12, .12, .12]); }
    return W;
  }
  for (const side of [-1, 1]) for (let s = P2 + 50 + (side > 0 ? 9 : 0); s < F - 40;) { const a = side < 0 ? rr(2.5, 9) : rr(3, 11); if (R() < .82) { const W = house(s, side, a); if (R() < .6) house(s + rr(-4, 4), side, a + rr(14, 26)); s += W + rr(5, 16); } else s += rr(8, 16); }
  for (let s = P2 + 80; s < F - 40; s += rr(20, 42)) { const n = rr(8, 20), a = s, b = s + n; ribbon(G[2], dryM, a, b, .45, 7, (q, j) => { const e = ss(a - .1, a + .7, q) * ss(b + .1, b - .7, q), h = (.62 + ns(q * 1.9, 3) * .07 + fbm(q * .3, 5, 2) * .12) * e, X = [[0, -.5], [.05, h * .5], [.1 + ns(q * 2.2, 8) * .04, h - .05], [.2, h], [.44, h + .02], [.56, h - .06 + ns(q * 2.7, 1) * .03], [.64, -.5]][j]; const u = left(q) - 1.62 + X[0]; return [u, ground(q, u) + X[1], .62, .63, .62]; }, { cast: 1 }); s = b; } // 왼쪽 길가 돌담
  for (let s = P2 + 60; s < F + 20; s += 34) { const Fr = frameAt(s, right(s) + 1.1, ground(s, right(s) + 1.1) - base(s), 1), c = at(s), D2 = [.09, .1, .1]; c.trim.tube(Fr.P(0, -.3, 0), Fr.P(0, 1.1, 0), .085, .075, D2, 8); c.trim.tube(Fr.P(0, 1.1, 0), Fr.P(0, 5, 0), .05, .04, D2, 7); c.trim.tube(Fr.P(0, 5, 0), Fr.P(0, 5.35, .35), .032, .03, D2, 6); c.trim.tube(Fr.P(0, 5.35, .35), Fr.P(0, 5.38, 1.1), .03, .028, D2, 6); c.trim.tube(Fr.P(0, 5.36, 1.1), Fr.P(0, 5.12, 1.1), .06, .2, D2, 9); glow.push([Fr.P(0, 4.85, 1.15), 1.6, .8]); }
  for (const q in ch) { const g = q * 220 < P2 + 40 ? G[1] : G[2]; for (const [n, m] of [['wall', wallM], ['trim', trimM], ['sod', roofM[0]], ['slate', roofM[1]], ['stone', stoneM], ['glass', pane.m]]) if (ch[q][n].p.length) add(g, ch[q][n].geo(), m, { cast: n !== 'stone' && n !== 'glass' ? 1 : 0 }); }
  bill(G[2], glow, 1, [1, .72, .38]); bushes(G[2], tuft); tick();

  // ── 문과 관중 ──
  const sign = { txt: 'NAERIMAK 피오르 고개', bg: '#173f4d' }; if (!def.cont) k.gate(G[0], 16, 9.1, 9.1, sign); if (!def.mid) k.gate(G[2], F, 6, 6, { ...sign, txt: '결승' }); // 이어 붙인 맵: 앞 맵은 결승 문, 뒤 맵은 출발 문을 뺀다
  const crowd = [], fan = (s0, s1, n) => { for (let i = 0; i < n; i++) { const s = rr(s0, s1), e = R() < .5 ? -1 : 1, A = rr(1.2, 6), u = e < 0 ? left(s) - .7 - A : right(s) + .7 + A, y = e < 0 ? leftY(s, A) : rightY(s, A); crowd.push({ s, p: pos(s, u).setY(y + 1.2), ry: -K.head(s) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); } };
  if (!def.cont) fan(4, 40, 46); const c0 = crowd.splice(0); fan(F - 60, F + 30, 80); people(G[0], c0, card(T.crowd)); people(G[2], crowd, card(T.crowd));
  // 출발: 초록 세로 깃발(START), 길 위로 건 삼각 깃발 줄, 천막
  { const tx = cv(128, 512, (x, w, h) => { x.fillStyle = '#1c4f3b'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) x.fillRect(j * 64, h - 64 - i * 8, 64, 8); x.save(); x.translate(w / 2, h * .42); x.rotate(Math.PI / 2); x.font = 'bold 86px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('START', 0, 0); x.restore(); });
    const fm = new THREE.MeshStandardMaterial({ map: tx, roughness: .7, side: THREE.DoubleSide }), p = new Pile(), pp = new Pile(), D2 = [.15, .15, .16];
    for (const [s, sd] of [[26, 1], [30, -1]]) { const u = sd > 0 ? right(s) + .9 : left(s) - .9, Fr = frameAt(s, u, ground(s, u) - base(s), 1); p.tube(Fr.P(0, 0, 0), Fr.P(0, 6.2, 0), .07, .06, D2, 6); const q = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 5), fm); q.position.copy(Fr.P(-.7, 3.5, 0)); q.lookAt(pos(s - 20, u).setY(q.position.y)); q.updateMatrix(); q.matrixAutoUpdate = false; q.castShadow = true; G[0].add(q); }
    const CL = [[.42, .05, .04], [.56, .38, .07], [.05, .17, .36], [.06, .24, .13], [.62, .61, .57]];
    for (const s of [34, 46]) { const a = pos(s, left(s) - 1.2), b = pos(s, right(s) + 1.2), ya = ground(s, left(s)) + 5.4, yb = ground(s, right(s)) + 5.4, n = 26; for (const [u, sd] of [[left(s) - 1.2, -1], [right(s) + 1.2, 1]]) { const Fr = frameAt(s, u, ground(s, u) - base(s), 1); p.tube(Fr.P(0, 0, 0), Fr.P(0, 5.6, 0), .06, .05, D2, 6); }
      for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + .7) / n, sag = t => -Math.sin(t * Math.PI) * .9, P0 = a.clone().lerp(b, t0).setY(mix(ya, yb, t0) + sag(t0)), P1 = a.clone().lerp(b, t1).setY(mix(ya, yb, t1) + sag(t1)), m = P0.clone().lerp(P1, .5).setY((P0.y + P1.y) / 2 - .55); pp.quad(P0, P1, m, m, CL[i % 5]); } }
    for (const [x0, x1] of [[-1.6, 1.6]]) { const s = 12, u = left(s) - 4.5, Fr = frameAt(s, u, ground(s, u) - base(s), -1), TN = [.05, .16, .11]; for (const [x, z] of [[x0, -1.6], [x1, -1.6], [x0, 1.6], [x1, 1.6]]) p.tube(Fr.P(x, 0, z), Fr.P(x, 2.3, z), .04, .04, D2, 5); pp.quad(Fr.P(x0 - .2, 2.3, 1.8), Fr.P(x1 + .2, 2.3, 1.8), Fr.P(x1 + .2, 3.2, 0), Fr.P(x0 - .2, 3.2, 0), TN); pp.quad(Fr.P(x1 + .2, 2.3, -1.8), Fr.P(x0 - .2, 2.3, -1.8), Fr.P(x0 - .2, 3.2, 0), Fr.P(x1 + .2, 3.2, 0), TN); pp.quad(Fr.P(x0 - .2, 2.3, 1.8), Fr.P(x1 + .2, 2.3, 1.8), Fr.P(x1 + .2, 2, 1.8), Fr.P(x0 - .2, 2, 1.8), [.6, .59, .55]); }
    add(G[0], p.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .3 }), { cast: 1 }); add(G[0], pp.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), { cast: 1 }); }
  // 능선: 왼쪽 비탈에 붙어 자란 덤불나무, 오른쪽 끝에 삐죽 솟은 바위 판
  { const tr = [], bs = [], rk = [], rkM = tri({ c: T.rock_c, n: T.rock_n, k: .3, bump: 1.4, hue: .6, cap: [.09, .1, .04, .8] }), ramp = s => K.RAMPS.some(r => s > r.s - r.len - 6 && s < r.s + 10);
    for (let i = 0; i < 520; i++) { const s = rr(P1 + 50, P2 - 30), a = rr(.8, 26) * rr(.3, 1), y = on(s, -1, a), e = { s, p: pos(s, left(s) - .7 - a).setY(y - .1), ry: rr(0, 6) }; if (R() < .26 && a > 2.5) tr.push({ ...e, h: rr(2.6, 5.4), row: 1, c: k.shade([1, 1.05, .8], rr(.7, 1.1)) }); else bs.push({ ...e, k: rr(.6, 1.5), q: [0, 1, 2, 3, 5][R() * 5 | 0], c: k.shade([1, 1.05, .82], rr(.7, 1.1)) }); }
    for (let s = P1 + 70; s < P2 - 40; s += rr(8, 22)) { if (ramp(s)) continue; const q = rr(.25, .8), u = er(s) - rr(-.1, .35); rk.push({ s, p: pos(s, u).setY(ground(s, right(s)) - q * .3), k: q, sy: q * rr(.6, 1.1), c: k.shade([.62, .62, .58], rr(.8, 1.1)) }); }
    for (let i = 0; i < 70; i++) { const s = rr(P1 + 30, P2 - 20), a = rr(2, 40), q = Math.pow(R(), 3) * 1.6 + .3; rk.push({ s, p: pos(s, left(s) - .7 - a).setY(on(s, -1, a) + q * .1), k: q, sy: q * rr(.5, .8), c: k.shade([.62, .62, .58], rr(.8, 1.1)) }); }
    bushes(G[1], bs); await trees(G[1], 'leaf', tr); boulders(G[1], rk, rkM); }
  // 고개와 마을 둘레의 바위
  { const l = [[], []]; for (let i = 0; i < 150; i++) { const s = rr(20, F), e = R() < .5 ? -1 : 1, z = s < P1 ? 0 : 1; if (w1(s) > .1) continue; const a = far(s, e, z ? rr(12, 80) : rr(2.5, 70)), q = Math.pow(R(), 3) * 2.6 + .35; l[z].push({ s, p: pos(s, uOf(s, e, a)).setY(on(s, e, a) + q * .08), k: q, sy: q * rr(.5, .85), c: k.shade([.62, .62, .6], rr(.8, 1.1)) }); } boulders(G[0], l[0], tri({ c: T.rock_c, n: T.rock_n, k: .3, bump: 1.4, hue: .6, cap: [.84, .87, .93, .6] })); boulders(G[2], l[1], stM); }
  // 고갯길 눈 깃대: 눈이 쌓여도 길 끝이 보이게 세운 가는 장대
  { const p = new Pile(); for (let s = 70; s < P1 - 20; s += 26) for (const e of [-1, 1]) { const u = uOf(s, e, .35), y = ground(s, u), a = pos(s, u).setY(y - .3), b = pos(s + .03, u + e * .05).setY(y + 2.1), c = a.clone().lerp(b, .8); p.tube(a, c, .02, .017, [.3, .22, .13], 5); p.tube(c, b, .018, .016, [.5, .1, .03], 5); } add(G[0], p.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), { cast: 1 }); }
  // 능선 낭떠러지 쪽 말뚝
  const stakes = []; for (let s = 945; s < 1460; s += 8) stakes.push({ s, p: pos(s, right(s) + .6).setY(ground(s, right(s) + .6) + .4), rz: rr(-.08, .08), k: 1, c: k.shade([.2, .15, .1], .8 + (s * 7 % 5) * .08) });
  k.inst(G[1], new THREE.CylinderGeometry(.026, .034, 1.1, 7), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), stakes.length, (d, i) => { const e = stakes[i]; d.position.copy(e.p); d.rotation.set(0, 0, e.rz); d.scale.setScalar(1); return e.c; }, { cast: 1 });
  tick();

  // ── 바다·피오르와 먼 산 ──
  const M = pos(1400, 0); await farLand(k, G[3], SEA, M); tick();
  k.sea(G[3], { x: M.x, z: M.z, y: SEA, size: 15000, deep: [.008, .026, .03], tq: [.02, .07, .07], amp: .8 });
  const mist = []; for (let i = 0; i < 34; i++) { const s = rr(P1 - 200, L), sd = R() < .6 ? 1 : -1, p = pos(s, sd * rr(120, 900)); mist.push([p.setY(base(s) + rr(-60, 160)), rr(90, 220), .2]); } bill(G[3], mist, 0, [.82, .85, .88]);
  // ── 비: 눈 둘레 상자 안에서 떨어지는 가는 줄. 마을에서만 ──
  { const N = 2600, g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv); const o = new Float32Array(N * 3); for (let i = 0; i < o.length; i++) o[i] = R(); g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 3)); g.instanceCount = N;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time },
      vertexShader: 'attribute vec3 o;uniform float t;varying float a;varying vec2 q;void main(){vec3 B=vec3(36.,22.,36.),c=cameraPosition,p=o*B;p.y-=t*15.+o.x*7.;p.x+=t*1.5;vec3 w=c+mod(p-c,B)-B*.5;vec3 r=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]));w+=r*position.x*.03+vec3(.08,1.,0.)*position.y*.75;float d=distance(w,c);a=smoothstep(.6,2.5,d)*(1.-smoothstep(9.,18.,d));q=uv;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: 'varying float a;varying vec2 q;void main(){gl_FragColor=vec4(.82,.86,.92,a*.38*(1.-abs(q.x*2.-1.))*smoothstep(0.,.3,q.y));}' }));
    m.frustumCulled = false; m.renderOrder = 9; G[4].add(m); }
  return { vis: [[G[0], -1e9, P1 + 60], [G[1], P1 - 220, P2 + 120], [G[2], P2 - 320, 1e9], [G[3], -1e9, 1e9], [G[4], P2 - 20, 1e9]] };
}

// 멀리: 물가에서 곧장 솟는 피오르의 산. 아래는 풀, 위는 바위와 눈
async function farLand(k, g, SEA, M) {
  const pts = []; for (let s = 0; s <= K.L; s += 40) pts.push(pos(s, 0)); const near = (x, z) => { let d = 1e18; for (const p of pts) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); };
  await k.peaks(g, { at: M, ox: 800, oz: 4200, r: [60, 560, 9500], rock: [.95, 1.12, 1.8], top: [.86, .9, .97], line: [.6, .76], hi: [SEA + 700, .0003], low: { c: [.075, .092, .034], y: [SEA + 430, SEA + 760] }, amp: (x, z) => ss(500, 1500, near(x, z)),
    y: (x, z, h) => { const d = near(x, z); return SEA - 70 + (Math.pow(h, 1.35) * (1500 + 700 * fbm(x * .0004 + 3, z * .0004, 2))) * ss(520, 2300, d) * (.5 + .5 * ss(500, 1300, d)) + fbm(x * .003, z * .003, 3) * 26; } });
}
