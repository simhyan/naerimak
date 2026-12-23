// 해안: 언덕 위 흰 마을 골목 → 바다 위 해안 돌길(오른쪽 낭떠러지, 낮은 돌담) → 나무판 데크와 큰 점프 셋 → 해변 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v, fogU } from '../../kit.js';
import { sunAt, AIR, airOf } from '../../look.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base, slope } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const ZZ = { v1: 715, c1: 1450, d0: 1524, d1: 1846 };
const GAPS = [[905, 925], [1118, 1135], [1336, 1351]]; // 돌담이 끊겨 떨어질 수 있는 곳
const LOOK = (o = {}) => ({ top: C(.035, .13, .38), mid: C(.2, .4, .68), hor: C(.85, .86, .86), fog: C(.62, .7, .79), fd: .00026, fh: .0016, glow: .8, hs: C(.65, .71, .83), hg: C(.62, .53, .39), hi: 1.15, amb: .65, sun: C(1, .92, .78), si: 4.6, cloud: .25, star: 0, ex: .83, env: .75, ...o });
export const def = {
  id: 'coast', L: 2120, finish: 2000, sun: sunAt(112, 50), Z: ZZ,
  turn: [[70, 0], [125, .81], [185, -.86], [250, 0], [300, -.95], [360, .81], [430, 0], [490, .86], [550, -.95], [620, 0], [680, -.68], [760, -.81], [830, .76], [895, 0], [960, -.95], [1030, .81], [1100, -.41], [1170, .81], [1240, -.95], [1310, .54], [1380, -.81], [1450, 0], [1500, -.54], [9999, 0]],
  grade: [[22, -.03], [60, -.3], [180, -.24], [330, -.28], [470, -.22], [620, -.27], [760, -.23], [900, -.2], [1060, -.25], [1220, -.2], [1440, -.23], [1490, -.12], [1520, -.04], [2000, -.012], [9999, -.012]],
  wl: [[70, 8.6], [700, 5], [1460, 5.2], [9999, 7]],
  wr: [[70, 8.6], [700, 5], [1460, 5.4], [9999, 7]],
  ramps: [{ s: 1566, len: 24, h: 4.4, w: 3.4, u: 0 }, { s: 1690, len: 26, h: 5.4, w: 3.6, u: 0 }, { s: 1812, len: 28, h: 6.6, w: 3.8, u: 0 }],
  humps: [[985, 9, .7], [1196, 10, .85]],
  open: s => GAPS.some(([a, b]) => s > a && s < b),
  parts: [
    { to: 730, blend: [700, 770], dust: [.8, .76, .68], da: .3, rate: 16, bob: 1.1, snd: 2, look: LOOK({ hs: C(.78, .77, .8), hg: C(.95, .8, .6), hi: 1.4, amb: .85, ex: .86 }) },
    { to: 1522, blend: [1490, 1530], dust: [.78, .72, .62], da: .3, rate: 16, bob: 1, snd: 2, amb: .1, look: LOOK() },
    { to: 1846, blend: [1840, 1860], free: 1, dust: [.72, .62, .48], da: .12, rate: 6, bob: 1.2, snd: 3, amb: .16, look: LOOK({ hg: C(.62, .53, .39) }) },
    { free: 1, dust: [.86, .76, .58], da: .5, rate: 44, bob: .6, snd: 4, amb: .2, look: LOOK({ hg: C(.68, .58, .42) }) }],
  warm: [300, 700, 950, 1250, 1500, 1700, 1950],
};

