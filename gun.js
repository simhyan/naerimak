// 총: 외부 모형 없이 식으로만 빚은 자동 권총. 총구는 +z, 오른쪽은 -x, 손바닥 가운데가 원점.
// 단면(둥근 네모)을 길이 방향으로 이어 붙이고, 홈과 창은 단면을 안으로 밀어 넣어 진짜로 판다.
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
const S = 1.22, BORE = .083, v = (x, y, z) => new THREE.Vector3(x, y, z), { min, max, abs, sin, cos, PI, hypot } = Math, clamp = (x, a, b) => min(b, max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const MUZZLE = v(0, BORE, .236).multiplyScalar(S), PORT = v(-.016, .095, .046).multiplyScalar(S);

// ── 빚는 연장 ──
const paint = (g, c, m, r, k = 0) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, C = new THREE.Color(c), a = new Float32Array(n * 3), b = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a.set([C.r, C.g, C.b], i * 3); b.set([m, r, k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('mrk', new THREE.BufferAttribute(b, 3)); g.deleteAttribute('uv'); return g; };
function sweep(rows, crease = .55) { // rows: 같은 개수의 점으로 된 고리들
  const P = [], n = rows[0].length, tri = (a, b, c) => P.push(...a, ...b, ...c), mid = r => r.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n, a[2] + p[2] / n], [0, 0, 0]);
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, A = rows[j], B = rows[j + 1]; tri(A[i], A[k], B[k]); tri(A[i], B[k], B[i]); }
  const A = rows[0], B = rows[rows.length - 1], a = mid(A), b = mid(B); for (let i = 0; i < n; i++) { const k = (i + 1) % n; tri(a, A[k], A[i]); tri(b, B[i], B[k]); }
  let vol = 0; for (let i = 0; i < P.length; i += 9) vol += P[i] * (P[i + 4] * P[i + 8] - P[i + 5] * P[i + 7]) - P[i + 1] * (P[i + 3] * P[i + 8] - P[i + 5] * P[i + 6]) + P[i + 2] * (P[i + 3] * P[i + 7] - P[i + 4] * P[i + 6]);
  if (vol < 0) for (let i = 0; i < P.length; i += 9) for (let k = 0; k < 3; k++) [P[i + 3 + k], P[i + 6 + k]] = [P[i + 6 + k], P[i + 3 + k]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return toCreasedNormals(g, crease);
}
function rrect(w, y0, y1, rt, rb, q = 5, m = 4) { // 둥근 네모 단면 [x, y] (w: 반 너비)
  const L = [], arc = (cx, cy, r, a) => { for (let i = 0; i <= q; i++) { const t = a + i / q * PI / 2; L.push([cx + r * cos(t), cy + r * sin(t)]); } }, mid = (x0, a, x1, b) => { for (let i = 1; i < m; i++) L.push([x0 + (x1 - x0) * i / m, a + (b - a) * i / m]); };
  arc(w - rt, y1 - rt, rt, 0); mid(w - rt, y1, rt - w, y1); arc(rt - w, y1 - rt, rt, PI / 2); mid(-w, y1 - rt, -w, y0 + rb); arc(rb - w, y0 + rb, rb, PI); mid(rb - w, y0, w - rb, y0); arc(w - rb, y0 + rb, rb, PI * 1.5); mid(w, y0 + rb, w, y1 - rt); return L;
}
const at = (L, z, f) => L.map(([x, y]) => { const [a, b, c = 0] = f ? f(x, y) : [x, y]; return [a, b, z + c]; });
const inset = (L, k) => { const cy = (max(...L.map(p => p[1])) + min(...L.map(p => p[1]))) / 2, h = max(...L.map(p => p[1])) - cy, w = max(...L.map(p => p[0])); return L.map(([x, y]) => [x * (1 - k / w), cy + (y - cy) * (1 - k / h)]); };
const rod = (r, z0, z1, x = 0, y = BORE, n = 24) => new THREE.CylinderGeometry(r, r, z1 - z0, n).rotateX(PI / 2).translate(x, y, (z0 + z1) / 2), pin = (r, x, y, z, d = .003) => new THREE.CylinderGeometry(r, r, d, 16).rotateZ(PI / 2).translate(x, y, z);
function plate(pts, w, bevel, hole, x = 0, smooth = true) { // 옆모습 [z, y]를 두께 w로. 모서리는 세 번 깎아 둥글게
  const mk = (P, T) => { const s = new T(), V = P.map(p => new THREE.Vector2(-p[0], p[1])); if (smooth) { const c = new THREE.CatmullRomCurve3(V.map(q => v(q.x, q.y, 0)), true, 'catmullrom', .35).getPoints(P.length * 5); c.forEach((q, i) => i ? s.lineTo(q.x, q.y) : s.moveTo(q.x, q.y)); } else V.forEach((q, i) => i ? s.lineTo(q.x, q.y) : s.moveTo(q.x, q.y)); s.closePath(); return s; };
  const s = mk(pts, THREE.Shape); if (hole) s.holes.push(mk(hole, THREE.Path)); const d = max(.0002, w * 2 - bevel * 2), g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -d / 2).rotateY(PI / 2).translate(x, 0, 0); g.deleteAttribute('uv'); return toCreasedNormals(g, .55);
}
const METAL = '#737a83', POLY = '#1d1f22', BRONZE = '#c08a4a', DARK = '#0c0d0f', STEEL = '#8d949b';

