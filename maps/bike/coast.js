// 해안: 언덕 위 흰 마을 골목 → 바다 위 해안 돌길(오른쪽 낭떠러지, 낮은 돌담) → 나무판 데크와 큰 점프 셋 → 해변 결승
import * as THREE from 'three';
import * as K from '../../track.js';
import { v, fogU } from '../../kit.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base, slope } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const ZZ = { v1: 715, c1: 1450, d0: 1524, d1: 1846 };
const GAPS = [[905, 925], [1118, 1135], [1336, 1351]]; // 돌담이 끊겨 떨어질 수 있는 곳
const LOOK = (o = {}) => ({ top: C(.012, .1, .4), mid: C(.1, .33, .7), hor: C(.6, .74, .87), fog: C(.6, .72, .84), fd: .00042, hs: C(.48, .64, .95), hg: C(.62, .55, .44), hi: 1.15, sun: C(1, .95, .86), si: 3.3, dir: v(.42, .74, -.52), cloud: .12, star: 0, ex: .8, env: .8, ...o });
export const def = {
  id: 'coast', L: 2120, finish: 2000, Z: ZZ,
  turn: [[70, 0], [125, .81], [185, -.86], [250, 0], [300, -.95], [360, .81], [430, 0], [490, .86], [550, -.95], [620, 0], [680, -.68], [760, -.81], [830, .76], [895, 0], [960, -.95], [1030, .81], [1100, -.41], [1170, .81], [1240, -.95], [1310, .54], [1380, -.81], [1450, 0], [1500, -.54], [9999, 0]],
  grade: [[22, -.03], [60, -.3], [180, -.24], [330, -.28], [470, -.22], [620, -.27], [760, -.23], [900, -.2], [1060, -.25], [1220, -.2], [1440, -.23], [1490, -.12], [1520, -.04], [2000, -.012], [9999, -.012]],
  wl: [[70, 8.6], [700, 5], [1460, 5.2], [9999, 7]],
  wr: [[70, 8.6], [700, 5], [1460, 5.4], [9999, 7]],
  ramps: [{ s: 1566, len: 24, h: 4.4, w: 3.4, u: 0 }, { s: 1690, len: 26, h: 5.4, w: 3.6, u: 0 }, { s: 1812, len: 28, h: 6.6, w: 3.8, u: 0 }],
  humps: [[985, 9, .7], [1196, 10, .85]],
  open: s => GAPS.some(([a, b]) => s > a && s < b),
  parts: [
    { to: 730, blend: [700, 770], dust: [.8, .76, .68], da: .3, rate: 16, bob: 1.1, snd: 2, look: LOOK({ hs: C(.56, .64, .84), hg: C(.8, .69, .52), ex: .8, env: .6 }) },
    { to: 1522, blend: [1490, 1530], dust: [.78, .72, .62], da: .3, rate: 16, bob: 1, snd: 2, amb: .1, look: LOOK() },
    { to: 1846, blend: [1840, 1860], free: 1, dust: [.72, .62, .48], da: .12, rate: 6, bob: 1.2, snd: 3, amb: .16, look: LOOK({ hg: C(.7, .62, .48) }) },
    { free: 1, dust: [.86, .76, .58], da: .5, rate: 44, bob: .6, snd: 4, amb: .2, look: LOOK({ hg: C(.75, .66, .5) }) }],
  warm: [300, 700, 950, 1250, 1500, 1700, 1950],
};