export async function build(k, scene, tick) {
  await k.need('plaster_c stucco_n lime_c lime_n scrub_c scrub_n wood_c wood_n pave_c pave_n keep_c keep_n plank_c plank_n roof_c roof_n beach_c beach_n ivy');
  const { T, add, tri, flat, ribbon, Pile, frameAt, card, blob, bill, boulders, trees, ivy, verge, pane, shade, time } = k;
  const G = [0, 1, 2, 3, 4, 5, 6].map(() => { const g = new THREE.Group(); scene.add(g); return g; }); // 0·5 마을 앞뒤, 1·6 해안 앞뒤, 2 해변 땅, 4 해변 것들, 3 늘 보임
  const VC = 400, CC = 1100, cut = (l, c) => [l.filter(e => e.s < c), l.filter(e => e.s >= c)], two = (gA, gB, c, f, s0, s1) => { f(gA, s0, Math.min(c, s1)); if (s1 > c) f(gB, c, s1); };
  const R = K.rnd(2026), rr = (a, b) => a + (b - a) * R(), FIN = K.FINISH, L = K.L, SEA = base(FIN) - 1.7;

  tick();
  // ── 재질 ──
  const wallM = tri({ c: T.plaster_c, n: T.stucco_n, k: .36, bump: .75, hue: .6, rough: .93 }), stoneW = tri({ c: T.keep_c, n: T.keep_n, k: .46, bump: 1.5, hue: .5 }), shutM = tri({ c: T.plank_c, n: T.plank_n, k: 1.25, bump: .9, hue: .2, rough: .72, mono: [1, 1, 1, .9] }), woodM = tri({ c: T.plank_c, n: T.plank_n, k: .55, bump: 1, hue: .5, rough: .85, side: THREE.DoubleSide });
  const roofM = flat({ c: T.roof_c, n: T.roof_n, rep: new THREE.Vector2(1 / 3.4, 1 / 3.4), bump: 1.2, rough: .9 }), potM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 });
  const landM = tri({ c: T.lime_c, n: T.lime_n, k: .085, bump: 1.6, hue: .8, tint: [.98, .96, .87], top: { c: T.scrub_c, n: T.scrub_n, k: 1 / 11, tint: [1.12, 1.1, 1.05] } }), rockM = tri({ c: T.lime_c, n: T.lime_n, k: .22, bump: 1.4, hue: .7 }), stM = tri({ c: T.lime_c, n: T.lime_n, k: .8, bump: 1.1, hue: .5 });
  const road = flat({ c: T.pave_c, n: T.pave_n, rep: new THREE.Vector2(1 / 1.75, 1 / 1.75), bump: 1.1, rough: .8, env: .7 }), sand = flat({ c: T.beach_c, n: T.beach_n, rep: new THREE.Vector2(1 / 5, 1 / 5), bump: .9, rough: .95, env: .5 }), deck = flat({ c: T.plank_c, n: T.plank_n, rep: new THREE.Vector2(1 / 1.7, 1 / 1.7), bump: 1.1, rough: .85 });
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), iron = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .6 });
  const alb = (r, g, b) => [r / .267, g / .238, b / .161]; // 회벽 무늬 위에서 바라는 색

  // ── 땅 모양: 왼쪽은 언덕, 오른쪽은 바다로 ──
  const cb = l => l.map(e => ({ ...e, s: Math.floor(e.s / 270) * 270 + 1 })), along = (g, geo, mat, l, o) => k.along(g, geo, mat, cb(l), o), bushes = (g, l) => k.bushes(g, cb(l)), people = (g, l, m) => k.people(g, cb(l), m);
  // 띠를 한 덩어리로: 멀리까지 보이는 땅은 그리기 호출을 줄인다
  const strip = (g, mat, s0, s1, ds, M, f, o = {}) => { const t = new THREE.Group(); ribbon(t, mat, s0, s1, ds, M, f, o); const ms = t.children, q = new THREE.BufferGeometry(), a = ms[0].geometry.attributes; for (const n in a) q.setAttribute(n, a[n]); let n = 0; for (const m of ms) n += m.geometry.index.count; const I = new Uint32Array(n); n = 0; for (const m of ms) { I.set(m.geometry.index.array, n); n += m.geometry.index.count; } q.setIndex(new THREE.BufferAttribute(I, 1)); q.computeBoundingSphere(); return add(g, q, mat, o); };
  const wV = s => 1 - ss(ZZ.v1 - 25, ZZ.v1 + 25, s), wB = s => ss(ZZ.c1 - 10, ZZ.d0, s), wC = s => Math.max(0, 1 - wV(s) - wB(s));
  const Lh = (s, a) => {
    const b = base(s), n = fbm(s * .02, a * .04 + 3, 3), V = wV(s), B = wB(s), Cc = 1 - V - B, sl = ss(1428, 1476, s); let y = 0; // sl: 모래밭이 가까워지면 바위 턱이 비탈로 눕는다
    if (V > 0) y += V * (b + .12 + Math.max(0, a - 12) * .42 + n * 10 * ss(15, 70, a));
    if (Cc > 0) y += Cc * (b + 2.3 * ss(.95, 1.25 + 8 * sl, a) + 1.2 * ss(1.3, 4 + 9 * sl, a) + Math.min(a, 34) * .95 + Math.max(0, a - 34) * .45 + n * 7 * ss(3, 25, a) + ns(s * .17, a * .23) * .9 * ss(1.5, 6, a));
    if (B > 0) y += B * (b + .05 + ss(6, 26, a) * 2.6 + ns(s * .05, a * .08) * 1.2 * ss(8, 30, a) + Math.max(0, a - 45) * .38 + n * 5 * ss(30, 80, a));
    return y + Math.max(0, a - 140) * .2 + (a > 140 ? fbm(s * .0025 + 7, a * .0025, 4) * 160 * ss(140, 700, a) : 0);
  };
  const ash = s => 44 + 14 * ns(s * .011, 2); // 물가까지 거리
  const Rh = (s, a) => {
    const b = base(s), D = b - SEA, n = fbm(s * .025, a * .05 + 9, 3), V = wV(s), B = wB(s), Cc = 1 - V - B; let y = 0;
    if (V > 0) y += V * Math.max(SEA - 20, a < 12 ? b - .1 : b - .1 - (a - 12) * .78 + n * 6 * ss(14, 50, a));
    if (Cc > 0) { const q = a + n * 5 * ss(1, 4, a), cw = 4 + D * .3; y += Cc * (b - .1 - (D + 9) * ss(1.2, cw, q) - ss(cw, cw + 60, q) * 10 + ns(s * .2, a * .4) * 1.2 * ss(2, 6, a) * (1 - ss(cw * .7, cw, q)) + n * 3 * ss(2, 8, a) * (1 - ss(cw * .8, cw, q))); }
    if (B > 0) { const A = ash(s); y += B * (a < A ? b - .12 - (D - .12) * Math.pow(a / A, 1.25) : SEA - (a - A) * .07); }
    return Math.max(SEA - 60, y);
  };
  const toe = s => { for (let a = 1; a < 160; a += 1.5) if (Rh(s, a) < SEA + .3) return a; return 160; };

  // ── 바다 ──
  { const c = pos(1300, 2600); k.sea(G[3], { x: c.x, z: c.z, y: SEA, size: 16000, deep: [.004, .036, .06], tq: [.012, .13, .14], amp: 1 }); }
  // 물가 거품 띠(해변)
  const foamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time, ...airOf(fogU) }, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: AIR + 'uniform float t,fd;uniform vec3 fc;varying vec2 u;varying vec3 w;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float x=u.x;float ph=fract(t*.09+n(vec2(u.y*.03,1.))*.7);float fr=mix(7.,-.6,ph);float br=n(vec2(u.y*.9,x*1.6+t*.3))*.6+n(vec2(u.y*2.7,x*4.))*.4;float a=exp(-pow((x-fr)*1.3,2.))*(1.-ph*.5)*smoothstep(.25,.6,br)+smoothstep(1.4,-.4,x)*.55*smoothstep(.3,.55,br)+smoothstep(2.6,.2,x)*.18;a*=smoothstep(-.9,-.3,x)*smoothstep(8.,5.,x);gl_FragColor=vec4(airMix(vec3(.8,.83,.83),w,fc,fd),clamp(a,0.,.85));}' });
  strip(G[2], foamM, ZZ.c1 + 40, L, 2, 6, (s, j) => { const x = [-1, .5, 2, 3.5, 5.5, 8][j]; return [right(s) + ash(s) + x, SEA + .04, 1, 1, 1, x, s]; }, { rec: false });
  tick();

  // ── 먼 땅: 길에서 가장 가까운 자리로 높이를 정한 큰 판 ──
  {
    const N = 130, S = 7000, ctr = pos(1100, -900), g0 = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2), A = g0.attributes.position, uv = g0.attributes.uv, col = new Float32Array(A.count * 3), smp = [], gap = new Float32Array(A.count);
    for (let s = 0; s <= L; s += 6) { const p = pos(s, 0), a = K.head(s); smp.push([s, p.x, p.z, Math.cos(a), Math.sin(a)]); }
    for (let i = 0; i < A.count; i++) {
      const x = A.getX(i) + ctr.x, z = A.getZ(i) + ctr.z; let bd = 1e18, bi = 0; for (let j = 0; j < smp.length; j++) { const dx = x - smp[j][1], dz = z - smp[j][2], d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = j; } }
      gap[i] = Math.sqrt(bd); const [s, px, pz, cr, sr] = smp[bi], dx = x - px, dz = z - pz, u = dx * cr + dz * sr, e = dx * sr - dz * cr, l = left(s), r = right(s); let y;
      if (u < l) { const a = l - u; y = Lh(s, a) - 6 * (1 - ss(82, 108, a)); } else if (u > r) { const a = u - r; y = Rh(s, a) - 6 * (1 - ss(118, 142, a)); } else y = base(s) - 9;
      if (bi === 0 && e < 0) y += -e * .32 + 4;
      A.setY(i, y - ctr.y); uv.setXY(i, x / 140, z / 140);
      const q = ns(x * .004, z * .004) * .5 + .5, w = .9 + fbm(x * .02, z * .02, 2) * .25, dry = ss(.35, .75, q);
      col.set([mix(1, 1.5, dry) * w, mix(1, 1.12, dry) * w, mix(1, 1.05, dry) * w], i * 3);
    }
    g0.setAttribute('color', new THREE.BufferAttribute(col, 3)); g0.computeVertexNormals(); { const I = g0.index.array, o = []; for (let i = 0; i < I.length; i += 3) if (Math.max(gap[I[i]], gap[I[i + 1]], gap[I[i + 2]]) > 84) o.push(I[i], I[i + 1], I[i + 2]); g0.setIndex(o); } // 길 둘레는 가까운 땅 띠가 덮으니 뺀다(성긴 판이 길 위로 솟던 곳)
    const m = add(G[3], g0, tri({ c: T.lime_c, n: T.lime_n, k: .022, bump: 1.4, hue: .8, tint: [.85, .83, .76], top: { c: T.wood_c, n: T.wood_n, k: 1 / 62, tint: [1.05, .95, .95] } }), { rec: false }); m.position.set(ctr.x, ctr.y, ctr.z); m.updateMatrix();
  }
  tick();
  // 먼 섬과 배
  { const isl = tri({ c: T.lime_c, n: T.lime_n, k: .012, bump: 1.4, hue: .8, tint: [.8, .78, .7], top: { c: T.wood_c, n: T.wood_n, k: 1 / 70, tint: [1, .95, .9] } }); for (const [s, a, sx, sy, sz, sd] of [[1500, 2700, 700, 150, 380, 3], [700, 3300, 520, 190, 300, 9], [2300, 2300, 420, 90, 260, 13]]) { const b = blob(5, .5, sd), c = new Float32Array(b.attributes.position.count * 3).fill(1); b.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = add(G[3], b, isl, { rec: false }), p = pos(s, a); m.position.set(p.x, SEA - sy * .35, p.z); m.scale.set(sx, sy, sz); m.rotation.y = s; m.updateMatrix(); } }
  { const p = new Pile(); for (let i = 0; i < 9; i++) { const s = rr(400, 2100), a = right(s) + rr(170, 1100), o = pos(s, a).setY(SEA - .15), h = rr(0, 6.3), X = v(Math.cos(h), 0, Math.sin(h)), Zd = v(-Math.sin(h), 0, Math.cos(h)), q = rr(.8, 1.4), F = { P: (x, y, z) => o.clone().addScaledVector(X, x * q).addScaledVector(Zd, z * q).add(v(0, y * q, 0)) }, hull = [.62, .62, .6];
    const ST = [[-3.2, .82, .62], [-1.6, 1.1, .6], [.4, 1.15, .66], [2, .85, .8], [3.3, .42, .98], [4.2, .03, 1.16]], W2 = [.05, .1, .17], q3 = i => { const [x, w, h] = ST[i]; return [[x, h, -w], [x, .16, -w * .92], [x, -.35, -w * .5], [x, -.35, w * .5], [x, .16, w * .92], [x, h, w]].map(e => F.P(...e)); };
    for (let i = 0; i < 5; i++) { const A = q3(i), B = q3(i + 1); for (let j = 0; j < 5; j++) p.quad(A[j], B[j], B[j + 1], A[j + 1], j === 0 || j === 4 ? hull : W2); p.quad(A[0], A[5], B[5], B[0], [.3, .23, .15]); } { const A = q3(0); p.quad(A[0], A[1], A[4], A[5], hull); }
    p.box(F, -1.8, .3, .6, 1.55, -.7, .7, [.58, .58, .56]); p.box(F, -1.7, .32, 1.05, 1.38, -.72, .72, [.04, .06, .08]);
    if (R() < .7) { p.tube(F.P(.8, .9, 0), F.P(.8, 9, 0), .06, .05, [.3, .3, .3], 4); const sl = [.68, .67, .62]; p.quad(F.P(.9, 1.6, 0), F.P(-2.8, 1.6, 0), F.P(.9, 8.6, 0), F.P(.9, 8.6, 0), sl); p.quad(F.P(-2.8, 1.6, 0), F.P(.9, 1.6, 0), F.P(.9, 8.6, 0), F.P(.9, 8.6, 0), sl); } }
    add(G[3], p.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide }), { rec: false }); }

  // ── 가까운 땅 띠 ──
  const LA = [.9, 1.3, 2, 3, 4.5, 6.5, 9, 12, 16, 21, 28, 37, 48, 62, 80, 100], RA = [.6, .9, 1.5, 2.5, 4, 6, 9, 13, 18, 25, 34, 46, 60, 78, 100, 124];
  const ltint = (s, a) => { const n = fbm(s * .05, a * .06 + 2, 3), d = ss(-.2, .4, fbm(s * .015 + 5, a * .02, 3)), e = .98 + n * .26, f = ss(26, 95, a) * .9; return [mix(.92, 1.18, d) * e * mix(1, .5, f), mix(1, 1.04, d) * e * mix(1, .66, f), mix(1, .95, d) * e * mix(1, .46, f)]; }; // 꼭짓점 색은 얼룩만
  const sides = (g, s0, s1, mat, near) => {
    strip(g, mat, s0, s1, 2, LA.length + 1, (s, j) => { const a = LA[Math.min(LA.length - 1, LA.length - j)], y = j === LA.length ? ground(s, left(s)) - .3 : Lh(s, a), c = ltint(s, a); return [left(s) - a, y, ...c]; });
    strip(g, mat, s0, s1, 2, RA.length, (s, j) => { const a = RA[j], y = Rh(s, a) - (near ? near(s, a) : 0), sea = ss(SEA + 2.5, SEA - .5, y), c = ltint(s, a).map((x, i) => x * mix(1, [.42, .4, .36][i], sea)); return [right(s) + a, y, ...c]; });
  };
  const dip = (s, a) => .32 * ss(ZZ.d0, ZZ.d0 + 4, s) * (1 - ss(ZZ.d1 - 4, ZZ.d1, s)) * (1 - ss(.3, 3, a));
  two(G[0], G[5], VC, (g, a, b) => sides(g, a, b, landM), 0, 730); two(G[1], G[6], CC, (g, a, b) => sides(g, a, b, landM), 730, 1480); tick();
  const lift = (s, a, q) => s > 1486 ? 0 : mix(-1.2, .08, ss(0, 1, (s - 1448 + 16 * fbm(a * .08 + q, s * .03, 3)) / 22)), eq = s => ss(1480, 1500, s);
  const sandSides = (g, s0, s1) => { strip(g, sand, s0, s1, 2, LA.length + 1, (s, j) => { const a = LA[Math.max(0, LA.length - 1 - j)] - .65 * eq(s), g0 = ground(s, left(s)), y = j === LA.length ? g0 - .5 : j === LA.length - 1 && s > ZZ.d1 ? g0 - .03 : Lh(s, a) - dip(s, a) + lift(s, a, 3), q = 1 + fbm(s * .07, a * .1, 3) * .16; return [left(s) - a, y, q, q * .99, q * .98]; }); strip(g, sand, s0, s1, 2, RA.length, (s, j) => { const a = RA[j] - .35 * eq(s), y = !j && s > ZZ.d1 ? ground(s, right(s)) - .03 : Rh(s, a) - dip(s, a) + lift(s, a, 8), w = ss(SEA + 1.2, SEA + .1, y), q = (1 + fbm(s * .07, a * .1 + 4, 3) * .16) * mix(1, .5, w); return [right(s) + a, y, q, q * .97, q * .94]; }); };
  sandSides(G[2], 1444, L);
  // 길: 마을·해안은 밝은 돌, 해변은 나무판과 모래
  const lane = (s, j, M) => { const l = left(s) - .9, r = right(s) + .6, u = mix(l, r, j / (M - 1)), out = u < left(s) || u > right(s), e = ss(.9, 0, Math.min(u - l, r - u)), n = fbm(s * .06, u * .25, 3), t = Math.exp(-u * u * .35), q = 1.06 + n * .3 + t * .1 - e * .3; return [u, ground(s, clamp(u, left(s), right(s))) - (out ? .05 : 0), q * 1.03, q * .97, q * .87]; }; // 사람이 많이 다닌 가운데는 닳아 밝다
  two(G[0], G[5], VC, (g, a, b) => ribbon(g, road, a, b, 1, 13, (s, j) => lane(s, j, 13)), 0, 730); two(G[1], G[6], CC, (g, a, b) => ribbon(g, road, a, b, 1, 13, (s, j) => { const o = lane(s, j, 13); return [o[0], o[1], o[2] * .9, o[3] * .88, o[4] * .84]; }), 730, ZZ.d0 + 6);
  strip(G[2], deck, ZZ.d0, ZZ.d1, 1, 11, (s, j) => { const u = mix(left(s) - .25, right(s) + .25, j / 10), q = 1.35 + ns(s * .4, 3) * .12 - .25 * Math.exp(-u * u * .5); return [u, ground(s, u) - K.rampAt(s, u) + .03, q, q * 1.02, q * 1.06]; });
  strip(G[2], sand, ZZ.d1 - 6, L, 1, 11, (s, j) => { const u = mix(left(s) - .3, right(s) + .3, j / 10), q = 1 + fbm(s * .1, u * .3, 3) * .16 - .12 * Math.exp(-u * u * .4); return [u, ground(s, u) - .01, q, q * .98, q * .96]; });
  for (const e of [-1, 1]) strip(G[2], woodM, ZZ.d0 + 3, ZZ.d1, 2, 2, (s, j) => { const u = (e < 0 ? left(s) - .25 : right(s) + .25); return [u, j ? ground(s, u) + .03 : ground(s, u) - .45, .95, .95, .95]; });
  tick();

  // ── 마을 ──
  const ch = {}, at = s => ch[s / 200 | 0] ||= ({ wall: new Pile(), stone: new Pile(), wood: new Pile(), glass: new Pile(), iron: new Pile(), roof: new Pile() });
  const TONES = [alb(.72, .69, .61), alb(.72, .69, .61), alb(.66, .58, .44), alb(.7, .67, .6), alb(.62, .46, .29), alb(.64, .5, .4), alb(.7, .66, .56)], LIME = [2.2, 2.35, 2.75]; // 회칠한 흰 벽이 많고 사이사이 황토와 분홍
  const SHUT = [[.4, .8, 1.15], [.36, .72, .5], [.42, .85, .9], [1.1, 1.4, 1.5], [.75, .45, .27], [.6, .8, .6], [.4, .8, 1.15]];
  const IR = [.05, .05, .05], TERRA = [.95, 1.2, 1.7], CLAY = [.4, .17, .085], plants = [], woodland = [[], []], cyp = [], pots = [], vines = [];
  const fq = (p, F, x0, x1, y0, y1, z, col, uv) => p.quad(F.P(x0, y0, z), F.P(x1, y0, z), F.P(x1, y1, z), F.P(x0, y1, z), col, uv), pot = (s, p, q) => { pots.push({ s, p, k: q, ry: 0, c: shade(CLAY, rr(.7, 1.15)) }); plants.push({ s, p: p.clone().setY(p.y + q * .82), k: q * rr(1.3, 2), q: [0, 6, 0, 1, 2][R() * 5 | 0], c: [1, 1.05, .85] }); };
  const vine = (s, F, x, y, w, h, pink) => { const n = F.P(0, 0, 1).sub(F.P(0, 0, 0)), o = z => F.P(x, y, z); const V = (dx, y0, kk, hh, up, z = 0) => vines.push({ s, p: F.P(x + dx, y + y0, z), n, k: kk, h: hh, up, c: shade([1.05, 1.15, .85], rr(.75, 1.1)) }); V(0, 0, w * .55, h * .9, 1); for (let i = 0; i < 4; i++) V(rr(-.4, .4) * w, h * rr(.55, .8), w * rr(.8, 1.2), h * rr(.26, .4), i & 1, .04 * i); if (pink) for (let i = 0, m = 5 + w * h * 1.6; i < m; i++) { const a = rr(-.42, .42) * w, b = rr(.35, .97) * h, q = rr(.22, .42); vines.push({ s, p: F.P(x + a, y + b, .1), n, k: q, h: q * .8, up: i & 1, c: shade([4.2, 1, 3.6], rr(.7, 1.1)) }); } };
  const win = (c, F, x, wy, ww, wh, sh, f) => {
    fq(c.glass, F, x - ww / 2, x + ww / 2, wy, wy + wh, .012, [.8, .8, .8], pane.uv(R() * 4 | 0)); c.stone.box(F, x - ww / 2 - .16, x + ww / 2 + .16, wy - .13, wy, -.05, .14, LIME);
    for (const [a, b, d, e] of [[-ww / 2 - .1, -ww / 2, 0, wh], [ww / 2, ww / 2 + .1, 0, wh], [-ww / 2 - .1, ww / 2 + .1, wh, wh + .12]]) c.wall.box(F, x + a, x + b, wy + d, wy + e, -.05, .045, F.trim); // 창틀 돋움
    if (sh) { if (R() < .28) { for (const d of [-1, 1]) c.wood.box(F, x + (d < 0 ? -ww / 2 : .01), x + (d < 0 ? -.01 : ww / 2), wy, wy + wh, .02, .055, sh); } else for (const d of [-1, 1]) c.wood.box(F, x + (d < 0 ? -ww - .1 : ww / 2 + .1), x + (d < 0 ? -ww / 2 - .1 : ww + .1), wy, wy + wh, .03, .075, sh); }
    if (R() < .22) { c.roof.box(F, x - ww * .42, x + ww * .42, wy + .01, wy + .2, .02, .2, [1.1, 1.5, 2.2]); for (const e of [-.25, 0, .25]) plants.push({ s: F.s, p: F.P(x + e * ww * 1.2, wy + .17, .12), k: rr(.28, .42), q: 6, c: [1.05, 1.05, .9] }); }
  };
  function house(s, side, W, fl, set) {
    const c = at(s), F = frameAt(s, (side < 0 ? left(s) : right(s)) + side * set, 0, side), H = fl * 3 + .45, D = rr(7, 10), w2 = W / 2, bare = R() < .2, tl = R() < .42, tone = bare ? shade(LIME, rr(.7, .85)) : shade(TONES[R() * TONES.length | 0], rr(.9, 1.06)), B = bare ? c.stone : c.wall, sh = SHUT[R() * SHUT.length | 0], nB = Math.max(1, Math.round(W / 3.1)), bw = W / nB, door = R() * nB | 0, gy = x => -side * slope(s) * x;
    F.trim = bare ? alb(.6, .56, .47) : shade(tone, 1.06); F.s = s;
    B.box(F, -w2, w2, -6, H, -D, 0, tone); c.wall.box(F, -w2 - .07, w2 + .07, H - .02, H + .1, -D - .07, .09, F.trim); if (!tl) c.wall.box(F, -w2 - .02, w2 + .02, H + .1, H + .42, -D - .02, .03, F.trim);
    c.stone.box(F, -w2 - .03, w2 + .03, -2, Math.max(gy(-w2), gy(w2)) + rr(.4, .8), -D, .05, shade(LIME, .72)); // 돌 아랫단
    for (let b = 0; b < nB; b++) { const x = -w2 + (b + .5) * bw, y0 = gy(x);
      for (let f = 0; f < fl; f++) {
        if (!f && b === door) { c.wood.box(F, x - .5, x + .5, y0 - .3, y0 + 2.15, -.12, .012, R() < .55 ? sh : [.7, .42, .25]); for (const [a, b, d, e] of [[-.72, -.5, -.3, 2.15], [.5, .72, -.3, 2.15], [-.78, .78, 2.15, 2.4]]) c.stone.box(F, x + a, x + b, y0 + d, y0 + e, -.05, .1, LIME); c.stone.box(F, x - .8, x + .8, y0 - .6, y0 + .06, 0, .42, shade(LIME, .85)); for (const d of [-1, 1]) if (R() < .6) { const px = x + d * rr(1.05, 1.4); pot(s, F.P(px, gy(px) - .02, .34), rr(.34, .52)); } if (R() < .3) { const d = R() < .5 ? -1 : 1; vine(s, F, x + d * 1.2, y0, rr(.9, 1.3), rr(2.4, 3.4), R() < .5); } continue; }
        const wy = f ? f * 3 + 1.05 : Math.max(1.05, y0 + 1); if (!f && wy > 2.4) continue;
        win(c, F, x, wy, .9, 1.3, f || R() < .3 ? sh : null, f);
        if (f && R() < .2) { const by = f * 3 + .85; c.wall.box(F, x - .9, x + .9, by, by + .16, 0, .85, F.trim); c.iron.box(F, x - .9, x + .9, by + .95, by + 1.01, .8, .85, IR); for (let px = x - .88; px <= x + .9; px += .17) c.iron.box(F, px - .009, px + .009, by + .16, by + .95, .815, .833, IR); for (const d of [-1, 1]) c.iron.box(F, x + d * .9 - .02, x + d * .9 + .02, by + .95, by + 1.01, .1, .85, IR); if (R() < .6) pot(s, F.P(x + rr(-.5, .5), by + .16, .5), rr(.26, .36)); }
      } }
    for (const e of [-1, 1]) for (let f = 1; f < fl; f++) if (R() < .5) win({ ...c }, Object.assign({ P: (a, b, d) => F.P(e * w2 + e * d, b, -D * .4 - e * a), trim: F.trim, s }), 0, f * 3 + 1.1, .8, 1.2, null, 1);
    if (tl) tiled(c, F, w2, D, H + .1, rr(1.5, 2.3), .38, B, tone);
    else if (R() < .6) { const x = rr(-w2 + 1, w2 - 1.5); c.wall.box(F, x, x + .7, H, H + 1.3, -D * .6, -D * .6 + .6, tone); c.wall.box(F, x - .07, x + .77, H + 1.3, H + 1.38, -D * .6 - .07, -D * .6 + .67, F.trim); }
    if (R() < .2) vine(s, F, rr(-w2 + .8, w2 - .8), gy(0), rr(1.4, 2.4), rr(3, H * .9), R() < .4);
    if (R() < .3) { const x = rr(-w2 + .5, w2 - .5); pot(s, F.P(x, gy(x) - .02, .36), rr(.4, .6)); }
  }
  // 기와지붕: 두꺼운 처마와 용마루 기와
  function tiled(c, F, w2, D, H, rh, o, wall, tone) {
    const P = F.P, yE = H - o * rh / (D / 2) + .12, yT = H + rh + .12, rc = shade(TERRA, rr(.75, 1.05)), ed = [.75, 1, 1.4]; c.roof.slab(P(-w2 - o, yE, o), P(w2 + o, yE, o), P(w2 + o, yT, -D / 2), P(-w2 - o, yT, -D / 2), .12, rc, ed); c.roof.slab(P(w2 + o, yE, -D - o), P(-w2 - o, yE, -D - o), P(-w2 - o, yT, -D / 2), P(w2 + o, yT, -D / 2), .12, rc, ed); c.roof.tube(P(-w2 - o - .04, yT - .02, -D / 2), P(w2 + o + .04, yT - .02, -D / 2), .13, .13, rc, 8);
    for (const x of [-w2, w2]) { const a = P(x, H - .1, 0), b = P(x, H - .1, -D), t = P(x, H + rh, -D / 2); x < 0 ? wall.quad(b, a, t, t, tone) : wall.quad(a, b, t, t, tone); }
  }
  const backHouse = (s, side, a, W, fl) => { // 뒤쪽 줄: 언덕 위·아래 집
    const c = at(s), y = (side < 0 ? Lh : Rh)(s, a) - base(s), F = frameAt(s, (side < 0 ? left(s) - a : right(s) + a), y, side), D = rr(7, 11), w2 = W / 2, H = fl * 3 + .4, tone = shade(TONES[R() * TONES.length | 0], rr(.88, 1.03)); F.trim = shade(tone, 1.05); F.s = s;
    c.wall.box(F, -w2, w2, -7, H, -D, 0, tone); c.wall.box(F, -w2 - .06, w2 + .06, H, H + .32, -D - .06, .06, tone);
    for (let f = 0; f < fl; f++) for (let x = -w2 + 1.4; x < w2 - .8; x += rr(2.4, 3.6)) if (R() < .75) { fq(c.glass, F, x - .4, x + .4, f * 3 + 1.1, f * 3 + 2.3, .02, [.8, .8, .8], pane.uv(R() * 4 | 0)); if (R() < .6) { const sh = SHUT[R() * SHUT.length | 0]; for (const d of [-1, 1]) c.wood.box(F, x + (d < 0 ? -.82 : .42), x + (d < 0 ? -.42 : .82), f * 3 + 1.1, f * 3 + 2.3, .02, .06, sh); } }
    if (R() < .45) tiled(c, F, w2, D, H + .05, rr(1.5, 2.2), .35, c.wall, tone);
  };
  const ARCH = [205, 392, 570];
  const arch = s => { const c = at(s), F = frameAt(s, 0, ground(s, 0) - base(s), 1), l = left(s), r = right(s), t = shade(LIME, .85), z0 = -(r + .6), z1 = .6 - l, cz = (z0 + z1) / 2, w = (z1 - z0) / 2, N = 18, top = 7;
    for (const [a, b] of [[z0 - 1.1, z0], [z1, z1 + 1.1]]) c.stone.box(F, -.7, .7, -3, 3.4, a, b, t); const q = i => { const a = Math.PI * i / N; return [cz - Math.cos(a) * w, 3.4 + Math.sin(a) * 2.5]; };
    for (let i = 0; i < N; i++) { const [a, h] = q(i), [b, e] = q(i + 1); c.stone.quad(F.P(.7, h, a), F.P(.7, top, a), F.P(.7, top, b), F.P(.7, e, b), t); c.stone.quad(F.P(-.7, h, a), F.P(-.7, e, b), F.P(-.7, top, b), F.P(-.7, top, a), t); c.stone.quad(F.P(-.7, h, a), F.P(.7, h, a), F.P(.7, e, b), F.P(-.7, e, b), shade(t, .8)); }
    for (const [a, b] of [[z0 - 1.1, z0], [z1, z1 + 1.1]]) c.stone.box(F, -.7, .7, 3.4, top, a, b, t); c.wall.box(F, -.82, .82, top, top + .25, z0 - 1.2, z1 + 1.2, alb(.6, .56, .47)); c.wall.box(F, -.6, .6, top + .25, top + .55, z0 - 1, z1 + 1, alb(.66, .63, .55)); };
  ARCH.forEach(arch); const spots = [];
  for (const side of [-1, 1]) for (let s = side < 0 ? 2 : 6; s < ZZ.v1 - 6;) {
    const W = rr(6.5, 12), m = s + W / 2;
    if (side < 0 && m > 610 && m < 676) { s = 676; continue; }
    house(m, side, W - .25, 1 + (R() * 3 | 0), .9 + (R() < .25 ? rr(.2, 1.2) : 0));
    s += W; const gap = side > 0 ? (R() < .42 ? rr(4, 11) : rr(0, .6)) : (R() < .2 ? rr(2, 5) : 0);
    if (gap > 3 && side > 0) { const gm = s + gap / 2, c = at(gm), F = frameAt(gm, right(gm) + .9, 0, 1), t = shade(LIME, .8); c.stone.box(F, -gap / 2, gap / 2, -1.5, 1, -.5, 0, t); c.wall.box(F, -gap / 2 - .05, gap / 2 + .05, 1, 1.12, -.56, .06, alb(.62, .59, .5)); for (let i = 0; i < gap / 2; i++) { const q = gm + rr(-gap / 2, gap / 2), a = rr(1.7, 6); plants.push({ s: gm, p: pos(q, right(q) + a).setY(Rh(q, a) - .1), k: rr(.7, 1.6), q: R() < .5 ? 0 : 2, c: [1, 1.05, .8] }); } if (R() < .6) spots.push({ s: gm, u: right(gm) + rr(4, 9), t: R() < .55 ? 'c' : 'o' }); }
    s += gap;
  }
  for (const side of [-1, 1]) for (let s = 20; s < ZZ.v1 - 20; s += rr(9, 20)) { const a = side < 0 ? rr(12, 26) : rr(16, 46); if (side > 0 && R() < .35) { spots.push({ s, u: right(s) + a, t: R() < .4 ? 'c' : 'o' }); continue; } backHouse(s, side, a, rr(7, 12), 1 + (R() * 3 | 0)); if (side < 0 && R() < .5) backHouse(s + rr(-4, 4), -1, a + rr(12, 20), rr(7, 12), 1 + (R() * 2 | 0)); }
  { // 종탑과 성당
    const s = 643, c = at(s), F = frameAt(s, left(s) - 1.4, 0, -1), t = alb(.7, .66, .56), tr = alb(.66, .6, .48); F.trim = tr; F.s = s;
    c.wall.box(F, -13, 13, -6, 10.5, -20, 0, t); c.wall.box(F, -13.2, 13.2, 10.5, 11, -20.2, .2, tr); c.wood.box(F, -1.1, 1.1, -.4, 3.4, -.12, .015, [.6, .36, .2]); c.wall.box(F, -1.6, 1.6, 3.4, 3.8, -.1, .2, tr);
    for (const x of [-8, -4.5, 4.5, 8]) win(c, F, x, 5, .9, 2.4, null, 1);
    tiled(c, F, 13, 20, 10.95, 3.4, .5, c.wall, t);
    c.wall.box(F, 13.5, 18.5, -6, 21, -6.5, -1.5, t); for (const y of [9, 15.4, 21]) c.wall.box(F, 13.3, 18.7, y, y + .35, -6.7, -1.3, tr);
    for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const o = F.P(16, 0, -4), X = F.P(17, 0, -4).sub(o), Zz = F.P(16, 0, -3).sub(o); const Q = { P: (a, b, d) => o.clone().addScaledVector(X, dx * (2.5 + d) + dz * a).addScaledVector(Zz, dz * (2.5 + d) - dx * a).add(v(0, b, 0)), trim: tr, s }; c.iron.box(Q, -.7, .7, 16.6, 19.6, -.6, .01, [.03, .03, .035]); c.wall.box(Q, -1, 1, 19.6, 20, -.05, .1, tr); }
    const dome = add(G[5], new THREE.SphereGeometry(2.6, 40, 16, 0, 6.2832, 0, 1.5708), new THREE.MeshStandardMaterial({ color: C(.1, .2, .34), roughness: .8 }), { cast: 1 }); dome.position.copy(F.P(16, 21.3, -4)); dome.updateMatrix();
    pot(s, F.P(-2.4, 0, .5), .62); pot(s, F.P(2.4, 0, .5), .62);
  }
  const sign = { txt: 'NAERIMAK 해안 마을', bg: '#17405c' }; if (!def.cont) k.gate(G[0], 16, 9.2, 9.2, sign); // 출발 문 (이어 붙인 맵에서는 뺀다)
  for (const q in ch) for (const [n, m] of [['wall', wallM], ['stone', stoneW], ['wood', shutM], ['iron', iron], ['glass', pane.m], ['roof', roofM]]) if (ch[q][n].p.length) add(q * 200 < VC ? G[0] : G[5], ch[q][n].geo(), m, { cast: n === 'glass' ? 0 : 1 });
  tick();

  // ── 나무: 사이프러스, 올리브, 우산소나무 ──
  const tl = { fir: [], leaf: [] }, treeAt = (s, u, t, y0) => { const p = pos(s, u).setY(y0 - .15); if (t === 'c') tl.fir.push({ s, p, h: rr(6.5, 11.5), w: rr(.36, .5), row: R() * 2 | 0, c: shade([1.15, 1.2, .95], rr(.7, 1)) }); else if (t === 'o') tl.leaf.push({ s, p, h: rr(3.2, 5.2), row: 1, w: 1.25, c: shade([1.25, 1.3, 1.5], rr(.8, 1.1)) }); else tl.leaf.push({ s, p, h: rr(7.5, 11), row: 0, w: 1.05, c: shade([.75, .85, .7], rr(.8, 1.05)) }); };
  const MQ = [1.02, 1.06, .8], low = (s, e, a) => { const N = e < 0 ? LA : RA, f = e < 0 ? Lh : Rh; let j = 0; while (j < N.length - 2 && N[j + 1] < a) j++; return mix(f(s, N[j]), f(s, N[j + 1]), clamp((a - N[j]) / (N[j + 1] - N[j]), 0, 1)); }; // 지중해 덤불 빛깔, 그물눈 위의 높이
  const flushTrees = async (g, g2, c = 1e9) => { for (const q of ['fir', 'leaf']) { const [a, b] = cut(tl[q], c); await trees(g, q, cb(a)); if (g2) await trees(g2, q, cb(b)); tl[q] = []; } };
  for (const t of spots) treeAt(t.s, t.u, t.t, Rh(t.s, t.u - right(t.s)));
  await flushTrees(G[0], G[5], VC);
  { const w = cut(plants.map(e => ({ ...e, ry: rr(0, 6), c: shade(e.c || [1, 1.05, .85], rr(.8, 1.12)) })), VC); bushes(G[0], w[0]); bushes(G[5], w[1]); const i = cut(vines, VC); ivy(G[0], i[0]); ivy(G[5], i[1]);
    const lathe = new THREE.LatheGeometry([[0, 0], [.27, 0], [.3, .04], [.4, .62], [.46, .64], [.47, .8], [.41, .81], [.38, .72], [0, .7]].map(([x, y]) => new THREE.Vector2(x, y)), 18), j = cut(pots, VC); along(G[0], lathe, potM, j[0], { cast: 1 }); along(G[5], lathe, potM, j[1], { cast: 1 }); }
  { const bl = []; for (let i = 0; i < 420; i++) { const s = rr(10, 735), e = R() < .45 ? -1 : 1, a = e < 0 ? rr(10, 60) : rr(12, 110), q = rr(.8, 2.4); bl.push({ s, p: pos(s, e < 0 ? left(s) - a : right(s) + a).setY(low(s, e, a) - .1), ry: rr(0, 6), k: q, q: R() * 3 | 0, c: shade(MQ, rr(.75, 1.12)) }); } const bc = cut(bl, VC); bushes(G[0], bc[0]); bushes(G[5], bc[1]); }
  for (const [g, a, b] of [[G[0], 30, VC], [G[5], VC, ZZ.v1]]) verge(g, a, b, { mat: stM, c: [.8, .78, .7], n: 1.6, kx: .1, g: 1, q: [3, 6, 5], k: .34, gc: [1.05, 1.05, .8], w: .35, L: s => left(s) - .55, R: s => right(s) + .3 });
  tick();

  // ── 해안 돌길: 낮은 돌담, 바위 비탈, 낭떠러지 ──
  const wallStone = stoneW, WL = [1.5, 1.6, 1.85];
  const inGap = s => GAPS.some(([a, b]) => s > a - 1.2 && s < b + 1.2);
  two(G[1], G[6], CC, (g, a, b) => ribbon(g, wallStone, a, b, .5, 8, (s, j) => { const h = inGap(s) ? -.05 : .8 + ns(s * .55, 2) * .07 + ns(s * 2.1, 6) * .05, z = ns(s * 1.7, j * 3) * .025, q = [[0, -.3], [.03 + z, h * .55], [.05 + z, h - .05], [.13, h + .03], [.3, h + .06], [.46, h + .02], [.55, h - .06], [.55, -6]][j], c = .92 + ns(s * .3, j) * .14; return [right(s) + .3 + q[0], ground(s, right(s)) + q[1] * ss(ZZ.c1 + 50, ZZ.c1 + 20, s), ...shade(WL, c)]; }, { cast: 1 }), ZZ.v1 - 15, ZZ.c1 + 50);
  { const st = [], bl = [], foam = [], s0 = ZZ.v1 + 10, s1 = ZZ.c1 + 40;
    for (let i = 0; i < 90; i++) { const s = rr(s0, s1), a = toe(s) + rr(-6, 10), u = right(s) + a, q = rr(1.5, 6); st.push({ s, p: pos(s, u).setY(SEA - q * .3), k: q, sy: q * rr(.5, .9), c: [.5, .48, .42] }); if (i % 2) { const f = [pos(s, u + rr(-1, 1)).setY(SEA + rr(.2, .7)), rr(2.5, 5.5), rr(.25, .5)]; f.s = s; foam.push(f); } }
    for (let i = 0; i < 260; i++) { const s = rr(s0, s1), a = rr(1.1, 26) * rr(.2, 1), q = .12 + Math.pow(R(), 3) * 1.4; st.push({ s, p: pos(s, left(s) - a).setY(low(s, -1, a) + q * .1), k: q, sy: q * rr(.55, .9), c: shade([.95, .93, .84], rr(.75, 1.05)) }); }
    { const [a, b] = cut(st, CC); boulders(G[1], cb(a), rockM); boulders(G[6], cb(b), rockM); }
    bill(G[1], foam.filter(e => e.s < CC), 0, [.9, .93, .94]); bill(G[6], foam.filter(e => e.s >= CC), 0, [.9, .93, .94]);
    for (let i = 0; i < 1500; i++) { const s = rr(s0 - 20, s1), e = R() < .84, a = e ? rr(1.6, 75) * rr(.2, 1) : rr(1.2, 3.2), u = e ? left(s) - a : right(s) + a, y = low(s, e ? -1 : 1, a), q = (e ? rr(.4, 1.5) : rr(.35, .9)) * (1 + a * .012), kd = R(); if (!e && inGap(s)) continue; if (R() > ns(s * .06 + 4, a * .09) * .6 + .7) continue; bl.push({ s, p: pos(s, u).setY(y - .08), ry: rr(0, 6), k: q, q: kd < .62 ? R() * 3 | 0 : kd < .9 ? 3 : 6, c: shade(kd >= .62 && kd < .9 ? [1.25, 1.12, .8] : MQ, rr(.72, 1.12)) }); }
    { const [a, b] = cut(bl, CC); bushes(G[1], a); bushes(G[6], b); }
    for (const [g, a, b] of [[G[1], ZZ.v1, CC], [G[6], CC, ZZ.c1 + 60]]) verge(g, a, b, { mat: stM, c: [.95, .93, .84], n: 4, kx: .22, g: 2.4, q: [3, 3, 1, 6], k: .4, gc: [1.2, 1.1, .8], w: .5, L: s => left(s) - .75, R: s => right(s) + .25, 1: { n: 2, kx: .08, w: .2 } });
    for (let i = 0; i < 46; i++) { const s = rr(s0, s1 - 30), a = rr(4, 60) * rr(.4, 1); treeAt(s, left(s) - a, R() < .4 ? 'c' : R() < .5 ? 'p' : 'o', low(s, -1, a)); } await flushTrees(G[1], G[6], CC);
    // 열린 곳 양 끝 돌기둥
    const bp = [new Pile(), new Pile()]; for (const [a, b] of GAPS) for (const s of [a - 1.4, b + 1.4]) bp[s < CC ? 0 : 1].box(frameAt(s, right(s) + .58, ground(s, right(s)) - base(s), 1), -.3, .3, -.3, 1.2, -.3, .3, WL); add(G[1], bp[0].geo(), wallStone, { cast: 1 }); add(G[6], bp[1].geo(), wallStone, { cast: 1 });
  }
  tick();

  // ── 해변: 나무판 데크, 점프대, 모래, 결승 ──
  for (const r of K.RAMPS) { // 나무 점프대
    const m = 10; ribbon(G[2], deck, r.s - r.len, r.s, .5, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, c = (Math.abs(q) > .9 ? .85 : 1.15) + ns(s * 2.1, j) * .1, l = s > r.s - 1.2; return [u * .998, ground(s, r.u + q * r.w * .996) + .03, ...(l ? [2.5, 2.1, .6] : [c, c, c])]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(G[2], woodM, r.s - r.len, r.s, .5, 2, (s, j) => { const u = r.u + sd * r.w; return [u, j ? ground(s, r.u + sd * r.w * .996) + .03 : ground(s, u * 1.02) - .4, .8, .8, .8]; }, { cast: 1 });
    const p = new Pile(), y0 = ground(r.s + .2, r.u) - .45, y1 = ground(r.s, r.u * .996) + .03, q = (u, y) => pos(r.s, u).setY(y); for (let i = 0; i < 6; i++) { const a = r.u - r.w + i / 3 * r.w, b = a + r.w / 3; p.quad(q(b, y0), q(a, y0), q(a, y1), q(b, y1), [.7, .7, .7]); }
    for (let s = r.s - r.len + 3; s <= r.s; s += 4) for (const e of [-1, .99]) { const u = r.u + e * (r.w - .15); p.tube(pos(s, u).setY(ground(s, u * 1.02) - .3), pos(s, u).setY(ground(s, r.u + e * r.w * .996)), .09, .09, [.85, .85, .85], 8); }
    add(G[2], p.geo(), woodM, { cast: 1 });
  }
  { // 데크 난간 기둥과 밧줄
    const p = new Pile(); for (let s = ZZ.d0 + 4; s < ZZ.d1 - 2; s += 3.2) { if (K.RAMPS.some(r => s > r.s - r.len - 4 && s < r.s + 6)) continue; for (const e of [-1, 1]) { const u = e < 0 ? left(s) - .55 : right(s) + .55, b = ground(s, u) - K.rampAt(s, u); p.tube(pos(s, u).setY(b - .6), pos(s, u).setY(b + .95), .06, .055, [.3, .24, .17], 7); const s2 = s + 3.2; if (!K.RAMPS.some(r => s2 > r.s - r.len - 4 && s2 < r.s + 6) && s2 < ZZ.d1 - 2) { const u2 = e < 0 ? left(s2) - .55 : right(s2) + .55; const A = pos(s, u).setY(b + .8), B = pos(s2, u2).setY(ground(s2, u2) + .8); for (let i = 0; i < 4; i++) { const m = t => A.clone().lerp(B, t).setY(mix(A.y, B.y, t) - Math.sin(t * Math.PI) * .13); p.tube(m(i / 4), m((i + 1) / 4), .017, .017, [.42, .35, .25], 5); } } } }
    add(G[4], p.geo(), paint, { cast: 1 });
  }
  { // 결승 문, 울타리, 관중
    k.gate(G[4], FIN, right(FIN) + 1.2, right(FIN) + 1.2, { ...sign, txt: '결승' }); const p = new Pile(), band = [.05, .16, .26];
    for (let s = FIN - 50; s < FIN + 70; s += 2) for (const e of [-1, 1]) { const u = (e < 0 ? left(s) : right(s)) + e * .55; p.box(frameAt(s + 1, u, ground(s, u) - base(s), e), -1, 1, 0, 1, -.05, 0, (s / 2 | 0) % 3 ? [.6, .59, .55] : band); }
    for (let s = FIN - 40; s < FIN + 60; s += 10) for (const e of [-1, 1]) { const u = (e < 0 ? left(s) : right(s)) + e * 1.6, b = ground(s, u); p.tube(pos(s, u).setY(b - .3), pos(s, u).setY(b + 6), .05, .04, [.2, .2, .2], 5); const fc = [[.4, .07, .05], [.05, .16, .3], [.56, .43, .16]][(s / 10 | 0) % 3]; p.quad(pos(s, u).setY(b + 6), pos(s - 1.4, u).setY(b + 5.9), pos(s - 1.3, u).setY(b + 3.6), pos(s, u).setY(b + 3.4), fc); p.quad(pos(s - 1.4, u).setY(b + 5.9), pos(s, u).setY(b + 6), pos(s, u).setY(b + 3.4), pos(s - 1.3, u).setY(b + 3.6), fc); }
    add(G[4], p.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide }), { cast: 1 });
    const crowd = []; for (let i = 0; i < 300; i++) { const s = rr(FIN - 48, FIN + 66), e = R() < .5 ? -1 : 1, a = rr(1.1, 4.5), u = (e < 0 ? left(s) - a : right(s) + a), kk = rr(.95, 1.1), y = (e < 0 ? Lh(s, a) : Rh(s, a)); crowd.push({ s, p: pos(s, u).setY(y), ry: -K.head(s) - e * 1.1, k: kk, i: R() * 16 | 0 }); }
    people(G[4], crowd, card(T.people));
  }
  { // 파라솔과 선베드, 모래 언덕 풀, 소나무
    const um = [], po = [], lp = new Pile(), cone = new THREE.LatheGeometry([[0, .52], [.7, .3], [1.32, .04], [1.35, -.1], [1.3, .02]].map(([x, y]) => new THREE.Vector2(x, y)), 24), pole = new THREE.CylinderGeometry(.022, .022, 2.35, 8).translate(0, 1.15, 0), UC = [[.62, .56, .43], [.62, .56, .43], [.12, .26, .31], [.42, .16, .1], [.64, .61, .52]];
    for (let s = 1870; s < L - 4; s += rr(5, 9)) for (let n = 0; n < 2; n++) { const a = rr(9, ash(s) - 7), u = right(s) + a, y = Rh(s, a); if (s > FIN - 60 && s < FIN + 72 && a < 8) continue; const p = pos(s, u).setY(y); po.push({ s, p }); um.push({ s, p: p.clone().setY(y + 2.05), ry: rr(0, 6), rx: rr(-.08, .08), c: UC[R() * UC.length | 0] }); const F = frameAt(s + 1.6, u + rr(-.5, .5), y - base(s), 1); lp.box(F, -1, 1, .25, .38, -.35, .35, [.75, .72, .66]); lp.box(F, .7, 1.05, .38, .9, -.35, .35, [.75, .72, .66]); }
    along(G[4], cone, new THREE.MeshStandardMaterial({ roughness: .85, side: THREE.DoubleSide }), um, { cast: 1 }); along(G[4], pole, iron, po.map(e => ({ ...e, c: [.6, .6, .6] }))); add(G[4], lp.geo(), paint, { cast: 1 });
    const gr = []; for (let i = 0; i < 1100; i++) { const s = rr(1460, L), a = rr(1.5, 60) * rr(.3, 1), q = rr(.4, 1.1); if (R() > ns(s * .07, a * .12) * .8 + .5) continue; gr.push({ s, p: pos(s, left(s) - a).setY(low(s, -1, a) - dip(s, a) - .05), ry: rr(0, 6), k: q, q: R() < .84 ? 3 : 1, c: shade([1.45, 1.25, .9], rr(.75, 1.1)) }); } bushes(G[4], gr);
    for (let i = 0; i < 28; i++) { const s = rr(1470, L), a = rr(14, 70); treeAt(s, left(s) - a, R() < .75 ? 'p' : 'c', low(s, -1, a)); } await flushTrees(G[4]);
  }
  tick();
  return { vis: [[G[0], -1e9, 470], [G[5], -1e9, 830], [G[1], 560, 1180], [G[6], 880, 1600], [G[2], 1080, 1e9], [G[3], -1e9, 1e9], [G[4], 1330, 1e9]] };
}