function slideGeo() {
  const W = .0178, Y0 = .0625, Y1 = .1005, B = rrect(W, Y0, Y1, .0062, .0012), T = [], add = (z, o = {}) => T.push([z, o]), step = (z, a, b) => { add(z - .00025, a); add(z + .00025, b); };
  add(-.0775, { k: .0022 }); add(-.0768, { k: .0009 }); add(-.0752); // 뒤끝 모따기
  for (let i = 0; i < 8; i++) { const z = -.0655 + i * .0058; step(z, { l: 1 }, { l: 1, d: .0014 }); step(z + .0029, { l: 1, d: .0014 }, { l: 1 }); }
  step(.0185, {}, { p: 1 }); add(.045, { p: 1 }); step(.0735, { p: 1 }, {}); step(.092, {}, { w: 1 }); step(.119, { w: 1 }, {});
  for (let i = 0; i < 6; i++) { const z = .1335 + i * .0058; step(z, { l: 1 }, { l: 1, d: .0014 }); step(z + .0029, { l: 1, d: .0014 }, { l: 1 }); }
  add(.178); add(.1835, { k: .0011 }); add(.1862, { k: .0032 });
  return sweep(T.map(([z, o]) => at(o.k ? inset(B, o.k) : B, z, (x, y) => {
    const top = ss(.094, .0985, y); let c = o.l ? (y - .081) * .42 : 0, a = x, b = y; if (o.d) a -= Math.sign(x) * o.d * ss(.0005, .004, y - Y0) * (1 - top) * (abs(x) > W * .8 ? 1 : 0); // 비스듬한 손잡이 홈
    if (o.p && x < .0045 && y > .0805) { a = max(x, -.0108); b = min(y, .0868); } // 탄피 나가는 창
    if (o.w && abs(x) > W * .55 && y > .0745 && y < .0975) a = Math.sign(x) * .0082; // 앞쪽 창
    if (abs(x) > W * .97 && y < .0725) a *= .955; return [a, b, c]; })), .5);
}
function compGeo() { // 총구 앞 제퇴기: 위로 가스가 빠지는 창 둘
  const B = rrect(.0165, .0655, .0985, .0058, .004), T = [], add = (z, o = {}) => T.push([z, o]), step = (z, a, b) => { add(z - .0002, a); add(z + .0002, b); };
  add(.1885, { k: .0016 }); add(.1902); for (const z of [.1965, .2115]) { step(z, {}, { p: 1 }); step(z + .0092, { p: 1 }, {}); } add(.2305); add(.2335, { k: .0012 }); add(.2352, { k: .0036 });
  return sweep(T.map(([z, o]) => at(o.k ? inset(B, o.k) : B, z, (x, y) => o.p && y > .0885 && abs(x) < .0128 ? [x * .9, .0895] : o.p && y > .0885 ? [x, min(y, .0945)] : [x, y])), .5);
}
function gripGeo() { // 손잡이: 뒤가 손바닥에 맞게 부르고 앞에는 손가락 자리
  const R = [], n = 44; for (let j = 0; j <= 30; j++) { const t = j / 30, y = .064 - t * .132, c = -.010 + y * .34, palm = .0045 * sin(clamp((t - .12) / .7, 0, 1) * PI), dent = .0011 * cos((y + .012) * 2 * PI / .0225) * ss(.2, .32, t) * (1 - ss(.86, .95, t)), fl = .003 * ss(.9, 1, t), W = .0148 + .0012 * sin(t * PI) + fl; const row = [];
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, s = sin(a), q = cos(a), e = .62; const x = Math.sign(q) * abs(q) ** e * W, zz = Math.sign(s) * abs(s) ** e; row.push([x, y - zz * .006, c + (zz > 0 ? zz * (.0262 + dent + fl) : zz * (.0262 + palm + fl + .008 * (1 - ss(0, .14, t))))]); } R.push(row); }
  return sweep(R, .7);
}
function magGeo() { const R = [], n = 28; for (const [y, k] of [[-.062, 0], [-.120, 0], [-.1204, -.0016], [-.1230, -.0016], [-.1234, .0028], [-.1360, .0028], [-.1390, .0008]]) { const c = -.010 + y * .34 + .0008 * ((y + .062) / .03) ** 2; R.push(Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, s = sin(a), q = cos(a); return [Math.sign(q) * abs(q) ** .4 * (.0118 + k), y - Math.sign(s) * abs(s) ** .4 * .006, c + Math.sign(s) * abs(s) ** .4 * (.0205 + k)]; })); } return sweep(R, .5); }

