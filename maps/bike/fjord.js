// 피오르: 눈 덮인 고개 찻길(노란 중앙선) → 바다 위 풀밭 능선 외길(오른쪽 낭떠러지) → 비 오는 피오르 마을(젖은 찻길, 빨간·검은 나무집, 풀 지붕) → 바닷가 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v } from '../../kit.js';
const { mix, ss, clamp, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const P1 = 880, P2 = 1500; // 고개 → 능선 → 마을
const OPEN = [[935, 1465]]; // 오른쪽 낭떠러지
const win = (L, s, e = 7) => { let k = 0; for (const [a, b] of L) k = Math.max(k, ss(a - e, a + e, s) * (1 - ss(b - e, b + e, s))); return k; };
const w0 = s => 1 - ss(P1 - 40, P1 + 20, s), w2 = s => ss(P2 - 30, P2 + 30, s), w1 = s => (1 - w0(s)) * (1 - w2(s)), oR = s => win(OPEN, s), oF = s => win(OPEN, s, 45);
const LOOK = o => ({ top: C(.02, .12, .42), mid: C(.15, .38, .75), hor: C(.62, .76, .92), fog: C(.62, .74, .88), fd: .00028, hs: C(.5, .65, 1), hg: C(.6, .62, .55), hi: 1.2, sun: C(1, .95, .86), si: 3.4, dir: v(.5, .6, -.4), cloud: .2, star: 0, ex: .8, env: .85, ...o });
export const def = {
  id: 'fjord', L: 2700, finish: 2580, Z: {}, rocks: false,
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
      look: LOOK({ top: C(.2, .3, .46), mid: C(.48, .58, .72), hor: C(.82, .86, .9), fog: C(.72, .78, .84), fd: .00045, hs: C(.7, .76, .88), hg: C(.4, .45, .32), hi: 1.5, sun: C(1, .97, .92), si: 1.8, dir: v(-.3, .55, -.6), cloud: .8, ex: .82, env: .8 }) },
    { dust: [.42, .44, .47], da: .14, rate: 18, bob: .8, snd: 2, amb: .3,
      look: LOOK({ top: C(.15, .18, .23), mid: C(.34, .38, .44), hor: C(.72, .68, .6), fog: C(.47, .51, .55), fd: .001, hs: C(.56, .6, .68), hg: C(.25, .28, .22), hi: 1.35, sun: C(1, .84, .6), si: 1.3, dir: v(.15, .22, -1), cloud: 1, ex: .95, env: 1 }) }],
  tunnels: [],
  dn: s => oR(s) * .7,
  warm: [20, 300, 600, 870, 950, 1200, 1480, 1550, 1900, 2300, 2560],
};