export async function build(k, scene, tick) {
  const { T, add, tri, flat, ribbon, Pile, frameAt, card, blob, bill, time, an } = k;
  const G = [0, 1, 2, 3, 4, 5, 6].map(() => { const g = new THREE.Group(); scene.add(g); return g; }); // 0·5 마을 앞뒤, 1·6 해안 앞뒤, 2 해변 땅, 4 해변 것들, 3 늘 보임
  const VC = 400, CC = 1100, cut = (l, c) => [l.filter(e => e.s < c), l.filter(e => e.s >= c)], two = (gA, gB, c, f, s0, s1) => { f(gA, s0, Math.min(c, s1)); if (s1 > c) f(gB, c, s1); };
  const R = K.rnd(2026), rr = (a, b) => a + (b - a) * R(), FIN = K.FINISH, L = K.L, SEA = base(FIN) - 1.7;

  // ── 질감: 회벽, 밝은 돌, 밝은 모래, 나무판 ──
  const cv = (w, h, draw, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; return t; };
  const remap = (img, f, n = 512) => cv(n, n, (x) => { x.drawImage(img, 0, 0, n, n); const d = x.getImageData(0, 0, n, n), p = d.data; for (let i = 0; i < p.length; i += 4) { const o = f(p[i], p[i + 1], p[i + 2]); p[i] = o[0]; p[i + 1] = o[1]; p[i + 2] = o[2]; } x.putImageData(d, 0, 0); });
  const limeT = cv(512, 512, (x, w, h) => { x.fillStyle = '#e2d8c4'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1100; i++) { const px = R() * w, py = R() * h, r = 3 + R() * R() * 70, dk = R() < .55, a = .025 + R() * .07; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const X = px + ox, Y = py + oy; if (X + r < 0 || X - r > w || Y + r < 0 || Y - r > h) continue; const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, dk ? `rgba(110,98,80,${a})` : `rgba(250,246,234,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, 2 * r, 2 * r); } } for (let i = 0; i < 9000; i++) { x.fillStyle = R() < .5 ? 'rgba(90,80,65,.18)' : 'rgba(255,255,248,.2)'; x.fillRect(R() * w, R() * h, 1 + R() * 1.5, 1 + R() * 1.5); } });
  const cobT = remap(T.cobble_c.image, (r, g, b) => { const l = (r + g + b) / 3; return [l * 1.5 + 68, l * 1.44 + 59, l * 1.3 + 44]; });
  const sandT = remap(T.sand_c.image, (r, g, b) => { const l = (r + g + b) / 3; return [l * .85 + 118 + (r - l) * .35, l * .85 + 106 + (g - l) * .35, l * .8 + 86 + (b - l) * .35]; });
  const PL = 64, woodRows = []; for (let i = 0; i < 8; i++) { const l = rr(112, 150); woodRows.push({ c: [l, l * .89, l * .74], j: rr(40, 470) }); };
  const woodT = cv(512, 512, (x, w, h) => { woodRows.forEach((q, i) => { const y = i * PL; x.fillStyle = `rgb(${q.c.map(Math.round)})`; x.fillRect(0, y, w, PL); for (let k = 0; k < 46; k++) { const yy = y + 4 + R() * (PL - 8), dk = R() < .6; x.strokeStyle = dk ? `rgba(60,45,30,${.08 + R() * .14})` : `rgba(210,195,170,${.06 + R() * .1})`; x.lineWidth = .6 + R() * 1.4; x.beginPath(); x.moveTo(0, yy); for (let X = 0; X <= w; X += 32) x.lineTo(X, yy + Math.sin(X * .02 + k) * 1.5); x.stroke(); } x.fillStyle = 'rgba(35,25,18,.85)'; x.fillRect(0, y, w, 4); x.fillRect(q.j, y, 3, PL); for (const e of [q.j - 14, q.j + 16]) { x.fillStyle = 'rgba(40,35,30,.7)'; x.fillRect(e, y + 14, 3, 3); x.fillRect(e, y + PL - 16, 3, 3); } }); });
  const woodN = cv(512, 512, (x, w, h) => { x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const y = i * PL; x.fillStyle = 'rgb(128,60,215)'; x.fillRect(0, y + 4, w, 3); x.fillStyle = 'rgb(128,196,215)'; x.fillRect(0, y - 3, w, 3); } }, false);
  tick();

  // ── 재질 ──
  const wallM = tri({ c: limeT, n: T.stucco_n, k: .42, bump: .55, hue: .35, rough: .92 }), roofM = tri({ c: T.cobble_c, n: T.cobble_n, k: .9, bump: .8, hue: 0, rough: .8 });
  const rockM = tri({ c: T.rock_c, n: T.rock_n, k: .09, bump: 1.2, hue: .8 }), leafM = tri({ c: T.jungle_c, n: T.jungle_n, k: .55, bump: 1.4, hue: .3, rough: 1 });
  const road = flat({ c: cobT, n: T.cobble_n, rep: new THREE.Vector2(1 / 2.4, 1 / 2.4), bump: 1.1, rough: .82 }), sand = flat({ c: sandT, n: T.sand_n, rep: new THREE.Vector2(1 / 3, 1 / 3), bump: 1.1, rough: .95, env: .5 });
  const deck = flat({ c: woodT, n: woodN, rep: new THREE.Vector2(1 / 4, 1 / 1.2), bump: .9, rough: .8 }), woodDS = new THREE.MeshStandardMaterial({ map: woodT, vertexColors: true, roughness: .8, side: THREE.DoubleSide });
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, envMapIntensity: 1.1 }), iron = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .5 });
  const bark = new THREE.MeshStandardMaterial({ roughness: .95 }), bushM = card(T.bush), stoneM = k.rock;

  // ── 땅 모양: 왼쪽은 언덕, 오른쪽은 바다로 ──
  const cb = l => l.map(e => ({ ...e, s: Math.floor(e.s / 270) * 270 + 1 })), along = (g, geo, mat, l, o) => k.along(g, geo, mat, cb(l), o), bushes = (g, l, m) => k.bushes(g, cb(l), m), people = (g, l, m) => k.people(g, cb(l), m);
  // 띠를 한 덩어리로: 멀리까지 보이는 땅은 그리기 호출을 줄인다
  const strip = (g, mat, s0, s1, ds, M, f, o = {}) => { const t = new THREE.Group(); ribbon(t, mat, s0, s1, ds, M, f, o); const ms = t.children, q = new THREE.BufferGeometry(), a = ms[0].geometry.attributes; for (const n in a) q.setAttribute(n, a[n]); let n = 0; for (const m of ms) n += m.geometry.index.count; const I = new Uint32Array(n); n = 0; for (const m of ms) { I.set(m.geometry.index.array, n); n += m.geometry.index.count; } q.setIndex(new THREE.BufferAttribute(I, 1)); q.computeBoundingSphere(); return add(g, q, mat, o); };
  const wV = s => 1 - ss(ZZ.v1 - 25, ZZ.v1 + 25, s), wB = s => ss(ZZ.c1 - 10, ZZ.d0, s), wC = s => Math.max(0, 1 - wV(s) - wB(s));
  const Lh = (s, a) => {
    const b = base(s), n = fbm(s * .02, a * .04 + 3, 3), V = wV(s), B = wB(s), Cc = 1 - V - B; let y = 0;
    if (V > 0) y += V * (b + .12 + Math.max(0, a - 12) * .42 + n * 10 * ss(15, 70, a));
    if (Cc > 0) y += Cc * (b + 2.3 * ss(.95, 1.25, a) + 1.2 * ss(1.3, 4, a) + Math.min(a, 34) * .95 + Math.max(0, a - 34) * .45 + n * 7 * ss(3, 25, a) + ns(s * .17, a * .23) * .9 * ss(1.5, 6, a));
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

  // ── 바다: 코드로 그린 물결과 해 반짝임 ──
  const lk = def.parts[1].look, seaM = new THREE.ShaderMaterial({
    uniforms: { t: time, fc: fogU.c, fd: fogU.d, sd: { value: lk.dir.clone().normalize() }, sc: { value: lk.sun.clone() }, hor: { value: lk.hor.clone() }, sky: { value: lk.mid.clone() }, deep: { value: C(.008, .05, .085) }, tq: { value: C(.02, .13, .15) } },
    vertexShader: 'varying vec3 w;varying float d;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 p=viewMatrix*q;d=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader: `uniform float t,fd;uniform vec3 fc,sd,sc,hor,sky,deep,tq;varying vec3 w;varying float d;
vec2 wv(vec2 p,vec2 k,float f,float a,float s){float m=clamp(1.-f*d*.0032,0.,1.);return normalize(k)*a*f*cos(dot(p,normalize(k))*f+t*s)*m;}
void main(){vec2 p=w.xz;vec2 g=wv(p,vec2(1.,.3),.045,.55,.8)+wv(p,vec2(-.4,1.),.083,.3,1.1)+wv(p,vec2(.7,-.8),.19,.11,1.7)+wv(p,vec2(.2,.9),.41,.045,2.6)+wv(p,vec2(-.9,.15),.87,.02,3.8)+wv(p,vec2(.5,.6),1.83,.009,5.5)+wv(p,vec2(-.3,-.95),3.7,.0045,7.9);
vec3 n=normalize(vec3(-g.x,1.,-g.y));vec3 V=normalize(cameraPosition-w);float c=max(dot(n,V),0.);float F=.02+.98*pow(1.-c,5.);vec3 r=reflect(-V,n);r.y=abs(r.y);
vec3 sk=mix(hor,sky,smoothstep(.0,.4,r.y));vec3 L=normalize(sd);vec3 body=mix(deep,tq,clamp(.4+g.x*2.+g.y*1.5,0.,1.)*.6)*(.7+.5*max(dot(n,L),0.));
vec3 col=mix(body,sk*.92,F);float k=max(dot(r,L),0.);float near=exp(-d*.0012);col+=sc*(pow(k,mix(90.,700.,near))*mix(2.5,9.,near)+pow(k,12.)*.05);
float f=1.-exp(-fd*fd*d*d);gl_FragColor=vec4(mix(col,fc,f),1.);}`,
  });
  { const m = add(G[3], new THREE.PlaneGeometry(16000, 16000).rotateX(-Math.PI / 2), seaM, { rec: false }), c = pos(1300, 2600); m.position.set(c.x, SEA, c.z); m.updateMatrix(); m.renderOrder = -1; }
  // 물가 거품 띠(해변)
  const foamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: time, fc: fogU.c, fd: fogU.d }, vertexShader: 'varying vec2 u;varying float d;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform float t,fd;uniform vec3 fc;varying vec2 u;varying float d;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float x=u.x;float ph=fract(t*.09+n(vec2(u.y*.03,1.))*.7);float fr=mix(7.,-.6,ph);float br=n(vec2(u.y*.9,x*1.6+t*.3))*.6+n(vec2(u.y*2.7,x*4.))*.4;float a=exp(-pow((x-fr)*1.3,2.))*(1.-ph*.5)*smoothstep(.25,.6,br)+smoothstep(1.4,-.4,x)*.55*smoothstep(.3,.55,br)+smoothstep(2.6,.2,x)*.18;a*=smoothstep(-.9,-.3,x)*smoothstep(8.,5.,x);float f=1.-exp(-fd*fd*d*d);gl_FragColor=vec4(mix(vec3(.86,.9,.9),fc,f),clamp(a,0.,.85)*(1.-f));}' });
  strip(G[2], foamM, ZZ.c1 + 40, L, 2, 6, (s, j) => { const x = [-1, .5, 2, 3.5, 5.5, 8][j]; return [right(s) + ash(s) + x, SEA + .04, 1, 1, 1, x, s]; }, { rec: false });
  tick();

  // ── 먼 땅: 길에서 가장 가까운 자리로 높이를 정한 큰 판 ──
  {
    const N = 130, S = 7000, ctr = pos(1100, -900), g0 = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2), A = g0.attributes.position, uv = g0.attributes.uv, col = new Float32Array(A.count * 3), smp = [];
    for (let s = 0; s <= L; s += 6) { const p = pos(s, 0), a = K.head(s); smp.push([s, p.x, p.z, Math.cos(a), Math.sin(a)]); }
    for (let i = 0; i < A.count; i++) {
      const x = A.getX(i) + ctr.x, z = A.getZ(i) + ctr.z; let bd = 1e18, bi = 0; for (let j = 0; j < smp.length; j++) { const dx = x - smp[j][1], dz = z - smp[j][2], d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = j; } }
      const [s, px, pz, cr, sr] = smp[bi], dx = x - px, dz = z - pz, u = dx * cr + dz * sr, e = dx * sr - dz * cr, l = left(s), r = right(s); let y;
      if (u < l) { const a = l - u; y = Lh(s, a) - 6 * (1 - ss(82, 108, a)); } else if (u > r) { const a = u - r; y = Rh(s, a) - 6 * (1 - ss(118, 142, a)); } else y = base(s) - 9;
      if (bi === 0 && e < 0) y += -e * .32 + 4;
      A.setY(i, y - ctr.y); uv.setXY(i, x / 140, z / 140);
      const q = ns(x * .004, z * .004) * .5 + .5, w = .85 + fbm(x * .02, z * .02, 2) * .3, dry = ss(.35, .75, q);
      col.set(y < SEA + .5 ? [1.2, 1.05, .8] : [mix(.95, 1.7, dry) * w, mix(.7, .85, dry) * w, mix(.45, .55, dry) * w], i * 3);
    }
    g0.setAttribute('color', new THREE.BufferAttribute(col, 3)); g0.computeVertexNormals();
    const m = add(G[3], g0, new THREE.MeshStandardMaterial({ map: T.jungle_c, normalMap: T.jungle_n, normalScale: new THREE.Vector2(1.2, 1.2), vertexColors: true, roughness: 1, envMapIntensity: .4 }), { rec: false }); m.position.set(ctr.x, ctr.y, ctr.z); m.updateMatrix();
  }
  tick();
  // 먼 섬과 배
  { const isl = new THREE.MeshStandardMaterial({ color: C(.42, .4, .32), roughness: 1, envMapIntensity: .3 }); for (const [s, a, sx, sy, sz, sd] of [[1500, 2700, 700, 120, 380, 3], [700, 3300, 520, 160, 300, 9], [2300, 2300, 420, 70, 260, 13]]) { const m = add(G[3], blob(4, .32, sd), isl, { rec: false }), p = pos(s, a); m.position.set(p.x, SEA - sy * .35, p.z); m.scale.set(sx, sy, sz); m.rotation.y = s; m.updateMatrix(); } }
  { const p = new Pile(); for (let i = 0; i < 9; i++) { const s = rr(400, 2100), a = right(s) + rr(170, 1100), o = pos(s, a).setY(SEA - .15), h = rr(0, 6.3), X = v(Math.cos(h), 0, Math.sin(h)), Zd = v(-Math.sin(h), 0, Math.cos(h)), q = rr(.8, 1.4), F = { P: (x, y, z) => o.clone().addScaledVector(X, x * q).addScaledVector(Zd, z * q).add(v(0, y * q, 0)) }, hull = [.62, .62, .6];
    p.box(F, -3.2, 3.2, -.2, .9, -1.1, 1.1, hull); p.box(F, -2.6, 2.4, -.25, .15, -1.12, 1.12, [.05, .09, .16]); p.quad(F.P(3.2, .9, -1.1), F.P(4.4, .9, 0), F.P(4.4, .9, 0), F.P(3.2, .9, 1.1), hull); p.box(F, -1.8, .6, .9, 1.7, -.75, .75, [.58, .58, .56]);
    if (R() < .7) { p.tube(F.P(.8, .9, 0), F.P(.8, 9, 0), .06, .05, [.3, .3, .3], 4); const sl = [.68, .67, .62]; p.quad(F.P(.9, 1.6, 0), F.P(-2.8, 1.6, 0), F.P(.9, 8.6, 0), F.P(.9, 8.6, 0), sl); p.quad(F.P(-2.8, 1.6, 0), F.P(.9, 1.6, 0), F.P(.9, 8.6, 0), F.P(.9, 8.6, 0), sl); } }
    add(G[3], p.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide }), { rec: false }); }

  // ── 가까운 땅 띠 ──
  const LA = [.9, 1.3, 2, 3, 4.5, 6.5, 9, 12, 16, 21, 28, 37, 48, 62, 80, 100], RA = [.6, .9, 1.5, 2.5, 4, 6, 9, 13, 18, 25, 34, 46, 60, 78, 100, 124];
  const ltint = (s, a, y, y2) => { const st = Math.abs(y2 - y) / .6, g = ss(.25, .75, ns(s * .05, a * .07) * .5 + .5), B = wB(s), V = wV(s), rk = a < (V > .5 ? 12 : 2.2) ? 1 : ss(1.5, 2.5, st + ns(s * .3, a * .3) * 1.1); let c = [mix(.4, .72, g), mix(.42, .6, g), mix(.28, .36, g)]; c = c.map((x, i) => mix(x, [.98, .9, .76][i], rk)); return B > 0 ? c.map((x, i) => mix(x, [1.05, .98, .85][i], B)) : c; };
  const sides = (g, s0, s1, mat, near) => {
    strip(g, mat, s0, s1, 2, LA.length + 1, (s, j) => { const a = LA[Math.min(LA.length - 1, LA.length - j)], y = j === LA.length ? ground(s, left(s)) - .3 : Lh(s, a), c = ltint(s, a, y, Lh(s, a + .6)); return [left(s) - a, y, ...c]; });
    strip(g, mat, s0, s1, 2, RA.length, (s, j) => { const a = RA[j], y = Rh(s, a) - (near ? near(s, a) : 0), sea = ss(SEA + 2.5, SEA - .5, y), c = ltint(s, a, y, Rh(s, a + .6)).map((x, i) => mix(x, [.8, .72, .58][i], sea)); return [right(s) + a, y, ...c]; });
  };
  const dip = (s, a) => .32 * ss(ZZ.d0, ZZ.d0 + 4, s) * (1 - ss(ZZ.d1 - 4, ZZ.d1, s)) * (1 - ss(.3, 3, a));
  two(G[0], G[5], VC, (g, a, b) => sides(g, a, b, rockM), 0, 730); two(G[1], G[6], CC, (g, a, b) => sides(g, a, b, rockM), 730, 1480); tick();
  const sandSides = (g, s0, s1) => { strip(g, sand, s0, s1, 2, LA.length, (s, j) => { const a = LA[LA.length - 1 - j] - .65, y = Lh(s, a) - dip(s, a), q = .9 + ns(s * .07, a * .1) * .1; return [left(s) - a, y, q, q * .97, q * .93]; }); strip(g, sand, s0, s1, 2, RA.length, (s, j) => { const a = RA[j] - .35, y = Rh(s, a) - dip(s, a), w = ss(SEA + 1.2, SEA + .1, y), q = (.92 + ns(s * .07, a * .1) * .08) * mix(1, .72, w); return [right(s) + a, y, q, q * .96, q * .9]; }); };
  sandSides(G[2], 1480, L);
  // 길: 마을·해안은 밝은 돌, 해변은 나무판과 모래
  const lane = (s, j, M) => { const l = left(s) - .9, r = right(s) + .6, u = mix(l, r, j / (M - 1)), out = u < left(s) || u > right(s), e = ss(.8, 0, Math.min(u - l, r - u)) * .25, q = .97 + ns(s * .23, u * .4) * .06 - e; return [u, ground(s, clamp(u, left(s), right(s))) - (out ? .05 : 0), q, q * .95, q * .86]; };
  two(G[0], G[5], VC, (g, a, b) => ribbon(g, road, a, b, 1, 13, (s, j) => lane(s, j, 13)), 0, 730); two(G[1], G[6], CC, (g, a, b) => ribbon(g, road, a, b, 1, 13, (s, j) => { const o = lane(s, j, 13); return [o[0], o[1], o[2] * .96, o[3] * .95, o[4] * .92]; }), 730, ZZ.d0 + 6);
  strip(G[2], deck, ZZ.d0, ZZ.d1, 1, 11, (s, j) => { const u = mix(left(s) - .25, right(s) + .25, j / 10), q = .92 + ns(s * .4, 3) * .08; return [u, ground(s, u) - K.rampAt(s, u) + .03, q, q, q]; });
  strip(G[2], sand, ZZ.d1 - 6, L, 1, 11, (s, j) => { const u = mix(left(s) - .3, right(s) + .3, j / 10), q = .92 + ns(s * .1, u * .3) * .06; return [u, ground(s, u) - .01, q, q * .97, q * .93]; });
  for (const e of [-1, 1]) strip(G[2], woodDS, ZZ.d0 + 3, ZZ.d1, 2, 2, (s, j) => { const u = (e < 0 ? left(s) - .25 : right(s) + .25); return [u, j ? ground(s, u) + .03 : ground(s, u) - .45, .7, .62, .52]; });
  tick();

  // ── 마을 ──
  const ch = {}, at = s => ch[s / 200 | 0] ||= (w => ({ wall: new Pile(), wood: w, dark: w, iron: w, roof: new Pile() }))(new Pile());
  const TONES = [[1.0, .93, .79], [1.02, .87, .64], [.97, .94, .86], [1.0, .89, .8], [.98, .83, .6], [.95, .9, .8], [1.0, .92, .74]];
  const SHUT = [[.1, .22, .32], [.12, .25, .17], [.11, .27, .3], [.22, .3, .36], [.3, .2, .12], [.2, .28, .2], [.36, .14, .1]];
  const DK = [.035, .038, .045], IR = [.05, .05, .05], TERRA = [2.3, 1.0, .62], plants = [], trees = [];
  const fq = (p, F, x0, x1, y0, y1, z, col) => p.quad(F.P(x0, y0, z), F.P(x1, y0, z), F.P(x1, y1, z), F.P(x0, y1, z), col);
  const win = (c, F, x, wy, ww, wh, sh, f) => {
    fq(c.dark, F, x - ww / 2, x + ww / 2, wy, wy + wh, .012, DK); c.wall.box(F, x - ww / 2 - .14, x + ww / 2 + .14, wy - .13, wy, -.05, .13, F.trim);
    if (sh) { if (R() < .28) fq(c.wood, F, x - ww / 2, x + ww / 2, wy, wy + wh, .04, sh); else for (const d of [-1, 1]) fq(c.wood, F, Math.min(x + d * ww / 2, x + d * ww), Math.max(x + d * ww / 2, x + d * ww), wy, wy + wh, .05, sh); }
    if (R() < .18) plants.push({ s: F.s, p: F.P(x, wy + .25, .25), k: rr(.45, .7), q: R() < .5 ? 0 : 2 });
  };
  function house(s, side, W, fl, set) {
    const c = at(s), F = frameAt(s, (side < 0 ? left(s) : right(s)) + side * set, 0, side), H = fl * 3 + .45, D = rr(7, 10), w2 = W / 2, tone = TONES[R() * TONES.length | 0].map(x => x * rr(.94, 1.04)), sh = SHUT[R() * SHUT.length | 0], nB = Math.max(1, Math.round(W / 3.1)), bw = W / nB, door = R() * nB | 0, gy = x => -side * slope(s) * x;
    F.trim = tone.map(x => Math.min(.95, x * 1.07)); F.s = s;
    c.wall.box(F, -w2, w2, -6, H, -D, 0, tone); c.wall.box(F, -w2 - .08, w2 + .08, H - .02, H + .36, -D - .08, .1, F.trim);
    c.wall.box(F, -w2 - .02, w2 + .02, -2, Math.max(gy(-w2), gy(w2)) + .55, -D, .04, tone.map(x => x * .8)); // 아랫단
    for (let b = 0; b < nB; b++) { const x = -w2 + (b + .5) * bw, y0 = gy(x);
      for (let f = 0; f < fl; f++) {
        if (!f && b === door) { c.wood.box(F, x - .55, x + .55, y0 - .3, y0 + 2.2, -.12, -.02, R() < .5 ? sh : [.2, .13, .08]); c.wall.box(F, x - .78, x + .78, y0 + 2.2, y0 + 2.44, -.05, .09, F.trim); for (const d of [-1, 1]) if (R() < .6) { const px = x + d * rr(.85, 1.1); c.roof.box(F, px - .2, px + .2, y0 - .1, y0 + .42, .05, .45, TERRA); plants.push({ s, p: F.P(px, y0 + .75, .25), k: rr(.6, 1), q: R() < .5 ? 0 : 2 }); } continue; }
        const wy = f ? f * 3 + 1.05 : Math.max(1.05, y0 + 1); if (!f && wy > 2.4) continue;
        win(c, F, x, wy, .9, 1.3, f || R() < .3 ? sh : null, f);
        if (f && R() < .2) { const by = f * 3 + .85; c.wall.box(F, x - .9, x + .9, by, by + .16, 0, .85, F.trim); c.iron.box(F, x - .9, x + .9, by + .95, by + 1.01, .8, .85, IR); for (let px = x - .88; px <= x + .9; px += .22) fq(c.iron, F, px - .015, px + .015, by + .16, by + .95, .84, IR); for (const d of [-1, 1]) c.iron.box(F, x + d * .9 - .02, x + d * .9 + .02, by + .95, by + 1.01, .1, .85, IR); if (R() < .6) plants.push({ s, p: F.P(x + rr(-.5, .5), by + .5, .5), k: rr(.6, .9), q: R() < .5 ? 0 : 2 }); }
      } }
    for (const e of [-1, 1]) for (let f = 1; f < fl; f++) if (R() < .5) win({ ...c }, Object.assign({ P: (a, b, d) => F.P(e * w2 + e * d, b, -D * .4 - e * a), trim: F.trim, s }), 0, f * 3 + 1.1, .8, 1.2, null, 1);
    if (R() < .32) { const rh = rr(1.3, 2), y1 = H + .2, P = F.P, o = .35, rl = P(-w2 - o, y1 + rh, -D / 2), rq = P(w2 + o, y1 + rh, -D / 2), rc = TERRA.map(x => x * rr(.85, 1.08)); c.roof.quad(P(-w2 - o, y1, o), P(w2 + o, y1, o), rq, rl, rc); c.roof.quad(P(w2 + o, y1, -D - o), P(-w2 - o, y1, -D - o), rl, rq, rc); for (const x of [-w2, w2]) { const a = P(x, y1 - .1, 0), b = P(x, y1 - .1, -D), t = P(x, y1 + rh * .95, -D / 2); x < 0 ? c.wall.quad(b, a, t, t, tone) : c.wall.quad(a, b, t, t, tone); } }
    else if (R() < .5) { const x = rr(-w2 + 1, w2 - 1.5); c.wall.box(F, x, x + .7, H, H + 1.3, -D * .6, -D * .6 + .6, tone); }
    if (R() < .35) for (let i = 0; i < 2; i++) { const x = rr(-w2 + .5, w2 - .5); plants.push({ s, p: F.P(x, gy(x) + .7, .3), k: rr(1.1, 1.8), q: R() < .6 ? 0 : 2 }); }
  }
  const backHouse = (s, side, a, W, fl) => { // 뒤쪽 줄: 언덕 위·아래 집
    const c = at(s), y = (side < 0 ? Lh : Rh)(s, a) - base(s), F = frameAt(s, (side < 0 ? left(s) - a : right(s) + a), y, side), D = rr(7, 11), w2 = W / 2, H = fl * 3 + .4, tone = TONES[R() * TONES.length | 0].map(x => x * rr(.92, 1.03)); F.trim = tone; F.s = s;
    c.wall.box(F, -w2, w2, -7, H, -D, 0, tone); c.wall.box(F, -w2 - .06, w2 + .06, H, H + .32, -D - .06, .06, tone);
    for (let f = 0; f < fl; f++) for (let x = -w2 + 1.4; x < w2 - .8; x += rr(2.4, 3.6)) if (R() < .75) fq(c.dark, F, x - .4, x + .4, f * 3 + 1.1, f * 3 + 2.3, .02, DK);
    if (R() < .3) { const P = F.P, rh = rr(1.3, 2), rl = P(-w2 - .3, H + rh, -D / 2), rq = P(w2 + .3, H + rh, -D / 2); c.roof.quad(P(-w2 - .3, H, .3), P(w2 + .3, H, .3), rq, rl, TERRA); c.roof.quad(P(w2 + .3, H, -D - .3), P(-w2 - .3, H, -D - .3), rl, rq, TERRA); }
  };
  const ARCH = [205, 392, 570];
  const arch = s => { const c = at(s), F = frameAt(s, 0, ground(s, 0) - base(s), 1), l = left(s), r = right(s), t = [.84, .8, .72]; for (const [z0, z1] of [[-(r + 1.7), -(r + .65)], [.65 - l, 1.7 - l]]) { c.wall.box(F, -.7, .7, -3, 6.6, z0, z1, t); } c.wall.box(F, -.7, .7, 5.3, 6.6, -(r + 1.7), 1.7 - l, t); c.wall.box(F, -.78, .78, 6.6, 6.85, -(r + 1.8), 1.8 - l, t.map(x => x * 1.05)); for (const [z0, z1] of [[-(r + .65), -(r - .3)], [-(l + .3), .65 - l]]) c.wall.box(F, -.7, .7, 4.6, 5.3, z0, z1, t); };
  ARCH.forEach(arch);
  for (const side of [-1, 1]) for (let s = side < 0 ? 2 : 6; s < ZZ.v1 - 6;) {
    const W = rr(6.5, 12), m = s + W / 2;
    if (side < 0 && m > 610 && m < 676) { s = 676; continue; }
    house(m, side, W - .25, 1 + (R() * 3 | 0), .9 + (R() < .25 ? rr(.2, 1.2) : 0));
    s += W; const gap = side > 0 ? (R() < .42 ? rr(4, 11) : rr(0, .6)) : (R() < .2 ? rr(2, 5) : 0);
    if (gap > 3 && side > 0) { const gm = s + gap / 2, c = at(gm), F = frameAt(gm, right(gm) + .9, 0, 1), t = [.82, .78, .7]; c.wall.box(F, -gap / 2, gap / 2, -1.5, 1.05, -.5, 0, t); c.wall.box(F, -gap / 2 - .05, gap / 2 + .05, 1.05, 1.18, -.55, .05, t.map(x => x * 1.06)); for (let i = 0; i < gap / 2; i++) plants.push({ s: gm, p: pos(gm + rr(-gap / 2, gap / 2), right(gm) + rr(1.6, 6)).setY(base(gm) + rr(.3, 1)), k: rr(1, 2), q: R() < .5 ? 0 : 2 }); if (R() < .6) trees.push({ s: gm, u: right(gm) + rr(4, 9), t: R() < .55 ? 'c' : 'o' }); }
    s += gap;
  }
  for (const side of [-1, 1]) for (let s = 20; s < ZZ.v1 - 20; s += rr(9, 20)) { const a = side < 0 ? rr(12, 26) : rr(16, 46); if (side > 0 && R() < .35) { trees.push({ s, u: right(s) + a, t: R() < .4 ? 'c' : 'o' }); continue; } backHouse(s, side, a, rr(7, 12), 1 + (R() * 3 | 0)); if (side < 0 && R() < .5) backHouse(s + rr(-4, 4), -1, a + rr(12, 20), rr(7, 12), 1 + (R() * 2 | 0)); }
  { // 종탑과 성당
    const s = 643, c = at(s), F = frameAt(s, left(s) - 1.4, 0, -1), t = [.86, .82, .73], tr = [.9, .87, .8]; F.trim = tr; F.s = s;
    c.wall.box(F, -13, 13, -6, 10.5, -20, 0, t); c.wall.box(F, -13.2, 13.2, 10.5, 11, -20.2, .2, tr); c.wood.box(F, -1.1, 1.1, -.4, 3.4, -.12, -.02, [.22, .14, .08]); c.wall.box(F, -1.6, 1.6, 3.4, 3.8, -.1, .2, tr);
    for (const x of [-8, -4.5, 4.5, 8]) win(c, F, x, 5, .9, 2.4, null, 1);
    const P = F.P, rc = TERRA; c.roof.quad(P(-13.3, 10.9, .3), P(13.3, 10.9, .3), P(13.3, 14, -10), P(-13.3, 14, -10), rc); c.roof.quad(P(13.3, 10.9, -20.3), P(-13.3, 10.9, -20.3), P(-13.3, 14, -10), P(13.3, 14, -10), rc);
    c.wall.box(F, 13.5, 18.5, -6, 21, -6.5, -1.5, t); for (const y of [9, 15.4, 21]) c.wall.box(F, 13.3, 18.7, y, y + .35, -6.7, -1.3, tr);
    for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const o = F.P(16, 0, -4), X = F.P(17, 0, -4).sub(o), Zz = F.P(16, 0, -3).sub(o); const Q = { P: (a, b, d) => o.clone().addScaledVector(X, dx * (2.5 + d) + dz * a).addScaledVector(Zz, dz * (2.5 + d) - dx * a).add(v(0, b, 0)), trim: tr, s }; c.dark.box(Q, -.7, .7, 16.6, 19.6, -.6, .01, DK); c.wall.box(Q, -1, 1, 19.6, 20, -.05, .1, tr); }
    const dome = add(G[5], new THREE.SphereGeometry(2.6, 20, 8, 0, 6.2832, 0, 1.5708), new THREE.MeshStandardMaterial({ color: C(.2, .3, .44), roughness: .55 }), { cast: 1 }); dome.position.copy(F.P(16, 21.3, -4)); dome.updateMatrix();
    plants.push({ s, p: F.P(-3, .8, .3), k: 1.5, q: 0 }, { s, p: F.P(3, .8, .3), k: 1.5, q: 2 });
  }
  if (!def.cont) { // 출발 문 (이어 붙인 맵에서는 뺀다)
    const p = new Pile(), F = frameAt(16, 0, 0, 1), y = ground(16, 0) - base(16), W = right(16) + .9, band = [.07, .17, .36]; for (const e of [-1, 1]) p.box(F, -.3, .3, y - 1, y + 4.6, e * W - .3, e * W + .3, [.05, .055, .06]); p.box(F, -.36, .36, y + 4.1, y + 5.1, -W - .4, W + .4, band); for (let i = 0; i < 2 * W / .5; i++) for (let j = 0; j < 2; j++) p.box(F, -.4, .4, y + 4.15 + j * .45, y + 4.6 + j * .45, -W + i * .5, -W + i * .5 + .5, (i + j) % 2 ? [.76, .76, .74] : [.04, .04, .045]);
    add(G[0], p.geo(), paint, { cast: 1 });
  }
  for (const q in ch) for (const [n, m] of [['wall', wallM], ['wood', paint], ['roof', roofM]]) if (ch[q][n].p.length) add(q * 200 < VC ? G[0] : G[5], ch[q][n].geo(), m, { cast: n === 'wall' || n === 'roof' ? 1 : 0 });
  tick();

  // ── 나무: 사이프러스, 올리브, 우산소나무 ──
  const crown = blob(2, .3, 5), trunk = new THREE.CylinderGeometry(.12, .2, 1, 6).translate(0, .5, 0);
  const tlist = [[], []], treeAt = (g, s, u, t, y0) => { const p = pos(s, u).setY(y0); if (t === 'c') { const h = rr(7, 11); tlist[0].push({ s, p: p.clone().setY(y0 + h * .48), k: 1, sx: rr(.9, 1.2), sy: h * .5, sz: rr(.9, 1.2), ry: rr(0, 6), c: [.32, .38, .26].map(x => x * rr(.85, 1.1)) }); tlist[1].push({ s, p, sx: 1, sy: 1.2, sz: 1, c: [.3, .24, .18] }); } else if (t === 'o') { const q = rr(1.6, 2.4); tlist[1].push({ s, p, sx: 1.5, sy: q * 1.2, sz: 1.5, rz: rr(-.15, .15), c: [.32, .28, .22] }); for (let i = 0; i < 3; i++) tlist[0].push({ s, p: p.clone().add(v(rr(-1, 1), q * 1.3 + rr(0, .8), rr(-1, 1))), sx: rr(1.4, 2), sy: rr(.9, 1.2), sz: rr(1.4, 2), ry: rr(0, 6), c: [.62, .68, .55].map(x => x * rr(.85, 1.08)) }); } else { const h = rr(8, 12), lean = rr(-.18, .18); tlist[1].push({ s, p, sx: 1.6, sy: h, sz: 1.6, rz: lean, c: [.35, .25, .18] }); const top = p.clone().add(v(-Math.sin(lean) * h, h, 0)); for (let i = 0; i < 3; i++) tlist[0].push({ s, p: top.clone().add(v(rr(-2, 2), rr(-.3, .5), rr(-2, 2))), sx: rr(3, 4.2), sy: rr(1, 1.4), sz: rr(3, 4.2), ry: rr(0, 6), c: [.36, .42, .26].map(x => x * rr(.9, 1.1)) }); } };
  const flushTrees = (g, g2, c = 1e9) => { const a = cut(tlist[0], c), b = cut(tlist[1], c); along(g, crown, leafM, a[0], { cast: 1 }); along(g, trunk, bark, b[0], { cast: 1 }); if (g2) { along(g2, crown, leafM, a[1], { cast: 1 }); along(g2, trunk, bark, b[1], { cast: 1 }); } tlist[0] = []; tlist[1] = []; };
  for (const t of trees) treeAt(G[0], t.s, t.u, t.t, Rh(t.s, t.u - right(t.s)));
  flushTrees(G[0], G[5], VC);
  const plist = plants.map(e => ({ ...e, ry: rr(0, 6), c: [.5, .58, .36].map(x => x * rr(.8, 1.1)) })), pc = cut(plist, VC); bushes(G[0], pc[0], bushM); bushes(G[5], pc[1], bushM);
  { const bl = []; for (let i = 0; i < 260; i++) { const s = rr(10, 735), e = R() < .45 ? -1 : 1, a = e < 0 ? rr(10, 60) : rr(12, 110), u = e < 0 ? left(s) - a : right(s) + a, y = (e < 0 ? Lh : Rh)(s, a), q = rr(1.2, 3); bl.push({ s, p: pos(s, u).setY(y + q * .3), ry: rr(0, 6), k: q, q: R() * 3 | 0, c: [.48, .54, .34].map(x => x * rr(.8, 1.1)) }); } const bc = cut(bl, VC); bushes(G[0], bc[0], bushM); bushes(G[5], bc[1], bushM); }
  tick();

  // ── 해안 돌길: 낮은 돌담, 바위 비탈, 낭떠러지 ──
  const wallStone = tri({ c: T.rock_c, n: T.rock_n, k: .5, bump: 1, hue: .5 });
  const inGap = s => GAPS.some(([a, b]) => s > a - 1.2 && s < b + 1.2);
  two(G[1], G[6], CC, (g, a, b) => ribbon(g, wallStone, a, b, 1, 6, (s, j) => { const h = inGap(s) ? -.05 : .82 + (Math.floor(s / 3.3) % 2 ? 0 : .05) + ns(s * .7, 2) * .04, q = [[0, -.3], [0, h], [-.06, h], [-.06, h + .12], [.55, h + .12], [.55, -6]][j], c = .9 + ns(s * .3, j) * .1; return [right(s) + .3 + q[0], ground(s, right(s)) + q[1] * ss(ZZ.c1 + 50, ZZ.c1 + 20, s), 1.28 * c, 1.2 * c, 1.02 * c]; }), ZZ.v1 - 15, ZZ.c1 + 50);
  { const st = [[], []], bl = [], foam = [], s0 = ZZ.v1 + 10, s1 = ZZ.c1 + 40, stones = [blob(2, .4, 3), blob(2, .42, 11)];
    for (let i = 0; i < 90; i++) { const s = rr(s0, s1), a = toe(s) + rr(-6, 10), u = right(s) + a, q = rr(1.5, 6); st[i % 2].push({ s, p: pos(s, u).setY(SEA - q * .3), ry: rr(0, 6), k: q, sy: q * rr(.5, .9), c: [.72, .68, .6] }); if (i % 2) { const f = [pos(s, u + rr(-1, 1)).setY(SEA + rr(.2, .7)), rr(2.5, 5.5), rr(.25, .5)]; f.s = s; foam.push(f); } }
    for (let i = 0; i < 80; i++) { const s = rr(s0, s1), a = rr(1.2, 24), q = rr(.4, 1.4); st[i % 2].push({ s, p: pos(s, left(s) - a).setY(Lh(s, a) + q * .1), ry: rr(0, 6), rx: rr(-.4, .4), k: q, sy: q * rr(.6, 1), c: [.62, .58, .5] }); }
    st.forEach((l, i) => { const [a, b] = cut(l, CC); along(G[1], stones[i], stoneM, a, { cast: 1, rec: 1 }); along(G[6], stones[i], stoneM, b, { cast: 1, rec: 1 }); });
    bill(G[1], foam.filter(e => e.s < CC), 0, [.9, .93, .94]); bill(G[6], foam.filter(e => e.s >= CC), 0, [.9, .93, .94]);
    for (let i = 0; i < 1000; i++) { const s = rr(s0 - 20, s1), e = R() < .82, a = e ? rr(1.5, 75) * rr(.3, 1) : rr(1.3, 3.5), u = e ? left(s) - a : right(s) + a, y = e ? Lh(s, a) : Rh(s, a), q = e ? rr(.9, 3) : rr(.5, 1.3); if (!e && inGap(s)) continue; bl.push({ s, p: pos(s, u).setY(y + q * .3), ry: rr(0, 6), k: q, q: R() * 3 | 0, c: [.5, .55, .34].map(x => x * rr(.75, 1.1)) }); }
    { const [a, b] = cut(bl, CC); bushes(G[1], a, bushM); bushes(G[6], b, bushM); }
    for (let i = 0; i < 46; i++) { const s = rr(s0, s1 - 30), a = rr(4, 60) * rr(.4, 1); treeAt(G[1], s, left(s) - a, R() < .45 ? 'c' : R() < .5 ? 'p' : 'o', Lh(s, a) - .3); } flushTrees(G[1], G[6], CC);
    // 열린 곳 양 끝 돌기둥
    const bp = [new Pile(), new Pile()]; for (const [a, b] of GAPS) for (const s of [a - 1.4, b + 1.4]) bp[s < CC ? 0 : 1].box(frameAt(s, right(s) + .58, ground(s, right(s)) - base(s), 1), -.3, .3, -.3, 1.25, -.3, .3, [1.2, 1.12, .95]); add(G[1], bp[0].geo(), wallStone, { cast: 1 }); add(G[6], bp[1].geo(), wallStone, { cast: 1 });
  }
  tick();

  // ── 해변: 나무판 데크, 점프대, 모래, 결승 ──
  for (const r of K.RAMPS) { // 나무 점프대
    const m = 10; ribbon(G[2], deck, r.s - r.len, r.s, .5, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, c = Math.abs(q) > .9 ? .7 : 1; return [u * .998, ground(s, r.u + q * r.w * .996) + .03, c, c * .97, c * .94]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(G[2], woodDS, r.s - r.len, r.s, .5, 2, (s, j) => { const u = r.u + sd * r.w; return [u, j ? ground(s, r.u + sd * r.w * .996) + .03 : ground(s, u * 1.02) - .4, .66, .58, .48]; }, { cast: 1 });
    const p = new Pile(), y0 = ground(r.s + .2, r.u) - .45, y1 = ground(r.s, r.u * .996) + .03, q = (u, y) => pos(r.s, u).setY(y); for (let i = 0; i < 6; i++) { const a = r.u - r.w + i / 3 * r.w, b = a + r.w / 3; p.quad(q(b, y0), q(a, y0), q(a, y1), q(b, y1), [.5, .44, .36]); }
    for (let s = r.s - r.len + 3; s <= r.s; s += 4) for (const e of [-1, .99]) { const u = r.u + e * (r.w - .15); p.tube(pos(s, u).setY(ground(s, u * 1.02) - .3), pos(s, u).setY(ground(s, r.u + e * r.w * .996)), .1, .1, [.42, .35, .27], 5); }
    add(G[2], p.geo(), woodDS, { cast: 1 });
  }
  { // 데크 난간 기둥과 밧줄
    const p = new Pile(); for (let s = ZZ.d0 + 4; s < ZZ.d1 - 2; s += 3.2) { if (K.RAMPS.some(r => s > r.s - r.len - 4 && s < r.s + 6)) continue; for (const e of [-1, 1]) { const u = e < 0 ? left(s) - .55 : right(s) + .55, b = ground(s, u) - K.rampAt(s, u); p.tube(pos(s, u).setY(b - .6), pos(s, u).setY(b + .95), .07, .07, [.5, .42, .32], 5); const s2 = s + 3.2; if (!K.RAMPS.some(r => s2 > r.s - r.len - 4 && s2 < r.s + 6) && s2 < ZZ.d1 - 2) { const u2 = e < 0 ? left(s2) - .55 : right(s2) + .55; p.tube(pos(s, u).setY(b + .8), pos(s2, u2).setY(ground(s2, u2) + .74), .025, .025, [.55, .48, .36], 4); } } }
    add(G[4], p.geo(), paint, { cast: 1 });
  }
  { // 결승 문, 울타리, 관중
    const p = new Pile(), F = frameAt(FIN, 0, 0, 1), y = ground(FIN, 0) - base(FIN), W = right(FIN) + 1.1, band = [.07, .17, .36]; for (const e of [-1, 1]) p.box(F, -.3, .3, y - 1, y + 5, e * W - .3, e * W + .3, [.05, .055, .06]); p.box(F, -.38, .38, y + 4.3, y + 5.4, -W - .45, W + .45, band); for (let i = 0; i < 2 * W / .5; i++) for (let j = 0; j < 2; j++) p.box(F, -.42, .42, y + 4.35 + j * .5, y + 4.85 + j * .5, -W + i * .5, -W + i * .5 + .5, (i + j) % 2 ? [.76, .76, .74] : [.04, .04, .045]);
    for (let s = FIN - 50; s < FIN + 70; s += 2) for (const e of [-1, 1]) { const u = (e < 0 ? left(s) : right(s)) + e * .55; p.box(frameAt(s + 1, u, ground(s, u) - base(s), e), -1, 1, 0, 1, -.05, 0, (s / 2 | 0) % 3 ? [.7, .7, .68] : band); }
    for (let s = FIN - 40; s < FIN + 60; s += 10) for (const e of [-1, 1]) { const u = (e < 0 ? left(s) : right(s)) + e * 1.6, b = ground(s, u); p.tube(pos(s, u).setY(b - .3), pos(s, u).setY(b + 6), .05, .04, [.2, .2, .2], 5); const fc = [[.6, .12, .08], [.08, .2, .4], [.75, .6, .2]][(s / 10 | 0) % 3]; p.quad(pos(s, u).setY(b + 6), pos(s - 1.4, u).setY(b + 5.9), pos(s - 1.3, u).setY(b + 3.6), pos(s, u).setY(b + 3.4), fc); p.quad(pos(s - 1.4, u).setY(b + 5.9), pos(s, u).setY(b + 6), pos(s, u).setY(b + 3.4), pos(s - 1.3, u).setY(b + 3.6), fc); }
    add(G[4], p.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide }), { cast: 1 });
    const crowd = []; for (let i = 0; i < 300; i++) { const s = rr(FIN - 48, FIN + 66), e = R() < .5 ? -1 : 1, a = rr(1.1, 4.5), u = (e < 0 ? left(s) - a : right(s) + a), kk = rr(.95, 1.1), y = (e < 0 ? Lh(s, a) : Rh(s, a)); crowd.push({ s, p: pos(s, u).setY(y + .72 * kk), ry: -K.head(s) - e * 1.1, k: kk, i: R() * 16 | 0 }); }
    people(G[4], crowd, card(T.crowd));
  }
  { // 파라솔과 선베드, 모래 언덕 풀, 소나무
    const um = [], po = [], lp = new Pile(), cone = new THREE.ConeGeometry(1.35, .5, 12, 1, true).translate(0, .25, 0), pole = new THREE.CylinderGeometry(.03, .03, 2.3, 5).translate(0, 1.15, 0), UC = [[.72, .66, .52], [.16, .34, .4], [.55, .22, .15], [.78, .74, .6], [.2, .3, .22]];
    for (let s = 1870; s < L - 4; s += rr(5, 9)) for (let n = 0; n < 2; n++) { const a = rr(9, ash(s) - 7), u = right(s) + a, y = Rh(s, a); if (s > FIN - 60 && s < FIN + 72 && a < 8) continue; const p = pos(s, u).setY(y); po.push({ s, p }); um.push({ s, p: p.clone().setY(y + 2.05), ry: rr(0, 6), rx: rr(-.08, .08), c: UC[R() * UC.length | 0] }); const F = frameAt(s + 1.6, u + rr(-.5, .5), y - base(s), 1); lp.box(F, -1, 1, .25, .38, -.35, .35, [.75, .72, .66]); lp.box(F, .7, 1.05, .38, .9, -.35, .35, [.75, .72, .66]); }
    along(G[4], cone, new THREE.MeshStandardMaterial({ roughness: .85, side: THREE.DoubleSide }), um, { cast: 1 }); along(G[4], pole, iron, po.map(e => ({ ...e, c: [.6, .6, .6] }))); add(G[4], lp.geo(), paint, { cast: 1 });
    const gr = []; for (let i = 0; i < 380; i++) { const s = rr(1460, L), a = rr(1.5, 60) * rr(.4, 1), u = left(s) - a, q = rr(.7, 1.6); gr.push({ s, p: pos(s, u).setY(Lh(s, a) - dip(s, a) + q * .3), ry: rr(0, 6), k: q, q: R() < .7 ? 3 : 1, c: [.82, .78, .5].map(x => x * rr(.75, 1.1)) }); } bushes(G[4], gr, bushM);
    for (let i = 0; i < 28; i++) { const s = rr(1470, L), a = rr(14, 70); treeAt(G[4], s, left(s) - a, R() < .7 ? 'p' : 'c', Lh(s, a) - .3); } flushTrees(G[4]);
  }
  tick();
  return { vis: [[G[0], -1e9, 470], [G[5], -1e9, 830], [G[1], 560, 1180], [G[6], 880, 1600], [G[2], 1080, 1e9], [G[3], -1e9, 1e9], [G[4], 1330, 1e9]] };
}