export function makeGun() {
  const A = [], B = [], F = (g, c, m, r, k) => A.push(paint(g, c, m, r, k)), G = (g, c, m, r, k) => B.push(paint(g, c, m, r, k));
  // 몸통(움직이지 않는 쪽)
  F(gripGeo(), POLY, 0, .74, 1); F(magGeo(), '#5a6067', .8, .4);
  F(plate([[-.082, .0595], [-.074, .0632], [.02, .0632], [.166, .0632], [.1715, .058], [.169, .0465], [.158, .0425], [.088, .0425], [.074, .0405], [.03, .0385], [-.012, .032], [-.046, .036], [-.066, .052]], .0152, .0028), POLY, 0, .6, .35);
  F(plate([[.006, .043], [.012, .006], [.024, -.0035], [.052, -.0045], [.070, .001], [.080, .014], [.084, .043]], .0062, .0022, [[.0165, .038], [.0205, .0125], [.029, .0035], [.052, .0025], [.064, .0065], [.0725, .0175], [.0755, .038]]), POLY, 0, .6);
  F(plate([[.036, .043], [.0465, .043], [.0455, .031], [.0465, .021], [.0515, .0125], [.0485, .0105], [.041, .018], [.0375, .029]], .0036, .0014), BRONZE, 1, .3); // 방아쇠
  for (let i = 0; i < 4; i++) F(new THREE.BoxGeometry(.0225, .0032, .0052).translate(0, .0418, .098 + i * .0098), DARK, 0, .7); // 아래 레일
  F(sweep([.094, .0955, .150, .1515, .160, .1625].map((z, i) => at(inset(rrect(.0118, .0150, .0415, .0045, .0075), [.002, 0, 0, -.0014, -.0014, .0006][i]), z))), '#4a4f56', .75, .45); F(rod(.0082, .162, .1632, 0, .0275), '#dfe9f2', .1, .08); F(rod(.0098, .1605, .1629, 0, .0275), DARK, .4, .5); // 앞 등
  for (const s of [-1, 1]) { F(plate([[-.004, .0605], [.026, .0605], [.030, .0565], [.024, .054], [.000, .0555]], .0011, .0005, null, s * .0158), '#33373c', .85, .4); F(pin(.0034, s * .0155, .0505, .060), '#33373c', .85, .4); F(pin(.0024, s * .0155, .0490, -.030), STEEL, .9, .35); F(pin(.0024, s * .0155, .0475, .020), STEEL, .9, .35); }
  F(pin(.0052, .0155, .0375, .0035, .005), '#33373c', .8, .45); // 탄창 단추
  F(rod(.0098, .06, .189), BRONZE, 1, .27); F(rod(.0092, .187, .1905), BRONZE, 1, .27); F(sweep([[.0195, .0008], [.0202, 0], [.0718, 0], [.0725, .0008]].map(([z, k]) => at(inset(rrect(.0098, .0745, .0972, .003, .003), k), z))), BRONZE, 1, .26); // 약실과 총열
  F(compGeo(), '#5d636b', .82, .42, .6); F(rod(.0088, .2342, .23535), BRONZE, 1, .3); F(rod(.0062, .2347, .2358), '#020203', 0, 1);
  // 슬라이드(쏠 때 뒤로 가는 쪽)
  G(slideGeo(), METAL, .82, .4, .6); G(sweep([[-.0779, .0012], [-.0786, 0], [-.0779 + .002, 0]].map(([z, k]) => at(inset(rrect(.0112, .067, .0905, .003, .003), k), z))), '#1a1c1f', .8, .45); G(pin(.0001, 0, .08, 0), DARK, 0, 1);
  G(plate([[-.058, .1000], [-.056, .1062], [-.046, .1085], [-.020, .1085], [-.012, .1062], [-.010, .1000]], .0172, .0016), '#1b1d20', .7, .48); // 조준기 받침
  { const o = rrect(.0176, .1035, .1385, .0078, .003, 6), h = inset(rrect(.0176, .1035, .1385, .0078, .003, 6), .0034), f = (L, T) => { const s = new T(); L.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; }, s = f(o, THREE.Shape); s.holes.push(f(h, THREE.Path)); const g = new THREE.ExtrudeGeometry(s, { depth: .0085, bevelEnabled: true, bevelThickness: .0012, bevelSize: .0011, bevelOffset: -.0011, bevelSegments: 3, curveSegments: 4 }).translate(0, 0, -.0275); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + (p.getY(i) - .1035) * -.12); g.deleteAttribute('uv'); G(toCreasedNormals(g, .5), '#1b1d20', .75, .42, .5); }
  for (const s of [-1, 1]) { G(plate([[-.056, .1055], [-.050, .1115], [-.034, .1205], [-.026, .1230], [-.022, .1055]], .0014, .0006, null, s * .0156), '#1b1d20', .75, .45); G(pin(.0036, s * .0180, .1105, -.043, .0024), '#33373c', .8, .4); }
  G(plate([[-.0735, .0995], [-.0725, .1055], [-.0665, .1055], [-.0635, .0995]], .0105, .0008), '#16181a', .6, .5); G(plate([[.168, .0995], [.1695, .1062], [.1735, .1062], [.177, .0995]], .0022, .0006), '#16181a', .6, .5);
  const fr = mergeGeometries(A).scale(S, S, S), sl = mergeGeometries(B).scale(S, S, S); for (const g of [fr, sl]) shade(g); return { frame: fr, slide: sl, glass: new THREE.PlaneGeometry(.029, .030).translate(0, .121, -.0245).scale(S, S, S) };
}
function shade(g) { const p = g.attributes.position, c = g.attributes.color, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / S, k = (.72 + .28 * ss(-.9, .3, n.getY(i))) * (1 - .35 * ss(.012, .0, abs(y - .0625)) * (abs(n.getY(i)) < .5 ? 1 : .5)); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } } // 틈과 아랫면은 어둡게