export async function build(k, scene, tick) {
  const { T, add, tri, flat, ribbon, Pile, frameAt, along, people, bushes, card, blob, bill, time, an } = k;
  const G = [0, 1, 2, 3, 4].map(() => { const g = new THREE.Group(); scene.add(g); return g; }); // 0 고개, 1 능선, 2 마을, 3 늘 보임, 4 비
  const R = K.rnd(1905), rr = (a, b) => a + (b - a) * R(), L = def.L, F = def.finish, SEA = base(F) - 2.2;
  const asph = await new THREE.TextureLoader().loadAsync('a/asphalt.webp'); asph.colorSpace = THREE.SRGBColorSpace; asph.wrapS = asph.wrapT = THREE.RepeatWrapping; asph.anisotropy = an; tick();
  const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; return t; };
  // 가로 나무판 벽: 판마다 그림자 줄과 결
  const plank = cv(256, 256, (x, w, h) => { x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { const g = x.createLinearGradient(0, y, 0, y + 32); g.addColorStop(0, '#f2f2f2'); g.addColorStop(.85, '#cfcfcf'); g.addColorStop(1, '#7a7a7a'); x.fillStyle = g; x.fillRect(0, y, w, 32); for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(90,90,90,${.05 + R() * .08})`; x.beginPath(); const yy = y + 3 + R() * 26; x.moveTo(R() * w, yy); x.lineTo(R() * w, yy + (R() - .5) * 2); x.stroke(); } } });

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
  const GRASS = [.34, .46, .2], DRY = [.5, .5, .32], ROCK = [.62, .62, .62], SNOW = [1.3, 1.32, 1.38];
  const land = (s, A, y, side) => {
    const n = fbm(s * .04, A * .04 + side, 3), sn = w0(s) * ss(.05, .25, fbm(s * .02 + 9, A * .03, 3)) + ss(SEA + 330, SEA + 420, y + n * 40), rk = w1(s) * ss(2, 8, A) * (side > 0 ? .45 : .6) + ss(.3, .7, fbm(s * .01 + 3, A * .01 + side, 3)) * .5 * ss(30, 120, A);
    let c = GRASS.map((x, i) => mix(x, DRY[i], ss(-.1, .4, n) * .5) * (.85 + n * .3)); c = c.map((x, i) => mix(x, ROCK[i] * (.9 + n * .2), clamp(rk, 0, 1))); c = c.map((x, i) => mix(x, SNOW[i], clamp(sn, 0, 1))); if (y < SEA + 1.5) c = c.map(x => x * .7); return c;
  };
  const sideM = tri({ c: T.rock_c, n: T.rock_n, k: .07, bump: 1.3, hue: .7 });
  const NL = 16, NM = 9, NR = 20;
  const sideL = (s, j) => { const t = (NL - 1 - j) / (NL - 1), A = far(s, -1, .8 + 330 * t * t + ss(.85, 1, t) * 350), y = mix(leftY(s, A), SEA - 6, ss(.85, 1, t)); return [left(s) - .7 - A, y, ...land(s, A, y, -1)]; };
  const sideR = (s, j) => {
    const t = j / (NR - 1), o = mix(oR(s), oF(s), ss(.02, .35, t)), r = right(s), g0 = ground(s, r + .7), Dc = Math.max(30, g0 - SEA);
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
  big(G[3], sideM, 0, L, 1.5, NL + 1, (s, j) => j < NL ? sideL(s, j) : [left(s) - .7, ground(s, left(s) - .7), ...land(s, 0, ground(s, left(s) - .7), -1)]);
  big(G[3], sideM, 0, L, 2, NR, sideR); tick();
  // 찻길(고개·마을): 아스팔트, 마을은 젖어 번들거린다. 능선은 흙 외길
  const dryRd = flat({ c: asph, n: T.sand_n, rep: new THREE.Vector2(1 / 3.2, 1 / 3.2), bump: .45, rough: .78 }), wetRd = flat({ c: asph, n: T.sand_n, rep: new THREE.Vector2(1 / 3.2, 1 / 3.2), bump: .35, rough: .5, wet: 1, env: 1.25 });
  const dirtM = flat({ c: T.sand_c, n: T.sand_n, rep: new THREE.Vector2(1 / 2.6, 1 / 2.6), bump: 1.3, rough: .95 });
  const road = (s, j) => { const q = j / (NM - 1), u = mix(left(s) - .7, right(s) + .7, q), m = Math.abs(q - .5) * 2, n = fbm(s * .05, u * .3, 2) * .06, sh = m > .86 ? .85 : 1; return [u, ground(s, u) - (m > .95 ? .06 : 0), ...[.5, .5, .52].map(x => (x + n) * sh)]; };
  const trail = (s, j) => { const q = j / (NM - 1), u = mix(left(s) - .7, right(s) + .7, q), m = Math.abs(q - .5) * 2, g = ss(.55, .95, m); return [u, ground(s, u) - (m > .95 ? .05 : 0), ...[0, 1, 2].map(i => mix([.62, .46, .32][i], GRASS[i] * 1.2, g))]; };
  ribbon(G[3], dryRd, 0, P1 + 30, 1.5, NM, road); ribbon(G[3], dirtM, P1 + 30, P2 - 10, 1.5, NM, trail); ribbon(G[3], wetRd, P2 - 10, L, 1.5, NM, road); tick();
  // 차선: 고개는 노란 두 줄, 마을은 흰 점선. 양 가장자리는 흰 줄
  const lineM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const stripe = (p, s0, s1, uf, w, col, dash = 0, gap = 0) => { for (let s = s0; s < s1; s += dash ? dash + gap : 1.5) { const e = Math.min(s1, s + (dash || 1.5)); const a = uf(s), b = uf(e), q = (ss_, u) => pos(ss_, u).setY(ground(ss_, u) + .018); p.quad(q(s, a - w), q(s, a + w), q(e, b + w), q(e, b - w), col); } };
  const YL = [1.15, .8, .12], WH = [1.05, 1.05, 1.05];
  { const p = new Pile(); for (const o of [-.13, .13]) stripe(p, 24, P1 - 8, () => o, .055, YL); for (const sd of [-1, 1]) stripe(p, 24, P1 - 8, s => sd < 0 ? left(s) + .3 : right(s) - .3, .07, WH); add(G[0], p.geo(), lineM, { rec: 1 }); }
  { const p = new Pile(); stripe(p, P2 + 30, F + 40, () => 0, .07, WH, 3, 6); for (const sd of [-1, 1]) stripe(p, P2 + 30, F + 40, s => sd < 0 ? left(s) + .3 : right(s) - .3, .07, WH); add(G[2], p.geo(), lineM, { rec: 1 }); }
  tick();
  // 점프대: 고개와 마을은 나무판, 능선은 흙 둔덕
  for (const r of K.RAMPS) {
    const wood = r.s < P1 || r.s > P2, m = 10, base0 = wood ? [.62, .44, .28] : [.6, .44, .3];
    ribbon(r.s < P1 ? G[0] : r.s < P2 ? G[1] : G[2], wood ? sideM : dirtM, r.s - r.len, r.s, 1, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, lip = s > r.s - 1.3; return [u * .998, ground(s, u * .996) + .03, ...(lip ? [1, .82, .2] : base0)]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(r.s < P1 ? G[0] : r.s < P2 ? G[1] : G[2], dirtM, r.s - r.len, r.s, 1, 5, (s, j) => { const t = K.rampAt(s, r.u); return [r.u + sd * (r.w + (4 - j) / 4 * .5), ground(s, r.u + r.w * sd * 1.3) - .3 + (t + .3) * j / 4, ...base0.map(x => x * .8), j * 1.4 * t / 5, s]; }, { cast: 1, flip: sd > 0 });
  }
  tick();

  // ── 고개: 길가 눈 무더기, 전나무, 안내 기둥 ──
  const piles = [], pines = [[], [], []], grp = s => s < P1 + 40 ? 0 : s < P2 + 20 ? 1 : 2;
  for (let i = 0; i < 160; i++) { const s = rr(30, P1 - 10), e = R() < .5 ? -1 : 1, a = rr(.4, 3), u = e < 0 ? left(s) - .7 - a : right(s) + .7 + a, y = e < 0 ? leftY(s, a) : rightY(s, a), q = rr(.6, 1.8); piles.push({ s, p: pos(s, u).setY(y - q * .2), ry: rr(0, 6), k: q, sy: q * rr(.3, .5), c: [1.25, 1.27, 1.32] }); }
  const snowM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, color: '#fff' }); along(G[0], blob(3, .3, 7), snowM, piles, { rec: 1 });
  for (let i = 0; i < 2400; i++) {
    const s = rr(10, F + 40), e = R() < .5 ? -1 : 1, d = w1(s); if (d > .5 && R() < .85) continue; if (e > 0 && oR(s) > .2) continue;
    const a = R() < .4 ? rr(3, 14) : rr(14, 160), u = e < 0 ? left(s) - .7 - far(s, -1, a) : right(s) + .7 + far(s, 1, a), y = e < 0 ? leftY(s, far(s, -1, a)) : rightY(s, far(s, 1, a)); if (y < SEA + 2) continue;
    if (s > P2 && a < 16) continue; const q = rr(5, 13) * (1 + a / 300), sn = w0(s) * .4;
    pines[grp(s)].push({ s, p: pos(s, u).setY(y + q * .45), ry: rr(0, 6), k: q, q: R() < .65 ? 0 : 2, c: [.42, .5, .4].map(x => mix(x * rr(.75, 1.1), 1.1, sn * R())) });
  }
  const bushM = card(T.bush); pines.forEach((l, i) => l.length && bushes(G[i], l, bushM)); tick();
  // 풀 무더기: 능선 둘레와 마을 둑
  const grass = [[], [], []]; for (let i = 0; i < 2600; i++) { const s = rr(P1 - 40, F + 40), e = R() < .5 ? -1 : 1, a = rr(.3, w1(s) > .5 ? 7 : 4); if (e > 0 && oR(s) > .2 && a > 1.6) continue; const u = e < 0 ? left(s) - .7 - a : right(s) + .7 + a, y = e < 0 ? leftY(s, a) : rightY(s, a), q = rr(.5, 1.2); grass[grp(s)].push({ s, p: pos(s, u).setY(y + q * .35), ry: rr(0, 6), k: q, q: 3, c: [.62, .7, .38].map(x => x * rr(.8, 1.15)) }); }
  grass.forEach((l, i) => l.length && bushes(G[i], l, bushM));

  // ── 마을: 가로 나무판 집, 흰 창틀, 풀 덮인 지붕, 돌담, 가로등 ──
  const wallM = tri({ c: plank, n: T.stucco_n, k: .38, ky: .36, bump: .3, hue: .1, rough: .8 }), sodM = tri({ c: T.jungle_c, n: T.jungle_n, k: .35, bump: 1, hue: .5, rough: .95 }), trimM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 });
  const stoneM = tri({ c: T.rock_c, n: T.rock_n, k: .5, bump: 1.4, hue: .4 });
  const ch = {}, at = s => ch[s / 220 | 0] ||= { wall: new Pile(), trim: new Pile(), roof: new Pile(), stone: new Pile() };
  const TONE = [[.56, .07, .05], [.56, .07, .05], [.5, .09, .06], [.07, .07, .08], [.07, .07, .08], [.9, .88, .84], [.74, .52, .18]], DK = [.03, .035, .04], WT = [.95, .95, .93], SOD = [.5, .62, .32];
  const lamps = [], glow = [], fq = (p, Fr, x0, x1, y0, y1, z, col) => p.quad(Fr.P(x0, y0, z), Fr.P(x1, y0, z), Fr.P(x1, y1, z), Fr.P(x0, y1, z), col);
  function house(s, side, a) {
    const A = side < 0 ? a : a, u = side < 0 ? left(s) - .7 - A : right(s) + .7 + A, y = (side < 0 ? leftY : rightY)(s, A) - base(s), Fr = frameAt(s, u, y, side), c = at(s), W = rr(6, 9.5), w2 = W / 2, D = rr(6, 8), fl = R() < .4 ? 2 : 1, H = fl * 2.8 + .5, tone = TONE[R() * TONE.length | 0].map(x => x * rr(.92, 1.06));
    c.wall.box(Fr, -w2, w2, -5, H, -D, 0, tone); c.stone.box(Fr, -w2 - .05, w2 + .05, -5, .35, -D - .05, .05, [.5, .5, .5]);
    for (const x of [-w2, w2]) c.trim.box(Fr, x - .1, x + .1, .35, H, -.1, .06, WT);
    const nb = Math.max(2, Math.round(W / 2.2)), door = R() * nb | 0;
    for (let b = 0; b < nb; b++) { const x = -w2 + (b + .5) * W / nb; for (let f = 0; f < fl; f++) { if (!f && b === door) { c.trim.box(Fr, x - .5, x + .5, .35, 2.4, -.08, .05, R() < .5 ? WT : [.12, .18, .26]); continue; } const wy = .95 + f * 2.8; c.trim.box(Fr, x - .5, x + .5, wy - .08, wy + 1.28, -.04, .06, WT); fq(c.trim, Fr, x - .38, x + .38, wy + .04, wy + 1.16, .07, R() < .25 ? [1.6, 1.1, .5] : DK); if (R() < .3) glow.push([Fr.P(x, wy + .6, .3), .8, .35]); } }
    const rh = rr(1.6, 2.4), o = .45, Pp = Fr.P, top = H + rh, rl = Pp(-w2 - o, top, -D / 2), rq = Pp(w2 + o, top, -D / 2), sod = SOD.map(x => x * rr(.85, 1.1));
    c.roof.quad(Pp(-w2 - o, H - .1, o), Pp(w2 + o, H - .1, o), rq, rl, sod); c.roof.quad(Pp(w2 + o, H - .1, -D - o), Pp(-w2 - o, H - .1, -D - o), rl, rq, sod);
    for (const x of [-w2, w2]) { const p0 = Pp(x, H, 0), p1 = Pp(x, H, -D), t = Pp(x, top - .05, -D / 2); x < 0 ? c.wall.quad(p1, p0, t, t, tone) : c.wall.quad(p0, p1, t, t, tone); }
    c.trim.box(Fr, -w2 - o, w2 + o, H - .18, H - .02, -.02 + o, .1 + o, WT);
    if (R() < .45) { const x = rr(-w2 + 1, w2 - 1.5); c.wall.box(Fr, x, x + .6, H + rh * .4, top + .9, -D * .55, -D * .55 + .6, [.4, .4, .42]); }
    return W;
  }
  for (const side of [-1, 1]) for (let s = P2 + 50 + (side > 0 ? 9 : 0); s < F - 40;) { const a = side < 0 ? rr(2.5, 9) : rr(3, 11); if (R() < .82) { const W = house(s, side, a); if (R() < .6) house(s + rr(-4, 4), side, a + rr(14, 26)); s += W + rr(5, 16); } else s += rr(8, 16); }
  for (let s = P2 + 80; s < F - 40; s += rr(18, 40)) { const n = rr(6, 16), c = at(s); for (let q = 0; q < n; q += 1.2) { const ss_ = s + q, Fr = frameAt(ss_, left(ss_) - .95, ground(ss_, left(ss_) - .95) - base(ss_), -1), hh = rr(.55, .85), g0 = rr(.42, .62); c.stone.box(Fr, -.62, .62, -.6, hh, -.5, .1, [g0, g0, g0 * 1.04]); } s += n; } // 왼쪽 길가 돌담
  for (let s = P2 + 60; s < F + 20; s += 34) { const Fr = frameAt(s, right(s) + 1.1, ground(s, right(s) + 1.1) - base(s), 1), c = at(s), D2 = [.16, .17, .18]; c.trim.tube(Fr.P(0, -.3, 0), Fr.P(0, 5.2, 0), .07, .06, D2, 6); c.trim.tube(Fr.P(0, 5.1, 0), Fr.P(0, 5.3, 1.1), .05, .05, D2, 5); c.trim.box(Fr, -.18, .18, 4.95, 5.25, .95, 1.35, D2); glow.push([Fr.P(0, 4.85, 1.15), 1.6, .8]); }
  for (const q in ch) { const g = q * 220 < P2 + 40 ? G[1] : G[2]; for (const [n, m] of [['wall', wallM], ['trim', trimM], ['roof', sodM], ['stone', stoneM]]) if (ch[q][n].p.length) add(g, ch[q][n].geo(), m, { cast: n !== 'stone' ? 1 : 0 }); }
  bill(G[2], glow, 1, [1, .72, .38]); tick();

  // ── 문과 관중 ──
  const gate = (s, wd) => { const p = new Pile(), Fr = frameAt(s, 0, 0, 1), y = ground(s, 0) - base(s), DD = [.06, .055, .055], BAND = [.05, .2, .42]; for (const e of [-1, 1]) p.box(Fr, -.35, .35, y - 1.5, y + 4.6, e * wd - .35, e * wd + .35, DD); p.box(Fr, -.4, .4, y + 4.1, y + 5.2, -wd - .4, wd + .4, BAND); const n = Math.round(wd * 3.6); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const z = -wd + .5 + i * (2 * wd - 1) / n, c = (i + j) % 2 ? [.78, .76, .72] : [.03, .03, .03]; p.box(Fr, -.43, .43, y + 4.15 + j * .5, y + 4.65 + j * .5, z, z + (2 * wd - 1) / n, c); } return p.geo(); };
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }); if (!def.cont) add(G[0], gate(16, 8.8), gm, { cast: 1 }); if (!def.mid) add(G[2], gate(F, 5.6), gm, { cast: 1 }); // 이어 붙인 맵: 앞 맵은 결승 문, 뒤 맵은 출발 문을 뺀다
  const crowd = [], fan = (s0, s1, n) => { for (let i = 0; i < n; i++) { const s = rr(s0, s1), e = R() < .5 ? -1 : 1, A = rr(1.2, 6), u = e < 0 ? left(s) - .7 - A : right(s) + .7 + A, y = e < 0 ? leftY(s, A) : rightY(s, A); crowd.push({ s, p: pos(s, u).setY(y + 1.2), ry: -K.head(s) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); } };
  if (!def.cont) fan(4, 40, 46); const c0 = crowd.splice(0); fan(F - 60, F + 30, 80); people(G[0], c0, card(T.crowd)); people(G[2], crowd, card(T.crowd));
  // 출발: 초록 세로 깃발(START), 길 위로 건 삼각 깃발 줄, 천막
  { const tx = cv(128, 512, (x, w, h) => { x.fillStyle = '#1f7a45'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) x.fillRect(j * 64, h - 64 - i * 8, 64, 8); x.save(); x.translate(w / 2, h * .42); x.rotate(Math.PI / 2); x.font = 'bold 86px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('START', 0, 0); x.restore(); });
    const fm = new THREE.MeshStandardMaterial({ map: tx, roughness: .7, side: THREE.DoubleSide }), p = new Pile(), pp = new Pile(), D2 = [.15, .15, .16];
    for (const [s, sd] of [[26, 1], [30, -1]]) { const u = sd > 0 ? right(s) + .9 : left(s) - .9, Fr = frameAt(s, u, ground(s, u) - base(s), 1); p.tube(Fr.P(0, 0, 0), Fr.P(0, 6.2, 0), .07, .06, D2, 6); const q = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 5), fm); q.position.copy(Fr.P(-.7, 3.5, 0)); q.lookAt(pos(s - 20, u).setY(q.position.y)); q.updateMatrix(); q.matrixAutoUpdate = false; q.castShadow = true; G[0].add(q); }
    const CL = [[.9, .15, .1], [1, .78, .1], [.1, .45, .85], [.15, .6, .3], [1, 1, 1]];
    for (const s of [34, 46]) { const a = pos(s, left(s) - 1.2), b = pos(s, right(s) + 1.2), ya = ground(s, left(s)) + 5.4, yb = ground(s, right(s)) + 5.4, n = 26; for (const [u, sd] of [[left(s) - 1.2, -1], [right(s) + 1.2, 1]]) { const Fr = frameAt(s, u, ground(s, u) - base(s), 1); p.tube(Fr.P(0, 0, 0), Fr.P(0, 5.6, 0), .06, .05, D2, 6); }
      for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + .7) / n, sag = t => -Math.sin(t * Math.PI) * .9, P0 = a.clone().lerp(b, t0).setY(mix(ya, yb, t0) + sag(t0)), P1 = a.clone().lerp(b, t1).setY(mix(ya, yb, t1) + sag(t1)), m = P0.clone().lerp(P1, .5).setY((P0.y + P1.y) / 2 - .55); pp.quad(P0, P1, m, m, CL[i % 5]); } }
    for (const [x0, x1] of [[-1.6, 1.6]]) { const s = 12, u = left(s) - 4.5, Fr = frameAt(s, u, ground(s, u) - base(s), -1), TN = [.12, .45, .25]; for (const [x, z] of [[x0, -1.6], [x1, -1.6], [x0, 1.6], [x1, 1.6]]) p.tube(Fr.P(x, 0, z), Fr.P(x, 2.3, z), .04, .04, D2, 5); pp.quad(Fr.P(x0 - .2, 2.3, 1.8), Fr.P(x1 + .2, 2.3, 1.8), Fr.P(x1 + .2, 3.2, 0), Fr.P(x0 - .2, 3.2, 0), TN); pp.quad(Fr.P(x1 + .2, 2.3, -1.8), Fr.P(x0 - .2, 2.3, -1.8), Fr.P(x0 - .2, 3.2, 0), Fr.P(x1 + .2, 3.2, 0), TN); pp.quad(Fr.P(x0 - .2, 2.3, 1.8), Fr.P(x1 + .2, 2.3, 1.8), Fr.P(x1 + .2, 2, 1.8), Fr.P(x0 - .2, 2, 1.8), [.95, .95, .95]); }
    add(G[0], p.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .3 }), { cast: 1 }); add(G[0], pp.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), { cast: 1 }); }
  // 능선: 왼쪽 비탈에 붙어 자란 덤불나무, 오른쪽 끝에 삐죽 솟은 바위 판
  { const tr = [], rk = [], slab = blob(3, .45, 29), rkM = tri({ c: T.rock_c, n: T.rock_n, k: .35, bump: 1.3, hue: .5, rough: 1 }), ramp = s => K.RAMPS.some(r => s > r.s - r.len - 6 && s < r.s + 10);
    for (let i = 0; i < 520; i++) { const s = rr(P1 + 50, P2 - 30), a = rr(.4, 9), u = left(s) - .7 - a, y = leftY(s, a), q = rr(2, 5.5) * (1 + a * .05); tr.push({ s, p: pos(s, u).setY(y + q * .38), ry: rr(0, 6), k: q, q: R() < .55 ? 0 : 2, c: [.36, .5, .3].map(x => x * rr(.75, 1.15)) }); }
    for (let s = P1 + 70; s < P2 - 40; s += rr(10, 26)) { if (ramp(s)) continue; const q = rr(.5, 1.3), u = right(s) + rr(.2, .7); rk.push({ s, p: pos(s, u).setY(ground(s, right(s)) - q * .2), ry: rr(0, 6), rx: rr(-.3, .3), rz: rr(-.5, .5), k: q, sy: q * rr(.8, 1.4), c: [.72, .7, .64].map(x => x * rr(.8, 1.05)) }); }
    bushes(G[1], tr, bushM); along(G[1], slab, rkM, rk, { cast: 1, rec: 1 }); }
  // 능선 낭떠러지 쪽 말뚝
  const stakes = []; for (let s = 945; s < 1460; s += 8) stakes.push({ s, p: pos(s, right(s) + .6).setY(ground(s, right(s) + .6) + .4), rz: rr(-.08, .08), k: 1, c: (s / 8 | 0) % 3 ? [.34, .24, .16] : [.85, .2, .12] });
  k.inst(G[1], new THREE.CylinderGeometry(.045, .055, 1.1, 5), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), stakes.length, (d, i) => { const e = stakes[i]; d.position.copy(e.p); d.rotation.set(0, 0, e.rz); d.scale.setScalar(1); return e.c; }, { cast: 1 });
  tick();

  // ── 바다·피오르와 먼 산 ──
  farLand(k, G[3], SEA); tick();
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: C(.05, .14, .16), roughness: .12, metalness: .2, envMapIntensity: 1.2 })); const M = pos(1400, 0); sea.position.set(M.x, SEA, M.z); sea.updateMatrix(); sea.matrixAutoUpdate = false; G[3].add(sea);
  const mist = []; for (let i = 0; i < 34; i++) { const s = rr(P1 - 200, L), sd = R() < .6 ? 1 : -1, p = pos(s, sd * rr(120, 900)); mist.push([p.setY(base(s) + rr(-60, 160)), rr(90, 220), .2]); } bill(G[3], mist, 0, [.82, .85, .88]);
  // ── 비: 눈 둘레 상자 안에서 떨어지는 가는 줄. 마을에서만 ──
  { const N = 2600, g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv); const o = new Float32Array(N * 3); for (let i = 0; i < o.length; i++) o[i] = R(); g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 3)); g.instanceCount = N;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time },
      vertexShader: 'attribute vec3 o;uniform float t;varying float a;varying vec2 q;void main(){vec3 B=vec3(36.,22.,36.),c=cameraPosition,p=o*B;p.y-=t*15.+o.x*7.;p.x+=t*1.5;vec3 w=c+mod(p-c,B)-B*.5;vec3 r=normalize(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]));w+=r*position.x*.03+vec3(.08,1.,0.)*position.y*.75;float d=distance(w,c);a=smoothstep(.6,2.5,d)*(1.-smoothstep(9.,18.,d));q=uv;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: 'varying float a;varying vec2 q;void main(){gl_FragColor=vec4(.82,.86,.92,a*.38*(1.-abs(q.x*2.-1.))*smoothstep(0.,.3,q.y));}' }));
    m.frustumCulled = false; m.renderOrder = 9; G[4].add(m); }
  return { vis: [[G[0], -1e9, P1 + 60], [G[1], P1 - 220, P2 + 120], [G[2], P2 - 320, 1e9], [G[3], -1e9, 1e9], [G[4], P2 - 20, 1e9]] };
}

// 멀리: 길에서 멀어질수록 솟는 산. 아래는 초록, 위는 바위와 눈
function farLand(k, g, SEA) {
  const { T, add, tri } = k, M = pos(1400, 0), pts = []; for (let s = 0; s <= K.L; s += 40) pts.push(pos(s, 0));
  const landM = tri({ c: T.rock_c, n: T.rock_n, k: .006, bump: 1.1, hue: .6 });
  const S = 12000, n = 270, q = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), a = q.attributes.position, col = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i) + M.x, z = a.getZ(i) + M.z; let d = 1e9; for (const p of pts) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); d = Math.sqrt(d);
    const r = fbm(x * .0006, z * .0006, 5) * .5 + .5, rid = 1 - Math.abs(fbm(x * .0011 + 7, z * .0011, 4)), h = (700 + 500 * r) * ss(650, 2200, d) * (.45 + .55 * rid), y = SEA - 30 + h + fbm(x * .004, z * .004, 3) * 20 * ss(600, 900, d);
    a.setY(i, y); const t = (y - SEA) / 1100, e = .85 + fbm(x * .005 + 3, z * .005, 3) * .3, sn = ss(.55, .7, t + fbm(x * .003, z * .003, 2) * .15);
    col.set([0, 1, 2].map(j => mix(mix([.26, .36, .18][j], [.5, .5, .5][j], ss(.15, .45, t)), [1.2, 1.22, 1.28][j], sn) * e), i * 3);
  }
  a.needsUpdate = true; q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.computeVertexNormals(); const m = add(g, q, landM, { rec: false }); m.position.set(M.x, 0, M.z); m.updateMatrix();
}