// ── 재질: 무늬도 식으로 ──
export const gunMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, envMapIntensity: 1.25 });
gunMat.onBeforeCompile = s => {
  s.vertexShader = 'attribute vec3 mrk;varying vec3 vK,vO,vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=mrk;vO=position;vG=normal;');
  s.fragmentShader = `varying vec3 vK,vO,vG;float gH(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float gN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gH(i),gH(i+vec3(1,0,0)),f.x),mix(gH(i+vec3(0,1,0)),gH(i+vec3(1,1,0)),f.x),f.y),mix(mix(gH(i+vec3(0,0,1)),gH(i+vec3(1,0,1)),f.x),mix(gH(i+vec3(0,1,1)),gH(i+vec3(1,1,1)),f.x),f.y),f.z);}
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float gw=length(fwidth(vO)),near=1.-smoothstep(.0009,.0028,gw),gc=length(fwidth(normalize(vG)))/max(gw,1e-6),gm=step(.5,vK.x),n1=gN(vO*140.),n2=gN(vO*vec3(700.,700.,45.)),wear=smoothstep(130.,420.,gc)*smoothstep(.3,.75,n1+.18)*gm*vK.z*2.*near;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.54,.56),clamp(wear,0.,.8));float stip=0.;if(vK.x<.05&&vK.z>.9){vec2 q=vec2(vO.y-vO.z*.34,abs(vG.x)>.6?vO.z:vO.x)*430.;q.x+=.5*floor(mod(q.y,2.));vec2 c=fract(q)-.5;stip=(1.-smoothstep(.18,.42,length(c)))*near;diffuseColor.rgb*=mix(1.,.72+stip*.85,near);}`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vK.y+gm*((n2-.5)*.16+(n1-.5)*.14)*near-wear*.12-stip*.14,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vK.x;');
};
// 조준기 유리: 옅은 푸른 막과 붉은 점
export const glassMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float d=length(u*vec2(1.,1.03)),a=smoothstep(.055,.03,d),h=smoothstep(.2,.0,d)*.25;gl_FragColor=vec4(mix(vec3(.25,.45,.62),vec3(7.,.35,.12),max(a,h)),max(.10+.12*smoothstep(-.3,.5,u.y+u.x*.4),max(a,h)));}' });
// 탄피
export function makeShells(N = 10) {
  const g = new THREE.LatheGeometry([[0, -.011], [.0052, -.011], [.0052, -.0098], [.0043, -.0092], [.0048, -.0084], [.0048, .011], [.0041, .011], [.0041, .004], [0, .004]].map(p => new THREE.Vector2(p[0] * 1.5, p[1] * 1.5)), 12), m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#d9a441', metalness: 1, roughness: .28 }), N); m.frustumCulled = false; m.castShadow = false;
  const L = Array.from({ length: N }, () => ({ l: 0, p: v(0, 0, 0), v: v(0, 0, 0), a: v(1, 0, 0), t: 0 })), M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = v(1, 1, 1), nil = new THREE.Matrix4().makeScale(0, 0, 0); let i = 0; for (let k = 0; k < N; k++) m.setMatrixAt(k, nil);
  return { m, add(p, vel) { const o = L[i = (i + 1) % N]; o.p.copy(p); o.v.copy(vel); o.a.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(); o.t = 0; o.l = .7; }, step(dt) { L.forEach((o, k) => { if (o.l <= 0) return; o.l -= dt; o.t += dt; o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); m.setMatrixAt(k, o.l > 0 ? M.compose(o.p, q.setFromAxisAngle(o.a, o.t * 32), one) : nil); m.instanceMatrix.needsUpdate = true; }); }, clear() { L.forEach((o, k) => { o.l = 0; m.setMatrixAt(k, nil); }); m.instanceMatrix.needsUpdate = true; } };
}
