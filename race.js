// 서킷: 솔숲 서킷을 세 바퀴 도는 포뮬러 경주. 차 뒤 낮은 카메라, 흐린 하늘, 빠를수록 화면 가장자리가 번진다
import * as THREE from 'three';
import { fbm, rnd, clamp, mix, ss } from './track.js';
import { CIRCUITS } from './maps.js';
const $ = q => document.querySelector(q), body = document.body, V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), TAU = Math.PI * 2, C = (r, g, b) => new THREE.Color(r, g, b);
const ease = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), adiff = d => Math.atan2(Math.sin(d), Math.cos(d));
const mode = c => { body.classList.remove('run', 'done'); if (c) body.classList.add(c); };
// 맵: 주소의 ?map= 또는 지난번 맵. 맵 파일은 maps/circuit 에 있다
const QS = new URLSearchParams(location.search), CM = CIRCUITS.find(c => c.id === (QS.get('map') || localStorage.getItem('circuit-map'))) || CIRCUITS[0], MD = (await CM.load()).def; localStorage.setItem('circuit-map', MD.id);
if (QS.has('d')) localStorage.setItem('circuit-diff', clamp(+QS.get('d') || 0, 0, 2));
// 맵마다 다른 풍경: 하늘, 해, 언덕 높이, 나무와 잔디 빛
const LK = Object.assign({ sky: [[.74, .79, .88], [1.02, 1.05, 1.1], [1.22, 1.25, 1.28]], sun: [-.3, 1, .38], sunC: [1, .965, .925], hill: 34, pine: .8, leaf: null, grass: [1, 1, 1], canopy: [1, 1, 1] }, MD.look);
const LAPS = MD.laps || 3, HW = 6.5, KW = 1.3, RO = 14.5; // 길 반폭, 연석 폭, 색 띠 끝

// ── 길: 닫힌 곡선을 1미터마다 잘라 둔다. s는 출발선에서 잰 거리, u는 오른쪽(+)으로 잰 옆자리 ──
const CP = MD.CP;
const curve = new THREE.CatmullRomCurve3(CP.map(([x, z, y]) => v(x, y, z)), true, 'centripetal');
const L = Math.round(curve.getLength()), SP = curve.getSpacedPoints(L), N1 = L + 1;
const X = new Float32Array(N1), Y = new Float32Array(N1), Z = new Float32Array(N1), HD = new Float32Array(N1), KV = new Float32Array(N1), GR = new Float32Array(N1), KM = new Float32Array(N1);
const wi = i => ((i % L) + L) % L, md = s => ((s % L) + L) % L;
for (let i = 0; i < L; i++) { const p = SP[i], a = SP[wi(i - 1)], b = SP[wi(i + 1)]; X[i] = p.x; Y[i] = p.y; Z[i] = p.z; HD[i] = Math.atan2(b.x - a.x, -(b.z - a.z)); }
{ const raw = new Float32Array(L); for (let i = 0; i < L; i++) raw[i] = adiff(HD[wi(i + 3)] - HD[wi(i - 3)]) / 6; let a = raw; for (let p = 0; p < 2; p++) { const o = new Float32Array(L); for (let i = 0; i < L; i++) { let t = 0; for (let k = -6; k <= 6; k++) t += a[wi(i + k)]; o[i] = t / 13; } a = o; } KV.set(a); }
for (let i = 0; i < L; i++) { GR[i] = (Y[wi(i + 2)] - Y[wi(i - 2)]) / 4; let m = 0; for (let k = -12; k <= 12; k++) m = Math.max(m, Math.abs(KV[wi(i + k)])); KM[i] = m; }
for (const A of [X, Y, Z, HD, KV, GR, KM]) A[L] = A[0];
const at = (A, s) => { s = md(s); const i = s | 0; return A[i] + (A[i + 1] - A[i]) * (s - i); };
const hd = s => { s = md(s); const i = s | 0; return HD[i] + adiff(HD[i + 1] - HD[i]) * (s - i); };
const kap = s => at(KV, s), grade = s => at(GR, s), ty = s => at(Y, s);
const pos = (s, u, o = v()) => { const a = hd(s); return o.set(at(X, s) + Math.cos(a) * u, ty(s), at(Z, s) + Math.sin(a) * u); };
const fwd = (s, o = v()) => { const a = hd(s); return o.set(Math.sin(a), 0, -Math.cos(a)); };
// 구역: 굽이에는 연석, 굽이 바깥에는 색 띠 런오프. 출발 직선에는 피트 벽과 관중석
const KERB = new Uint8Array(N1), RUNL = new Uint8Array(N1), RUNR = new Uint8Array(N1), BL = new Float32Array(N1), BR = new Float32Array(N1);
const pit = s => s > L - 110 || s < 330;
for (let i = 0; i < L; i++) { let a = 0, b = 0, m = 0; for (let k = -45; k <= 45; k += 3) { const q = KV[wi(i + k)]; a = Math.max(a, q); b = Math.min(b, q); if (Math.abs(k) <= 24) m = Math.max(m, Math.abs(q)); } KERB[i] = m > .0045 ? 1 : 0; RUNL[i] = a > .004 ? 1 : 0; RUNR[i] = b < -.004 ? 1 : 0; BL[i] = pit(i) ? 11.5 : RUNL[i] ? 17 : 15.5; BR[i] = pit(i) ? 15.5 : RUNR[i] ? 17 : 15.5; }
for (let p = 0; p < 3; p++) for (const A of [BL, BR]) { const o = A.slice(); for (let i = 0; i < L; i++) { let t = 0; for (let k = -5; k <= 5; k++) t += o[wi(i + k)]; A[i] = t / 11; } }
for (const A of [KERB, RUNL, RUNR, BL, BR]) A[L] = A[0];
const zoneAt = (A, s) => A[Math.round(md(s))];

// 땅 높이: 길 가까이는 길 높이에 맞춰 평평하고, 멀어질수록 숲 덮인 언덕으로 솟는다
const CS = []; for (let i = 0; i < L; i += 40) CS.push(i);
function near(x, z) { let bi = 0, bd = 1e18; for (const i of CS) { const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } } if (bd > 260 ** 2) return [Math.sqrt(bd), Y[bi]]; let fi = bi; bd = 1e18; for (let k = -60; k <= 60; k += 3) { const i = wi(bi + k), d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < bd) { bd = d; fi = i; } } for (let k = -2; k <= 2; k++) { const i = wi(fi + k), d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < bd) { bd = d; fi = i; } } return [Math.sqrt(bd), Y[fi], fi]; }
const hill = (x, z, d) => fbm(x * .0032 + 7, z * .0032, 4) * LK.hill + Math.max(0, d - 22) * .11;
const terrain = (x, z, n = near(x, z)) => n[1] - .3 + hill(x, z, n[0]) * ss(22, 130, n[0]) + fbm(x * .03, z * .03, 2) * .7 * ss(24, 60, n[0]);
const grassC = (x, z, d = 0) => { const n = fbm(x * .02 + 3, z * .02, 3), m = Math.sin((x * .7 + z * .7) * .25) > 0 ? 1.06 : .95, f = ss(30, 140, d); return [(mix(.16 * m, .07, f) + n * .03) * LK.grass[0], (mix(.3 * m, .13, f) + n * .05) * LK.grass[1], (mix(.08, .04, f) + n * .015) * LK.grass[2]]; };

// ── 화면 ──
const renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: false, powerPreference: 'high-performance' }); renderer.autoClear = false; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(90, 1, .1, 5000); scene.add(cam); scene.fog = new THREE.FogExp2(0xffffff, .0016);
const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.95), sun = new THREE.DirectionalLight(C(...LK.sunC), 1.9), SUN = v(...LK.sun).normalize(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 140 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 3; sun.shadow.camera.layers.enableAll(); scene.add(sun.target); hemi.color.setRGB(1, 1.01, 1.05); hemi.groundColor.setRGB(.42, .46, .36); scene.add(hemi, sun); hemi.layers.enableAll(); sun.layers.enableAll();
const SKY = { top: C(...LK.sky[0]), mid: C(...LK.sky[1]), hor: C(...LK.sky[2]) }; scene.fog.color.copy(SKY.hor).multiplyScalar(.97);
const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: SKY.top }, mid: { value: SKY.mid }, hor: { value: SKY.hor }, t: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 top,mid,hor;uniform float t;varying vec3 p;float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float f5(vec2 q){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(q);q=mat2(1.6,1.2,-1.2,1.6)*q+3.1;a*=.5;}return s;}
void main(){vec3 d=normalize(p);float y=d.y;vec3 c=mix(hor,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.15,.85,y));c=mix(c,hor*.9,smoothstep(0.,-.2,y));if(y>.0){vec2 q=d.xz/(y+.2)*1.1+t*.003;float m=f5(q);c*=1.-smoothstep(.42,.8,m)*.16*smoothstep(.0,.25,y);c+=vec3(.05)*smoothstep(.55,.25,m)*smoothstep(.02,.3,y);}gl_FragColor=vec4(c,1.);}` });
const dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 40, 24), skyM); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
{ const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), skyM)); const gr = new THREE.Mesh(new THREE.CircleGeometry(48, 24), new THREE.MeshBasicMaterial({ color: C(.12, .16, .08) })); gr.rotation.x = -Math.PI / 2; gr.position.y = -2; es.add(gr); scene.environment = pm.fromScene(es, .03).texture; scene.environmentIntensity = .9; }
// 마지막 한 장: 가장자리를 바깥으로 번지게 하고 빛을 눈에 맞춘다. 깊이도 써서 내 차는 따로 또렷하게 얹는다
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
const post = new THREE.ShaderMaterial({ depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, uniforms: { m: { value: rt.texture }, z: { value: rt.depthTexture }, b: { value: 0 }, ex: { value: 1 }, c: { value: new THREE.Vector2(.5, .6) }, vg: { value: .3 }, as: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D m;uniform highp sampler2D z;uniform float b,ex,vg,as;uniform vec2 c;varying vec2 u;
float lz(vec2 q){float d=texture2D(z,q).r*2.-1.;return 1000./(5000.1-d*4999.9);}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 d=u-c,q=d*vec2(min(as,1.),min(1./as,1.))*2.;float r=smoothstep(.24,1.15,length(q));float Z=lz(u);r*=mix(1.,.12,smoothstep(30.,320.,Z));vec2 s=d*b*r;vec3 o=vec3(0.);
if(b*r>.002){float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));for(int i=0;i<10;i++){float k=(float(i)+j)/10.;o+=texture2D(m,u-s*k).rgb;}o/=10.;}else o=texture2D(m,u).rgb;
o=min(o,vec3(12.));o*=ex*(1.-vg*smoothstep(.45,1.5,length((u-.5)*2.)));o=aces(o);o=mix(vec3(dot(o,vec3(.3,.59,.11))),o,1.04);gl_FragColor=vec4(pow(max(o,0.),vec3(1./2.2)),1.);gl_FragDepth=texture2D(z,u).r;}` });
const pScene = new THREE.Scene(), pCam = new THREE.Camera(); { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); q.frustumCulled = false; pScene.add(q); }
let maxPR = Math.min(devicePixelRatio || 1, 2), pr = maxPR, W = 1, H = 1;
const size = () => { W = innerWidth || 390; H = innerHeight || 844; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); rt.setSize(Math.max(2, W * pr | 0), Math.max(2, H * pr | 0)); cam.aspect = W / H; post.uniforms.as.value = W / H; }; addEventListener('resize', size); size();

// ── 무늬: 캔버스로 그린다 ──
const cvT = (w, h, f, rep = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const kerbT = cvT(16, 64, (g, w, h) => { g.fillStyle = '#d8231c'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#f2f2ee'; g.fillRect(0, h / 2, w, h / 2); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 2, h); });
const runT = cvT(256, 4, (g, w) => { const gr = g.createLinearGradient(0, 0, w, 0); [[0, '#7fd3b4'], [.24, '#7fd3b4'], [.31, '#f0cc4a'], [.55, '#f2c43c'], [.63, '#e9584a'], [.93, '#e24d42'], [.955, '#f4f4f0'], [1, '#f4f4f0']].forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, 4); }, false);
const chkT = cvT(128, 16, (g) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4'; g.fillRect(i * 8, j * 8, 8, 8); } }, false);
const blobT = cvT(64, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.6, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.setTransform(1, 0, 0, 2, 0, -h / 2 + 0); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);
const glowT = cvT(32, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,40,20,1)'); gr.addColorStop(1, 'rgba(255,40,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = g.createLinearGradient(0, 0, w, 0); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(.5, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = r; g.fillRect(0, 0, w, h); }, false);
const BOARDS = [['내리막', '#e8e8e4', '#c8201c'], [MD.name, '#1d2a3a', '#ffffff'], ['풀스로틀', '#f2c43c', '#141414'], ['피트 레인', '#15803f', '#ffffff']];
const boardT = cvT(512, 512, (g) => BOARDS.forEach(([t, bg, fg], i) => { g.fillStyle = bg; g.fillRect(0, i * 128, 512, 128); g.fillStyle = fg; g.font = '900 78px "Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 256, i * 128 + 68); }), false);

// ── 세상 짓기 ──
const world = new THREE.Group(); scene.add(world);
const lam = o => new THREE.MeshLambertMaterial(o);
const meshOf = (P, I, Cc, U, mat, o = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (Cc) g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.receiveShadow = true; if (o.ro !== undefined) m.renderOrder = o.ro; world.add(m); return m; };
// 길을 따라 단면을 이어 붙인다. cols(s) → [[u, 높이, uv가로, r, g, b], ...]. pred(s)가 거짓인 곳은 비운다. 200미터씩 끊어 화면 밖은 안 그린다
function band(mat, cols, { step = 2, vs = 1, pred = null, color = false, wuv = 0 } = {}) {
  const n = Math.ceil(L / step), p = v(); let M = 0; const P = [], U = [], Cc = [];
  for (let i = 0; i <= n; i++) { const s = Math.min(L, i * step), c = cols(s); M = c.length; for (const [u, dy, ux, r = 1, g = 1, b = 1] of c) { pos(s, u, p); P.push(p.x, p.y + dy, p.z); if (wuv) U.push(p.x / wuv, p.z / wuv); else U.push(ux, s / vs); Cc.push(r, g, b); } }
  const per = Math.round(200 / step); for (let a = 0; a < n; a += per) { const I = []; for (let i = a; i < Math.min(n, a + per); i++) { if (pred && !pred(i * step + step / 2)) continue; for (let j = 0; j < M - 1; j++) { const q = i * M + j; I.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); } } if (I.length) { const m = meshOf(P, I, color ? Cc : null, U, mat); m.geometry.computeBoundingSphere(); } }
}
async function build(tk) {
  const TL = new THREE.TextureLoader(), an = Math.min(8, renderer.capabilities.getMaxAnisotropy()), tex = async (n, rep = true) => { const t = await TL.loadAsync(`a/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; tk(); return t; };
  const [asph, crowdT, puffT, jung, leafI] = await Promise.all([tex('asphalt'), tex('crowd', false), tex('puff', false), tex('jungle_c'), tex('leaf2', false)]); dust.init(puffT); const treeA = atlas(leafI.image);
  const off = (m, f) => { m.polygonOffset = true; m.polygonOffsetFactor = -f; m.polygonOffsetUnits = -f * 2; return m; };
  // 길
  const roadM = new THREE.MeshStandardMaterial({ map: asph, bumpMap: asph, bumpScale: 2.2, roughness: .86, metalness: 0, vertexColors: true, color: C(.6, .61, .64), envMapIntensity: .55 });
  const line = s => clamp(kap(s + 12) * 110, -1, 1) * (HW - 1.8); // 고무가 묻은 주행선
  band(roadM, s => { const l = line(s), o = []; for (let j = 0; j <= 12; j++) { const u = -HW + j * HW / 6, d = Math.abs(u - l), w = .74 + .26 * ss(.6, 2.4, d) + fbm(s * .02, u * .2, 2) * .07, e = mix(1, .9, ss(HW - 1.2, HW, Math.abs(u))); o.push([u, 0, (u + HW) / 6.5, w * e, w * e, w * e * 1.02]); } return o; }, { vs: 6.5, color: true });
  for (const e of [-1, 1]) band(off(new THREE.MeshStandardMaterial({ color: C(.9, .9, .88), roughness: .6 }), 2), s => e < 0 ? [[-HW, .01, 0], [-HW + .3, .01, 1]] : [[HW - .3, .01, 0], [HW, .01, 1]]);
  band(off(lam({ map: chkT }), 2), () => [[-HW, .012, 0], [HW, .012, 1]], { step: 1.6, vs: 1.6, pred: s => s < 1.6 });
  { const P = [], I = [], q = v(); for (let i = 0; i < 8; i++) { const s = L - 12 - i * 7.5 + 3.3, e = i % 2 ? 1 : -1, k = P.length / 3; for (const [ds, u] of [[0, e * 2.6 - 1.1], [0, e * 2.6 + 1.1], [.45, e * 2.6 - 1.1], [.45, e * 2.6 + 1.1]]) { pos(s + ds, u, q); P.push(q.x, q.y + .011, q.z); } I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } meshOf(P, I, null, null, off(lam({ color: C(.9, .9, .88) }), 2)); }
  tk();
  // 연석, 색 띠, 풀밭
  const kerbM = off(lam({ map: kerbT }), 3), runM = off(lam({ map: runT }), 1);
  band(kerbM, () => [[-HW - KW, .015, 0], [-HW, .05, 1]], { vs: 3, pred: s => zoneAt(KERB, s) });
  band(kerbM, () => [[HW, .05, 0], [HW + KW, .015, 1]], { vs: 3, pred: s => zoneAt(KERB, s) });
  band(runM, () => [[-RO, .008, 0], [-HW - .05, .008, 1]], { vs: 3, pred: s => zoneAt(RUNL, s) && !pit(s) });
  band(runM, () => [[HW + .05, .008, 1], [RO, .008, 0]], { vs: 3, pred: s => zoneAt(RUNR, s) && !pit(s) });
  const grM = lam({ map: grassT, vertexColors: true }), p = v(); grM.onBeforeCompile = sh => { sh.uniforms.tJ = { value: jung }; sh.vertexShader = 'attribute float fk;varying float vFk;varying vec2 vJ;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvFk=fk;vJ=position.xz*.03;'); sh.fragmentShader = 'uniform sampler2D tJ;varying float vFk;varying vec2 vJ;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec3 gT=texture2D(map,vMapUv).rgb*mix(vec3(1.),texture2D(map,vMapUv*.13+.31).rgb*2.,.45);vec3 jT=texture2D(tJ,vJ).rgb*.75*mix(vec3(1.),texture2D(tJ,vJ*.21).rgb*2.2,.5);diffuseColor.rgb*=mix(gT,jT,vFk);'); };
  const gcol = (s, u) => { pos(s, u, p); const c = grassC(p.x, p.z, 0), m = Math.floor(s / 14) % 2 ? 1.07 : .93; return c.map(x => x * m * 3.2); };
  band(grM, s => { const b = at(BL, s); return [[-b - 7, -.32, 0, ...gcol(s, -b - 7)], [-b - 1, -.03, 0, ...gcol(s, -b - 1)], [-HW + .1, -.03, 0, ...gcol(s, -HW)]]; }, { color: true, wuv: 5 });
  band(grM, s => { const b = at(BR, s); return [[HW - .1, -.03, 0, ...gcol(s, HW)], [b + 1, -.03, 0, ...gcol(s, b + 1)], [b + 7, -.32, 0, ...gcol(s, b + 7)]]; }, { color: true, wuv: 5 });
  tk();
  // 가드레일과 기둥
  const railM = new THREE.MeshStandardMaterial({ color: C(.62, .64, .66), metalness: .6, roughness: .4, side: THREE.DoubleSide });
  band(railM, s => [[-at(BL, s), .82, 0], [-at(BL, s), .42, 1]], { pred: s => !pit(s) }); band(railM, s => [[at(BR, s), .42, 0], [at(BR, s), .82, 1]]);
  { const n = Math.ceil(L / 4) * 2, m = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, .8, .12), lam({ color: C(.35, .36, .38) }), n), o = new THREE.Object3D(); let k = 0; for (let s = 0; s < L; s += 4) for (const e of [-1, 1]) { if (e < 0 && pit(s)) continue; pos(s, e * ((e < 0 ? at(BL, s) : at(BR, s)) + .12), o.position); o.position.y += .4; o.rotation.y = -hd(s); o.updateMatrix(); m.setMatrixAt(k++, o.matrix); } m.count = k; world.add(m); }
  // 피트 길과 피트 벽
  band(off(lam({ map: asph, color: C(.5, .51, .54) }), 1), () => [[-25, -.01, 0], [-11.9, -.01, 2]], { vs: 6.5, pred: s => pit(s) && s > 20 && s < 300 });
  band(lam({ color: C(.78, .78, .76), side: THREE.DoubleSide }), s => [[-at(BL, s), 1.15, 0], [-at(BL, s), -.05, 1]], { pred: s => pit(s) });
  band(lam({ color: C(.7, .7, .68) }), s => [[-at(BL, s) - .35, 1.15, 0], [-at(BL, s), 1.15, 1]], { pred: s => pit(s) });
  tk(); await wait();
  // 땅
  { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < L; i++) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); } x0 -= 900; x1 += 900; z0 -= 900; z1 += 900; const cs = 12, nx = Math.ceil((x1 - x0) / cs), nz = Math.ceil((z1 - z0) / cs), P = [], Cc = [], I = [], U = [], FK = [];
    for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { const x = x0 + i * cs, z = z0 + j * cs, n = near(x, z), y = terrain(x, z, n), c = grassC(x, z, 0), f = ss(28, 75, n[0]); P.push(x, y, z); U.push(x / 5, z / 5); FK.push(f); Cc.push(...c.map((q, k) => q * 3.2 * (1 - f * .15) * mix(1, LK.canopy[k], f))); } if (j % 20 === 0) { tk(); await wait(); } }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; I.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); }
    const m = meshOf(P, I, Cc, U, grM); m.geometry.setAttribute('fk', new THREE.Float32BufferAttribute(FK, 1)); m.renderOrder = -1; }
  // 나무: 바늘잎 나무가 많고 넓은잎 나무가 섞인다
  { const R = rnd(9127), pine = treeGeo(1), leaf = treeGeo(0), pine3 = pineGeo(), leaf3 = leafGeo(), CH = new Map(), q = v(); let t = 0;
    const put = (x, z, n) => { const d = n[0], s = n[2] ?? 0; if (d < 23 || d > 380) return; if (pit(s) && d < 75) return; const pn = R() < LK.pine, e = { x, z, y: terrain(x, z, n) - .3, k: (pn ? 19 : 13) * (.7 + R() * .6 + ss(40, 200, d) * .3), r: R() * TAU, c: .8 + R() * .4, t: !pn && LK.leaf ? LK.leaf[R() * LK.leaf.length | 0] : null }, key = (pn ? 'p' : 'l') + (d < 150 ? '3' : '2') + Math.floor(x / 320) + ',' + Math.floor(z / 320); if (!CH.has(key)) CH.set(key, []); CH.get(key).push(e); };
    for (; t < 9000; t++) { const s = R() * L, e = R() < .5 ? -1 : 1, d = (e < 0 ? at(BL, s) : at(BR, s)) + 8 + -Math.log(1 - R() * .995) * 42; pos(s, e * d, q); q.x += (R() - .5) * 8; q.z += (R() - .5) * 8; if (fbm(q.x * .006, q.z * .006, 2) > .28 && R() < .7) continue; put(q.x, q.z, near(q.x, q.z)); if ((t & 511) === 0) { tk(); await wait(); } }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < L; i++) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); }
    for (t = 0; t < 2600; t++) { const x = mix(x0 - 380, x1 + 380, R()), z = mix(z0 - 380, z1 + 380, R()); put(x, z, near(x, z)); }
    const o = new THREE.Object3D(), c = new THREE.Color(), mat = soft(lam({ map: treeT, alphaTest: .5, side: THREE.DoubleSide, color: C(.4, .43, .4) })), mat3 = soft(lam({ map: treeA, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true }));
    for (const [key, l] of CH) { const d3 = key[1] === '3', m = new THREE.InstancedMesh(d3 ? (key[0] === 'p' ? pine3 : leaf3) : key[0] === 'p' ? pine : leaf, d3 ? mat3 : mat, l.length); l.forEach((e, i) => { o.position.set(e.x, e.y, e.z); o.rotation.set(0, e.r, 0); o.scale.set(e.k * (.85 + (e.c - .8) * .6), e.k, e.k * (.85 + (e.c - .8) * .6)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, e.t ? c.setRGB(e.c * e.t[0], e.c * e.t[1], e.c * .95 * e.t[2]) : c.setRGB(e.c, e.c, e.c * .95)); }); m.computeBoundingSphere(); world.add(m); }
    // 숲 가장자리 덤불
    { const bt = await tex('bush', false), bm = soft(lam({ map: bt, alphaTest: .5, side: THREE.DoubleSide, color: C(.46, .5, .42) })), bl = []; for (let i = 0; i < 2600; i++) { const s = R() * L, e = R() < .5 ? -1 : 1, d = (e < 0 ? at(BL, s) : at(BR, s)) + 3 + R() * 26; if (pit(s) && d < 60) continue; pos(s, e * d, q); const n = near(q.x, q.z); if (n[0] < 18) continue; bl.push([q.x, terrain(q.x, q.z, n) - .15, q.z, 1.6 + R() * 2.4, R() * TAU, R() * 4 | 0]); } for (let c4 = 0; c4 < 4; c4++) { const l = bl.filter(b => b[5] === c4), geo = treeGeo(1), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (c4 + uv.getX(i) * 2) / 4); const m = new THREE.InstancedMesh(geo, bm, l.length); l.forEach(([x, y, z, k, r], i) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.set(k * 1.9, k, k * 1.9); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); world.add(m); } }
    tk(); }
  // 출발 직선: 오른쪽 관중석, 왼쪽 피트 건물, 머리 위 출발 신호
  { const s0 = 40, s1 = 220, a = hd((s0 + s1) / 2), g = new THREE.Group(), ln = s1 - s0, mid = pos((s0 + s1) / 2, 0); g.position.copy(mid); g.rotation.y = -a; world.add(g); // 로컬: x 오른쪽, -z 앞
    const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
    const con = lam({ color: C(.7, .71, .72) }), seat = lam({ color: C(.2, .32, .55) }), dark = lam({ color: C(.08, .09, .1) }), glass = new THREE.MeshStandardMaterial({ color: C(.12, .16, .2), metalness: .8, roughness: .15 }), roof = lam({ color: C(.85, .86, .87) });
    for (let r = 0; r < 12; r++) { const x = 21 + r * 1.05, y = .6 + r * .55; box(1.05, .55, ln, x, y - .3, 0, r % 2 ? seat : con); const pl = new THREE.Mesh(new THREE.PlaneGeometry(ln, 1.05), lam({ map: crowdT, alphaTest: .45, side: THREE.DoubleSide })); const uv = pl.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ln / 7, .5 * ((r % 2) + uv.getY(i))); crowdT.wrapS = THREE.RepeatWrapping; pl.position.set(x + .15, y + .5, 0); pl.rotation.y = -Math.PI / 2; g.add(pl); }
    box(2, 13, ln, 34.5, 6.5, 0, con); box(14, 4, ln, 27, -1.9, 0, con); box(14, 3, ln + 40, -31, -1.4, -10, con); box(16, .4, ln + 4, 26, 14.5, 0, roof); for (let z = -ln / 2; z <= ln / 2; z += 20) box(.5, 14, .5, 33.5, 7, z, con);
    box(14, 9, ln + 40, -31, 4.5, -10, con); box(14.4, 2.6, ln + 40.4, -31, 7.2, -10, glass); for (let z = -ln / 2 - 26; z < ln / 2 + 8; z += 12) box(.3, 4.2, 8.5, -23.9, 2.1, z, dark); box(16, .5, ln + 44, -30, 9.25, -10, roof);
    const gs = pos(0, 0), gg = new THREE.Group(); gg.position.copy(gs); gg.rotation.y = -hd(0); world.add(gg); const gm = lam({ color: C(.18, .19, .21) });
    for (const e of [-1, 1]) { const o = new THREE.Mesh(new THREE.BoxGeometry(.7, 8, .7), gm); o.position.set(e * 11, 4, 0); gg.add(o); }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(23, 1.6, .9), gm); bar.position.set(0, 7.6, 0); gg.add(bar);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.4), lam({ map: cvT(512, 80, (q) => { q.fillStyle = '#141414'; q.fillRect(0, 0, 512, 80); q.fillStyle = '#fff'; q.font = '900 54px "Pretendard Variable",Pretendard,"Apple SD Gothic Neo",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(MD.name, 256, 44); }, false) })); ban.position.set(0, 7.6, .46); gg.add(ban); const ban2 = ban.clone(); ban2.rotation.y = Math.PI; ban2.position.z = -.46; gg.add(ban2);
    for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.CircleGeometry(.32, 16), new THREE.MeshBasicMaterial({ color: 0x220606, fog: false })); o.position.set(-2.4 + i * 1.2, 6.2, .47); gg.add(o); const bk = new THREE.Mesh(new THREE.BoxGeometry(.9, 1.1, .4), gm); bk.position.set(o.position.x, 6.25, .3); gg.add(bk); LAMPS.push(o); }
  }
  // 광고판: 가드레일 뒤
  { const P = [], U = [], I = [], R = rnd(311), p0 = v(), p1 = v(); let k = 0; for (let s = 360; s < L - 140; s += 34 + R() * 30) { if (Math.abs(kap(s)) > .006) continue; const e = R() < .5 ? -1 : 1, b = (e < 0 ? at(BL, s) : at(BR, s)) + 2.2, w = 9, row = R() * 4 | 0; pos(s - w / 2, e * b, p0); pos(s + w / 2, e * b, p1); const y0 = ty(s) + .2, y1 = y0 + 2.1; P.push(p0.x, y0, p0.z, p1.x, y0, p1.z, p1.x, y1, p1.z, p0.x, y1, p0.z); const v0 = 1 - (row + 1) / 4 + .01, v1 = 1 - row / 4 - .01, flip = e > 0; U.push(flip ? 0 : 1, v0, flip ? 1 : 0, v0, flip ? 1 : 0, v1, flip ? 0 : 1, v1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4; } meshOf(P, I, null, U, lam({ map: boardT, side: THREE.DoubleSide })); }
  tk();
}
const LAMPS = [];
// 나무: 캔버스에 그린 바늘잎 나무와 넓은잎 나무를 십자로 세운 판에 입힌다
const treeT = cvT(512, 512, (g) => {
  const R = rnd(77), col = (k, l) => `rgb(${(18 + l * 30 + R() * 14) | 0},${(38 + l * 48 + R() * 20 + k * 10) | 0},${(20 + l * 18 + R() * 10) | 0})`;
  g.fillStyle = '#3a2a1e'; g.fillRect(124, 40, 9, 470); // 바늘잎: 층층이 늘어진 가지
  for (let k = 0; k < 17; k++) { const t = k / 16, y = 22 + t * 400, w = 8 + Math.pow(t, .85) * 112; for (let i = 0; i < 70 + k * 6; i++) { const q = R() * 2 - 1, x = 128 + q * w, yy = y + Math.abs(q) * 18 + R() * 26, r = 3 + R() * (5 + t * 5); g.fillStyle = col(1 - Math.abs(q), R() < .2 ? 1 : R() * .5); g.beginPath(); g.ellipse(x, yy, r * 1.5, r, q * .5, 0, TAU); g.fill(); } g.fillStyle = 'rgba(8,16,8,.35)'; for (let i = 0; i < 26; i++) { const q = R() * 2 - 1; g.beginPath(); g.ellipse(128 + q * w * .8, y + 30 + R() * 8, 7, 3, 0, 0, TAU); g.fill(); } }
  g.fillStyle = '#3d2c1f'; g.fillRect(377, 250, 12, 262); g.fillRect(360, 330, 30, 6); // 넓은잎: 둥근 덩어리
  for (let i = 0; i < 520; i++) { const a = R() * TAU, d = Math.sqrt(R()), x = 384 + Math.cos(a) * d * 112, y = 190 + Math.sin(a) * d * 150, l = clamp(.55 - Math.sin(a) * d * .45 + (R() - .5) * .4, 0, 1); g.fillStyle = `rgb(${(26 + l * 44) | 0},${(52 + l * 70) | 0},${(18 + l * 22) | 0})`; g.beginPath(); g.arc(x, y, 5 + R() * 9, 0, TAU); g.fill(); }
  if (LK.leaf) autumn(g, 256, 0, 256, 512);
}, false);
// 잔디 무늬: 짧은 풀잎을 잔뜩 긋는다(5미터마다 되풀이)
const grassT = cvT(512, 512, (g, w, h) => { const R = rnd(5); g.fillStyle = '#2e4a1a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { const x = R() * w, y = R() * h, l = 3 + R() * 7, a = -Math.PI / 2 + (R() - .5) * 1.2, k = R(); g.strokeStyle = `rgb(${(40 + k * 50 + (R() < .05 ? 40 : 0)) | 0},${(66 + k * 62) | 0},${(22 + k * 22) | 0})`; g.lineWidth = .8 + R() * .9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
// 나무 묶음 무늬: 왼쪽 위 전나무 가지, 왼쪽 아래 나무껍질, 오른쪽 넓은잎 덩어리(leaf2)
function atlas(leafImg) { return cvT(512, 256, (g) => { const R = rnd(31);
  g.fillStyle = '#3b2b1f'; g.fillRect(0, 128, 64, 128); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${R() < .5 ? '20,14,10' : '90,70,52'},.5)`; g.fillRect(R() * 64, 128 + R() * 128, 1 + R() * 3, 4 + R() * 14); }
  const P = t => [6 + t * 300, 60 + t * 6 + Math.sin(t * 3) * 3];
  for (let k = 0; k < 7000; k++) { const t = Math.pow(R(), .7), [x, y] = P(t), sd = R() < .5 ? -1 : 1, a = (sd * (.6 + R() * .9)) + .2, l = (58 - t * 30) * (.45 + R() * .55), q = R(), up = sd < 0; g.strokeStyle = `rgb(${(16 + q * 30 + (up ? 18 : 0)) | 0},${(38 + q * 52 + (up ? 22 : 0)) | 0},${(18 + q * 20) | 0})`; g.lineWidth = 1.4 + R(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l * .45, y + Math.sin(a) * l); g.stroke(); }
  for (let k = 0; k < 24; k++) { const t = .1 + R() * .75, [x, y] = P(t), sd = R() < .5 ? -1 : 1; for (let j = 0; j < 120; j++) { const u = R(), xx = x + u * 60, yy = y + sd * u * 40, a = R() * TAU, l = 6 + R() * 6; g.strokeStyle = `rgb(${(20 + R() * 30) | 0},${(44 + R() * 50) | 0},${(20 + R() * 16) | 0})`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + Math.cos(a) * l, yy + Math.sin(a) * l * .6); g.stroke(); } }
  g.strokeStyle = '#3a2a1c'; g.lineWidth = 3; g.beginPath(); for (let t = 0; t <= 1; t += .05) { const [x, y] = P(t); t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.drawImage(leafImg, 320, 32, 192, 192); if (LK.leaf) autumn(g, 320, 0, 192, 256); }, false); }
// 단풍: 잎 빛을 밝기만 남기고 주황으로 바꾼다(나무마다 빨강, 노랑 쪽으로 더 물든다)
function autumn(g, x, y, w, h) { const d = g.getImageData(x, y, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const l = (a[i] + a[i + 1] + a[i + 2]) / 3, gr = a[i + 1] > a[i] * 1.08; if (!gr) continue; a[i] = Math.min(255, l * 2.9); a[i + 1] = Math.min(255, l * 1.55); a[i + 2] = l * .5; } g.putImageData(d, x, y); }
// 빛을 위에서 고르게 받게: 판의 뒷면도 앞면처럼 밝게
function soft(m) { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; m.customProgramCacheKey = () => 'soft'; return m; }
const cardGeo = (parts) => { const P = [], U = [], N = [], Cc = [], I = []; for (const q of parts) { const o = P.length / 3; for (const k of q) { P.push(...k.p); U.push(...k.uv); N.push(...k.n); Cc.push(...k.c); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); return g; };
function pineGeo() { // 키 1, 층층이 늘어진 가지 판과 줄기
  const R = rnd(19), parts = [], nv = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  for (let k = 0; k < 6; k++) { const a0 = k / 6 * TAU, a1 = (k + 1) / 6 * TAU, r0 = .018, r1 = .006; const c0 = [Math.cos(a0), Math.sin(a0)], c1 = [Math.cos(a1), Math.sin(a1)]; parts.push([{ p: [c0[0] * r0, 0, c0[1] * r0], uv: [k / 6 * .125, .02], n: nv(c0[0], 0, c0[1]), c: [.7, .7, .7] }, { p: [c1[0] * r0, 0, c1[1] * r0], uv: [(k + 1) / 6 * .125, .02], n: nv(c1[0], 0, c1[1]), c: [.7, .7, .7] }, { p: [c1[0] * r1, .9, c1[1] * r1], uv: [(k + 1) / 6 * .125, .48], n: nv(c1[0], 0, c1[1]), c: [.9, .9, .9] }, { p: [c0[0] * r1, .9, c0[1] * r1], uv: [k / 6 * .125, .48], n: nv(c0[0], 0, c0[1]), c: [.9, .9, .9] }]); }
  const T = 12; let ga = 0; for (let t = 0; t < T; t++) { const h = .16 + t / T * .8, n = t > T - 3 ? 4 : 7; for (let j = 0; j < n; j++) { ga += 2.39996; const a = ga + R() * .3, len = Math.pow(1 - h, .8) * .36 + .05, dr = .2 + R() * .15, rx = Math.cos(a), rz = Math.sin(a), tx = -rz, tz = rx, tl = (j % 2 ? .45 : -.45), wx = tx * Math.cos(tl), wy = Math.sin(tl), wz = tz * Math.cos(tl), w = len * .62, ex = rx * len, ey = -len * dr, ez = rz * len, ao = .6 + .4 * (t / T);
      const nn = nv(rx * .6, .8, rz * .6), y = h; parts.push([{ p: [-wx * w * .3, y - wy * w * .3, -wz * w * .3], uv: [0, .5 + .02], n: nn, c: [ao * .55, ao * .55, ao * .55] }, { p: [ex - wx * w, y + ey - wy * w, ez - wz * w], uv: [.625, .5 + .02], n: nn, c: [ao, ao, ao] }, { p: [ex + wx * w, y + ey + wy * w, ez + wz * w], uv: [.625, .98], n: nn, c: [ao, ao, ao] }, { p: [wx * w * .3, y + wy * w * .3, wz * w * .3], uv: [0, .98], n: nn, c: [ao * .55, ao * .55, ao * .55] }]); } }
  for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2, cx = Math.cos(a) * .035, cz = Math.sin(a) * .035; parts.push([{ p: [-cx, .9, -cz], uv: [.3, .52], n: [0, 1, 0], c: [1, 1, 1] }, { p: [cx, .9, cz], uv: [.3, .98], n: [0, 1, 0], c: [1, 1, 1] }, { p: [cx, 1.02, cz], uv: [.6, .98], n: [0, 1, 0], c: [1, 1, 1] }, { p: [-cx, 1.02, -cz], uv: [.6, .52], n: [0, 1, 0], c: [1, 1, 1] }]); }
  return cardGeo(parts);
}
function leafGeo() { // 키 1, 줄기와 잎 덩어리 판들
  const R = rnd(23), parts = []; for (let k = 0; k < 4; k++) { const a0 = k / 4 * TAU, a1 = (k + 1) / 4 * TAU, r = .025; parts.push([[a0, 0, .02], [a1, 0, .02], [a1, .55, .48], [a0, .55, .48]].map(([a, y, vv], i) => ({ p: [Math.cos(a) * r * (1 - y * .5), y, Math.sin(a) * r * (1 - y * .5)], uv: [(i === 1 || i === 2 ? .125 : 0) * .5 + k * .03, vv], n: [Math.cos(a), 0, Math.sin(a)], c: [.8, .8, .8] }))); }
  for (let k = 0; k < 16; k++) { const a = R() * TAU, e = R() * 1.2 - .3, d = .1 + R() * .16, cx = Math.cos(a) * Math.cos(e) * d, cy = .62 + Math.sin(e) * d * 1.1, cz = Math.sin(a) * Math.cos(e) * d, sz = .17 + R() * .08, b = R() * TAU, ux = Math.cos(b), uz = Math.sin(b), tl = R() - .5, nn = [cx * 3, .8 + cy - .62, cz * 3], l = Math.hypot(...nn), ao = .55 + .45 * clamp((cy - .45) / .4, 0, 1); const n = nn.map(q => q / l), A = [ux * sz, tl * sz, uz * sz], B = [-uz * sz * .3, sz, ux * sz * .3];
    parts.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ p: [cx + A[0] * i + B[0] * j, cy + A[1] * i + B[1] * j, cz + A[2] * i + B[2] * j], uv: [.625 + (i + 1) / 2 * .375, .125 + (j + 1) / 2 * .75], n, c: [ao, ao, ao] }))); }
  return cardGeo(parts);
}
function treeGeo(pine) { // 판 두 장을 십자로, 밑동이 0. 빛은 위에서 고르게 받게 한다
  const P = [], U = [], N = [], I = [], u0 = pine ? 0 : .5, u1 = pine ? .5 : 1, w = pine ? .5 : .62;
  for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2, cx = Math.cos(a) * w, cz = Math.sin(a) * w, o = P.length / 3; P.push(-cx, 0, -cz, cx, 0, cz, cx, 1, cz, -cx, 1, -cz); U.push(u0, 0, u1, 0, u1, 1, u0, 1); for (let j = 0; j < 4; j++) N.push(-Math.sin(a) * .35, .9, Math.cos(a) * .35); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

// ── 차: 바퀴가 드러난 경주차. 앞은 -z ──
const LIVERY = [{ main: '#e4e6e8', acc: '#d4211b', hel: '#f6f6f6' }, { main: '#c8102e', acc: '#141414', hel: '#f2c43c' }, { main: '#1a4fb8', acc: '#f2c43c', hel: '#1a4fb8' }, { main: '#ff7a1a', acc: '#1d2a3a', hel: '#ffffff' }, { main: '#0f7a4a', acc: '#d8dce0', hel: '#0f7a4a' }, { main: '#b8bec5', acc: '#17a7a0', hel: '#17a7a0' }, { main: '#f2c43c', acc: '#141414', hel: '#141414' }, { main: '#5a2ca0', acc: '#e8e8e8', hel: '#e8e8e8' }];
const weave = cvT(64, 64, (g) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const k = (i + j) % 2; const gr = g.createLinearGradient(i * 8, j * 8, i * 8 + (k ? 8 : 0), j * 8 + (k ? 0 : 8)); gr.addColorStop(0, '#2a2d33'); gr.addColorStop(1, '#121417'); g.fillStyle = gr; g.fillRect(i * 8, j * 8, 8, 8); } }); weave.repeat.set(3, 3);
const carbon = new THREE.MeshPhysicalMaterial({ color: 0x9aa0a8, map: weave, roughness: .4, metalness: .15, clearcoat: .8, clearcoatRoughness: .12 }), tyreM = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .92 }), rimM = new THREE.MeshStandardMaterial({ color: 0x2b2e33, metalness: .7, roughness: .35 }), wallM = new THREE.MeshStandardMaterial({ color: 0xd8261c, roughness: .6 });
const blobM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, opacity: .6 }), glowM = new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5, fog: false });
function makeCar(lv, mine) {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  const paint = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .32, metalness: .05, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.2 }), pm = paint(lv.main), am = paint(lv.acc), hm = new THREE.MeshStandardMaterial({ color: lv.hel, roughness: .22, metalness: .1 }), lm = new THREE.MeshBasicMaterial({ color: 0xff2a1a, fog: false });
  const add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.x = rx; b.add(o); return o; };
  const box = (w, h, l, x, y, z, m) => add(new THREE.BoxGeometry(w, h, l), m, x, y, z);
  const pod = (r, l, m, x, y, z, sx, sy) => add(new THREE.CapsuleGeometry(r, l, 4, 14), m, x, y, z, sx, 1, sy, Math.PI / 2); // 길쭉한 둥근 덩어리(앞뒤로 눕힘)
  const taper = (r0, r1, l, m, x, y, z, sx, sy, seg = 14) => add(new THREE.CylinderGeometry(r0, r1, l, seg), m, x, y, z, sx, 1, sy, -Math.PI / 2); // 앞(-z)이 r0
  box(1.42, .05, 4.0, 0, .08, .15, carbon); // 바닥판
  pod(.36, 1.7, pm, 0, .45, -.5, 1.05, .78); box(.56, .08, .95, 0, .7, -.32, am); // 몸통, 콕핏 테
  taper(.08, .3, 1.7, pm, 0, .38, -2.35, 1.45, .62); box(.3, .04, 1.2, 0, .5, -2.2, am); // 코, 코 줄무늬
  for (const e of [-1, 1]) { pod(.22, 1.35, pm, e * .6, .38, .45, 1.05, .82); box(.08, .2, .9, e * .82, .32, .62, carbon); box(.5, .04, .1, e * .46, .44, -1.85, carbon); box(.5, .04, .1, e * .46, .5, 1.55, carbon); box(.5, .03, .1, e * .46, .3, 1.55, carbon); const mr = add(new THREE.SphereGeometry(.07, 8, 6), carbon, e * .5, .78, -.95, 1.3, .7, 1); }
  pod(.24, 1.05, pm, 0, .74, .95, .9, 1.15); taper(.24, .1, .9, carbon, 0, .68, 1.95, .9, 1.1); box(.2, .03, 1.3, 0, 1.0, .9, am); box(.03, .38, 1.25, 0, 1.06, 1.05, am); // 엔진 덮개, 지느러미
  pod(.14, .25, carbon, 0, 1.02, .02, 1.1, 1.3).rotation.x = 0; // 공기 흡입구
  add(new THREE.SphereGeometry(.16, 16, 12), hm, 0, .9, -.5); add(new THREE.SphereGeometry(.11, 12, 8, 0, Math.PI, 0, Math.PI / 2), carbon, 0, .92, -.6, 1.35, .6, 1); // 헬멧, 바이저
  const halo = add(new THREE.TorusGeometry(.3, .03, 6, 20), carbon, 0, .98, -.42, 1, 1.35, 1); halo.rotation.x = Math.PI / 2; box(.05, .22, .05, 0, .87, -.82, carbon);
  box(1.9, .03, .44, 0, .12, -2.86, carbon); box(1.75, .025, .2, 0, .19, -2.8, am); box(1.75, .02, .14, 0, .25, -2.74, carbon); for (const e of [-1, 1]) box(.025, .24, .56, e * .95, .18, -2.83, carbon); // 앞날개
  box(1.05, .05, .34, 0, .95, 2.2, carbon); box(1.05, .04, .2, 0, 1.07, 2.1, am); for (const e of [-1, 1]) { box(.03, .66, .66, e * .53, .85, 2.16, carbon); box(.032, .12, .66, e * .53, 1.02, 2.16, am); } box(.05, .5, .06, 0, .68, 2.1, carbon); box(.9, .04, .2, 0, .42, 2.27, carbon); // 뒷날개
  box(.3, .3, .7, 0, .44, 1.95, carbon); box(1.05, .2, .45, 0, .2, 2.12, carbon); for (const e of [-.3, -.1, .1, .3]) box(.02, .2, .44, e, .2, 2.13, carbon); // 기어통, 디퓨저
  const rl = box(.14, .14, .03, 0, .47, 2.34, lm); box(.12, .05, .03, 0, .3, 2.36, lm); // 비상등
  const tyreG = (r, w) => { const h = w / 2, pr = [[.2, -h], [r - .05, -h], [r - .012, -h + .03], [r, -h + .1], [r, h - .1], [r - .012, h - .03], [r - .05, h], [.2, h]].map(([x, y]) => new THREE.Vector2(x, y)); const t = new THREE.LatheGeometry(pr, 26); t.rotateZ(Math.PI / 2); return t; };
  const W = [[-.84, -1.85, .35, .34], [.84, -1.85, .35, .34], [-.82, 1.55, .37, .43], [.82, 1.55, .37, .43]].map(([x, z, r, w]) => { const pv = new THREE.Group(), wh = new THREE.Group(); pv.position.set(x, r, z); pv.add(wh); b.add(pv); wh.add(new THREE.Mesh(tyreG(r, w), tyreM)); const rim = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, w - .02, 14), rimM); rim.rotation.z = Math.PI / 2; wh.add(rim); const ring = new THREE.Mesh(new THREE.TorusGeometry(r - .07, .014, 4, 28), wallM); ring.rotation.y = Math.PI / 2; ring.position.x = Math.sign(x) * (w / 2 - .005); wh.add(ring); const sp = new THREE.Mesh(new THREE.BoxGeometry(.02, .26, .05), wallM); sp.position.x = Math.sign(x) * (w / 2 - .004); wh.add(sp); return { pv, wh }; });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 6.2), blobM); blob.rotation.x = -Math.PI / 2; blob.renderOrder = 2; const sh = new THREE.Group(); sh.add(blob); scene.add(sh);
  let glow = null; if (mine) { glow = new THREE.Mesh(new THREE.PlaneGeometry(.22, 6), glowM); glow.rotation.x = -Math.PI / 2; glow.position.set(0, .03, 2.4 + 3); glow.renderOrder = 3; g.add(glow); }
  // 글씨: 뒷날개에 팀 이름, 엔진 덮개 옆과 코에 번호
  const no = LIVERY.indexOf(lv) * 7 % 90 + 3, txt = (w, h, f) => new THREE.MeshBasicMaterial({ map: cvT(w, h, f, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const wingT = txt(512, 96, (q, w, h) => { q.fillStyle = '#fff'; q.font = 'italic 900 70px "Arial Black",Pretendard,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('NAERIMAK', w / 2, h / 2 + 4); });
  const wp = new THREE.Mesh(new THREE.PlaneGeometry(.98, .18), wingT); wp.position.set(0, .955, 2.372); b.add(wp); const wp2 = wp.clone(); wp2.rotation.y = Math.PI; wp2.position.z = 2.028; b.add(wp2);
  const numT = txt(128, 128, (q, w, h) => { q.fillStyle = lv.acc; q.beginPath(); q.arc(64, 64, 58, 0, TAU); q.fill(); q.fillStyle = '#fff'; q.font = '900 74px "Arial Black",Pretendard,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(no, 64, 70); });
  for (const e of [-1, 1]) { const n = new THREE.Mesh(new THREE.PlaneGeometry(.34, .34), numT); n.position.set(e * .222, .82, 1.05); n.rotation.y = e * Math.PI / 2; b.add(n); }
  const nn = new THREE.Mesh(new THREE.PlaneGeometry(.22, .22), numT); nn.rotation.x = -Math.PI / 2 + .12; nn.position.set(0, .56, -2.0); b.add(nn);
  b.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } }); if (mine) g.traverse(o => o.layers.set(1)); if (glow) glow.layers.set(0);
  scene.add(g); return { g, b, W, rl, lm, sh, glow };
}

// ── 흩날림: 풀밭 흙, 타이어 연기 ──
const PN = 300, dust = (() => { const g = new THREE.BufferGeometry(), A = { position: new Float32Array(PN * 3), col: new Float32Array(PN * 4), sz: new Float32Array(PN) }; for (const k in A) g.setAttribute(k, new THREE.BufferAttribute(A[k], k === 'position' ? 3 : k === 'col' ? 4 : 1)); const P = Array.from({ length: PN }, () => ({ l: 0, p: v(), v: v() })); let i = 0, m;
  return { init(map) { m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: map }, h: { value: 1 } }, vertexShader: 'attribute vec4 col;attribute float sz;uniform float h;varying vec4 c;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(sz*h/-p.z,h*.35);c.a*=smoothstep(.4,1.6,-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform sampler2D m;varying vec4 c;void main(){gl_FragColor=vec4(c.rgb,c.a*texture2D(m,gl_PointCoord).a);}' })); m.frustumCulled = false; m.renderOrder = 10; scene.add(m); },
    add(p, vel, s, l, c, a) { const q = P[i = (i + 1) % PN]; q.p.copy(p); q.v.copy(vel); q.s = s; q.l = q.L = l; q.c = c; q.a = a; },
    step(dt) { for (let j = 0; j < PN; j++) { const q = P[j]; if (q.l <= 0) { A.col[j * 4 + 3] = 0; continue; } q.l -= dt; q.v.y -= 2.5 * dt; q.v.multiplyScalar(1 - 1.6 * dt); q.p.addScaledVector(q.v, dt); const k = clamp(q.l / q.L, 0, 1); A.position.set([q.p.x, q.p.y, q.p.z], j * 3); A.col.set([q.c[0], q.c[1], q.c[2], q.a * k], j * 4); A.sz[j] = q.s * (2 - k); } for (const k in g.attributes) g.attributes[k].needsUpdate = true; if (m) m.material.uniforms.h.value = rt.height / (2 * Math.tan(cam.fov * Math.PI / 360)); } }; })();
const DIRT = [.42, .36, .22], SMOKE = [.85, .85, .86];
const puff = (r, c, a, sz = 1) => { const s = md(r.d), f = fwd(s), p = pos(s - 1.6, r.u + (Math.random() - .5) * 1.6); p.y += .25; const vel = f.multiplyScalar(r.v * (.35 + Math.random() * .3)); vel.x += (Math.random() - .5) * 3; vel.z += (Math.random() - .5) * 3; vel.y = 1 + Math.random() * 2.5; dust.add(p, vel, sz * (1.2 + Math.random()), .6 + Math.random() * .6, c, a); };

// ── 소리: 엔진은 톱니파를 깎아 만들고, 부딪는 소리와 관중은 녹음을 쓴다 ──
const au = { A: null, on: localStorage.getItem('naerimak-mute') !== '1', B: {} };
function audioStart() {
  if (au.A) { au.A.resume(); return; } try { au.A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } const A = au.A;
  const cp = A.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; au.out = A.createGain(); au.out.gain.value = au.on ? .7 : 0; au.out.connect(cp).connect(A.destination);
  const cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 2.2); }
  const eng = (g0) => { const shaper = A.createWaveShaper(); shaper.curve = cv; const o1 = A.createOscillator(), o2 = A.createOscillator(), o3 = A.createOscillator(), mx = A.createGain(), lp = A.createBiquadFilter(), g = A.createGain(), pan = A.createStereoPanner ? A.createStereoPanner() : A.createGain(); o1.type = 'sawtooth'; o2.type = 'sawtooth'; o3.type = 'square'; const g3 = A.createGain(); g3.gain.value = .25; o1.connect(mx); o2.connect(mx); o3.connect(g3).connect(mx); mx.gain.value = .5; lp.type = 'lowpass'; lp.Q.value = 2; mx.connect(shaper).connect(lp); lp.connect(g); g.gain.value = 0; g.connect(pan).connect(au.out); for (const o of [o1, o2, o3]) o.start(); return { o1, o2, o3, lp, g, pan, g0 }; };
  au.me = eng(.2); au.ai = eng(.12);
  const n = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = (type, f, q) => { const s = A.createBufferSource(), bq = A.createBiquadFilter(), g = A.createGain(); s.buffer = n; s.loop = true; bq.type = type; bq.frequency.value = f; bq.Q.value = q; g.gain.value = 0; s.connect(bq).connect(g).connect(au.out); s.start(0, Math.random()); return { b: bq, g }; };
  au.wind = loop('bandpass', 500, .5); au.grit = loop('bandpass', 700, .7); au.kerb = loop('lowpass', 140, 2);
  for (const k of ['bump1.wav', 'bump2.wav', 'crash.wav', 'cheers.m4a']) fetch('a/' + k).then(r => r.arrayBuffer()).then(b => A.decodeAudioData(b, x => au.B[k.split('.')[0]] = x, () => { })).catch(() => { });
}
const aset = (p, x, t = .05) => p.setTargetAtTime(x, au.A.currentTime, t);
function play(n, g = 1, rate = 1, off = 0, dur) { const A = au.A; if (!A || !au.B[n]) return; const s = A.createBufferSource(), q = A.createGain(); s.buffer = au.B[n]; s.playbackRate.value = rate * (.95 + Math.random() * .1); q.gain.setValueAtTime(0, A.currentTime); q.gain.linearRampToValueAtTime(g, A.currentTime + .03); s.connect(q).connect(au.out); s.start(A.currentTime, off, dur); if (dur) q.gain.setTargetAtTime(0, A.currentTime + dur - .6, .25); }
function beep(hi) { const A = au.A; if (!A) return; const t = A.currentTime, o = A.createOscillator(), q = A.createGain(), d = hi ? .7 : .25; o.type = 'triangle'; o.frequency.value = hi ? 1046 : 523; q.gain.setValueAtTime(.25, t); q.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(q).connect(au.out); o.start(t); o.stop(t + d); }
const engSet = (e, rpm, thr, gain, pan = 0) => { const f = rpm / 60 * 1.5; aset(e.o1.frequency, f, .03); aset(e.o2.frequency, f * 1.007 * .5, .03); aset(e.o3.frequency, f * 2, .03); aset(e.lp.frequency, 500 + thr * 2600 + rpm * .12, .05); aset(e.g.gain, gain * e.g0 * (.45 + thr * .55), .04); if (e.pan.pan) aset(e.pan.pan, pan, .1); };

// ── 경주 ──
const DIFF = [{ ai: .9, lo: -.1, hi: .04, assist: .5, name: '쉬움' }, { ai: .965, lo: -.06, hi: .07, assist: 7, name: '보통' }, { ai: 1.0, lo: -.03, hi: .1, assist: Infinity, name: '어려움' }];
let diff = +(localStorage.getItem('circuit-diff') ?? 1), D = DIFF[diff] || DIFF[1];
const SA = 4.5, SB = .085, CF = .2, TOP = 92, GEAR = [0, 21, 32, 43, 53, 63, 73, 83, 999];
// 굽이마다 낼 수 있는 빠르기: 핸들을 끝까지 꺾어 버틸 수 있는 빠르기에서, 앞쪽 굽이에 맞춰 미리 줄인다
const plan = (cap, dec) => { const o = new Float32Array(N1); for (let i = 0; i < L; i++) { const k = KM[i], a = CF * k, b = SB * cap, c = SA * cap; o[i] = k < 1e-5 ? TOP : Math.min(TOP, (b + Math.sqrt(b * b + 4 * a * c)) / (2 * a)); } for (let p = 0; p < 2; p++) for (let i = L - 1; i >= 0; i--) { const j = wi(i + 1); o[i] = Math.min(o[i], Math.sqrt(o[j] * o[j] + 2 * dec)); } o[L] = o[0]; return o; };
const VAI = plan(.9, 27), VME = plan(1, 30);
let cars = [], me, state = 'load', T = 0, count = 0, shake = 0, kick = 0, hit = 0, orbit = 0, camA = 0, camU = 0, camY = 0, fov = 80, lastRank = 0, flash = 0;
const inp = { l: 0, r: 0, brk: 0, x: 0 }; let auto = false;
const ME = 5; // 내 출발 자리(6번째)
function reset() {
  cars.forEach((r, i) => { const slot = i === 0 ? ME : i <= ME ? i - 1 : i, d = -12 - slot * 7.5, u = slot % 2 ? 2.6 : -2.6; Object.assign(r, { slot, d, u, v: 0, vu: 0, st: 0, y: ty(d), brk: 0, ab: 0, surf: 0, gear: 1, rpm: 4000, lap: 0, lapT: 0, laps: [], done: 0, draft: 0, pw: 1, skill: i ? [1.0, .992, .985, .978, .97, .963, .955][i - 1] : 1, sd: i * 1.7, hitT: -9 }); });
  T = 0; shake = kick = hit = 0; lastRank = 0; camU = me.u; camA = hd(me.d); camY = 0; flash = 0;
}
const say = (t, small) => { const e = $('#say'); e.textContent = t; e.classList.toggle('s', !!small); e.classList.remove('p'); void e.offsetWidth; e.classList.add('p'); };
const sdiff = (a, b) => { const d = a.d - b.d; return d - Math.round(d / L) * L; };
function surface(r) { const s = md(r.d), au_ = Math.abs(r.u), left = r.u < 0; if (au_ <= HW) return 0; if (au_ < HW + KW && zoneAt(KERB, s)) return 1; if (au_ < RO && zoneAt(left ? RUNL : RUNR, s) && !pit(s)) return 2; return 3; }
function step(r, x, brk, dt) {
  const s = md(r.d), k = kap(s), sf = r.surf = surface(r);
  const top = [TOP, TOP - 6, TOP - 20, 30][sf] * r.pw * (1 + r.draft * .06);
  if (brk) r.v = Math.max(0, r.v - (sf === 3 ? 18 : 34) * dt); else if (r.v < top) r.v += 15.5 * (1 - (r.v / top) ** 2) * dt + (r.v < 8 ? 6 * dt : 0);
  if (r.v > top) r.v -= (sf === 3 ? 26 : 8) * dt; r.v = Math.max(0, r.v - grade(s) * 5 * dt);
  const grip = sf === 3 ? .55 : sf === 2 ? .9 : 1, lv = Math.min(1, r.v / 8);
  const vuT = (x * (SA + r.v * SB) * grip - k * r.v * r.v * CF) * lv; r.vu = clamp(ease(r.vu, vuT, sf === 3 ? 3 : 6.5, dt), -16, 16);
  r.u += r.vu * dt; r.d += r.v * dt;
  const B = r.u < 0 ? at(BL, s) : at(BR, s); if (Math.abs(r.u) > B - 1) { const e = Math.sign(r.u), im = Math.abs(r.vu); r.u = e * (B - 1); r.vu = -e * Math.min(4, im * .35 + .5); r.v *= im > 4 ? .8 : .97; if (r === me && T - r.hitT > .25) { r.hitT = T; shake = Math.max(shake, .6 + im * .1); hit = .25; play(im > 6 ? 'crash' : 'bump1', Math.min(1.2, .3 + im * .1), .9); navigator.vibrate?.(Math.min(90, 20 + im * 8)); } }
  r.st = ease(r.st, x, 10, dt);
  // 기어와 회전수
  let g = 1; while (g < 8 && r.v > GEAR[g]) g++; if (g !== r.gear) { if (r === me && g > r.gear && !brk) flash = .07; r.gear = g; } const lo = GEAR[g - 1] * .82, hi = GEAR[g]; r.rpm = clamp(5200 + (r.v - lo) / Math.max(1, Math.min(hi, 95) - lo) * 6800, 4200, 12400);
  // 랩
  const lp = Math.floor(r.d / L); if (r.d > 0 && lp > r.lap) { r.lap = lp; const t = T - r.lapT; r.laps.push(t); r.lapT = T; if (r === me) lapDone(lp, t); } if (!r.done && r.d >= LAPS * L) { r.done = T; if (r === me) finish(); }
  if (sf === 3 && r.v > 8 && Math.random() < dt * 40) puff(r, DIRT, .55, 1.1); if (brk && r.v > 30 && r === me && Math.random() < dt * 6) puff(r, SMOKE, .18, .8);
}
// 다른 차: 굽이 안쪽을 타고, 앞차가 느리면 옆으로 비켜 추월한다
function brain(r) {
  const s = md(r.d), la = r.v * .55 + 10, s1 = md(r.d + la);
  let w = clamp(kap(s1) * 110, -1, 1) * (HW - 1.7) + Math.sin(r.d * .004 + r.sd) * .9;
  for (const o of cars) { if (o === r) continue; const ds = sdiff(o, r); if (ds > 0 && ds < 20 && Math.abs(o.u - r.u) < 2.4 && r.v > o.v - 1.5) { const side = o.u > .5 ? -1 : o.u < -.5 ? 1 : (r.sd % 2 > 1 ? 1 : -1); w = o.u + side * 2.7; } }
  w = clamp(w, -HW + 1.1, HW - 1.1); const need = kap(s) * r.v * r.v * CF;
  return clamp(((w - r.u) * 1.5 + need - r.vu * .3) / (SA + r.v * SB), -1, 1);
}
function aiSpeed(r) { const s = md(r.d); let vt = Math.min(at(VAI, s + 3), TOP) * r.skill * D.ai; if (!me.done) vt *= 1 + clamp(sdiff(me, r) / 350, D.lo, D.hi); r.pw = vt / TOP * 1.08; return r.v > vt + .8; }
function race(dt) {
  T += dt;
  const xm = auto ? brain(me) : inp.l || inp.r ? clamp(inp.r - inp.l, -1, 1) : tiltX(); inp.x = ease(inp.x, xm, xm ? 8 : 12, dt);
  for (const r of cars) {
    if (r === me && !me.done && !auto) { const vp = at(VME, md(r.d) + 4); me.ab = me.v > vp + D.assist ? 1 : 0; me.brk = inp.brk || me.ab; me.pw = 1; step(me, inp.x, me.brk, dt); }
    else { const b = aiSpeed(r); r.brk = b; step(r, brain(r), b, dt); }
  }
  // 차끼리: 옆으로 밀고, 뒤차는 앞차에 막힌다
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) { const a = cars[i], b = cars[j], ds = sdiff(a, b), du = a.u - b.u; if (Math.abs(ds) < 4.7 && Math.abs(du) < 1.95) { const n = du >= 0 ? 1 : -1, pen = 1.95 - Math.abs(du); a.u += n * pen * .5; b.u -= n * pen * .5; a.vu += n * 1.4; b.vu -= n * 1.4; const rear = ds < 0 ? a : b, front = rear === a ? b : a; if (rear.v > front.v) { const dv = rear.v - front.v; rear.v = front.v - .3; front.v += Math.min(1, dv * .2); if (rear === me || front === me) { if (T - me.hitT > .3) { me.hitT = T; shake = Math.max(shake, .4 + dv * .06); hit = .15; play('bump2', Math.min(1, .3 + dv * .08), 1.1); navigator.vibrate?.(30); } } } } }
  // 슬립스트림: 앞차 바로 뒤에 붙으면 빨라진다
  let df = 0; for (const o of cars) { if (o === me) continue; const ds = sdiff(o, me); if (ds > 4 && ds < 34 && Math.abs(o.u - me.u) < 1.7 && me.v > 40) df = 1; } me.draft = ease(me.draft, df, df ? 2 : 4, dt);
  if (state === 'go' && !me.done) { const n = rank(); if (lastRank && n < lastRank && T > 3) say(`${n}위!`, true); lastRank = n; }
}
function lapDone(lp, t) { if (lp >= LAPS) return; const lk = 'circuit-lap-' + MD.id, best = +localStorage.getItem(lk) || 0; if (!auto && (!best || t < best)) localStorage.setItem(lk, t); say(lp === LAPS - 1 ? '마지막 바퀴' : `${lp + 1}바퀴째`, true); play('cheers', .35, 1, 27.45, 3); }
const fmt = t => `${t / 60 | 0}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const rank = () => 1 + cars.filter(o => o !== me && (me.done ? o.done && o.done < me.done : o.done || o.d > me.d)).length;
function finish() { const n = rank(); state = 'end'; play('cheers', n <= 3 ? 1 : .6, 1, n === 1 ? .1 : 27.45, n === 1 ? 9 : 5); const t = me.done, key = `circuit-best-${MD.id}-${diff}`, old = +localStorage.getItem(key) || 0; if (!auto && (!old || t < old)) localStorage.setItem(key, t); const bl = Math.min(...me.laps); $('#place').textContent = n + '등'; $('#time').innerHTML = `기록 ${fmt(t)}${old && t >= old ? ` <small>(최고 ${fmt(old)})</small>` : old ? ' · 새 기록!' : ''}<br>가장 빠른 바퀴 ${fmt(bl)}`; say(n === 1 ? '우승!' : n + '등'); setTimeout(() => { if (state === 'end') { body.classList.remove('run'); body.classList.add('done'); } }, 2600); }

// ── 그리기 ──
const f = v(), rr = v(), up = v(), t1 = v(), t2 = v(), m4 = new THREE.Matrix4(), UP = v(0, 1, 0);
function place(r, dt) {
  const s = md(r.d), a = hd(s), yaw = Math.atan2(r.vu, Math.max(8, r.v)) * .85 + r.st * .04; pos(s, r.u, r.g.position); r.y = r.g.position.y; const gr = grade(s);
  f.set(Math.sin(a + yaw), gr, -Math.cos(a + yaw)).normalize(); rr.crossVectors(f, UP).normalize(); up.crossVectors(rr, f); m4.makeBasis(rr, up, t1.copy(f).negate()); r.g.quaternion.setFromRotationMatrix(m4);
  const sf = r.surf, rough = sf === 3 ? .05 : sf === 1 ? .018 : 0; r.b.position.y = rough ? (Math.random() - .5) * rough * Math.min(1, r.v / 20) : 0; r.b.rotation.z = clamp(-kap(s) * r.v * r.v * .0009, -.03, .03); r.b.rotation.x = r.brk ? .012 : -.006 * (r.v > 10 ? 1 : 0);
  for (let i = 0; i < 4; i++) { r.W[i].wh.rotation.x -= r.v * dt / .36; if (i < 2) r.W[i].pv.rotation.y = -r.st * .32; }
  r.sh.position.copy(r.g.position); r.sh.position.y += .03; r.sh.rotation.set(0, -a - yaw, 0);
  const lit = r.brk ? 1 : .55 + .45 * (Math.sin(T * 18 + r.sd) > 0 ? 1 : 0); r.lm.color.setRGB(1.6 * lit + .2, .12 * lit, .08 * lit); if (r.glow) r.glow.material.opacity = .08 + lit * .16;
}
let tt = 0; const n3 = () => Math.sin(tt * 71.3) * .6 + Math.sin(tt * 113.7 + 1.3) * .4;
function view(dt) {
  const r = me, s = md(r.d), sp = clamp(r.v / TOP, 0, 1.1); tt += dt; skyM.uniforms.t.value = tt;
  const a = hd(s) + Math.atan2(r.vu, Math.max(10, r.v)) * .5; camA += adiff(a - camA) * (1 - Math.exp(-6 * dt)); camU = ease(camU, r.u, 5.5, dt);
  const asp = W / H, portrait = asp < 1, back = 5.5 + sp * .4, hgt = 1.12 - sp * .06, F = t1.set(Math.sin(camA), 0, -Math.cos(camA)), R = t2.set(Math.cos(camA), 0, Math.sin(camA));
  const p = r.g.position, cx = p.x - F.x * back + R.x * (camU - r.u) * .5, cz = p.z - F.z * back + R.z * (camU - r.u) * .5, gy = ty(s - back) + hgt; camY = ease(camY || gy, Math.max(gy, p.y + hgt * .8), 8, dt);
  const sh = shake * .06 + (r.surf === 3 ? .04 : r.surf === 1 ? .015 : 0) * Math.min(1, r.v / 25);
  cam.position.set(cx + n3() * sh, camY + Math.sin(tt * 53) * sh, cz + Math.sin(tt * 61) * sh);
  const la = 14, lk = v(p.x + F.x * la, p.y + .62 - kick * .2 + (grade(s + 8) - grade(s)) * 6, p.z + F.z * la);
  let fw = (portrait ? mix(80, 98, sp) : mix(56, 70, sp)) + r.draft * 3 + kick * 3;
  if (state === 'menu' || state === 'end') { orbit += dt * (state === 'menu' ? .18 : .25); const o = state === 'menu' ? 2.6 + Math.sin(orbit) * .5 : Math.PI + orbit, rd = state === 'menu' ? 7.5 : 8.5; cam.position.set(p.x + Math.sin(a + o) * rd, p.y + (state === 'menu' ? 1.6 : 2.4), p.z - Math.cos(a + o) * rd); lk.set(p.x, p.y + .6, p.z); fw = portrait ? 66 : 46; }
  cam.lookAt(lk); if (state !== 'menu' && state !== 'end') cam.rotateZ(clamp(kap(s) * r.v * r.v * .0011, -.07, .07) + n3() * sh * .15);
  fov = ease(fov, fw, 4, dt); cam.fov = fov; cam.aspect = asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); dome.position.copy(cam.position);
  shake = ease(shake, 0, 4, dt); kick = ease(kick, 0, 4, dt); hit = Math.max(0, hit - dt); flash = Math.max(0, flash - dt);
  const kb = state === 'go' || state === 'end' ? clamp((r.v - 22) / 55, 0, 1) : 0; post.uniforms.b.value = ease(post.uniforms.b.value, kb * (portrait ? .13 : .095) * (1 + r.draft * .25) + kick * .04, 6, dt); post.uniforms.vg.value = .22 + kb * .18; post.uniforms.c.value.set(.5 + clamp(adiff(hd(s + 30) - hd(s)) * .35, -.12, .12), portrait ? .58 : .55); post.uniforms.ex.value = .97;
  $('#hit').style.opacity = Math.min(.8, hit * 3);
  dust.step(dt);
  if (au.A) { const thr = state === 'go' && T > 0 && !r.brk ? 1 : state === 'go' && count > 0 && inp.rev ? .8 : 0, rpm = state === 'go' && T <= 0 ? 4200 + (inp.rev ? 6500 : 0) : r.rpm; engSet(au.me, rpm * (flash > 0 ? .9 : 1), thr, state === 'menu' ? .5 : 1); let nb = null, nd = 1e9; for (const o of cars) { if (o === me) continue; const d = Math.abs(sdiff(o, me)) + Math.abs(o.u - me.u); if (d < nd) { nd = d; nb = o; } } if (nb) engSet(au.ai, nb.rpm, nb.brk ? 0 : 1, state === 'menu' ? .25 : clamp(1.4 / (1 + nd / 9), 0, 1), clamp((nb.u - me.u) / 6, -.8, .8)); const k = r.v / TOP; aset(au.wind.b.frequency, 300 + k * 1500); aset(au.wind.g.gain, k * k * .35); aset(au.grit.g.gain, r.surf === 3 ? Math.min(1, r.v / 20) * .5 : r.surf === 2 ? k * .12 : 0); aset(au.kerb.g.gain, r.surf === 1 ? Math.min(1, r.v / 20) * 1.2 : 0, .02); }
}
// ── 미니맵 ──
const mini = { c: $('#mini'), n: 0 };
function miniBuild() { const cv = mini.c, d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth || 118, h = cv.clientHeight || 96; cv.width = w * d; cv.height = h * d; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < L; i += 5) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); } const pad = 9 * d, k = Math.min((cv.width - pad * 2) / (x1 - x0), (cv.height - pad * 2) / (z1 - z0)), ox = (cv.width - (x1 - x0) * k) / 2 - x0 * k, oy = (cv.height - (z1 - z0) * k) / 2 - z0 * k; mini.tf = (x, z) => [x * k + ox, z * k + oy]; mini.d = d;
  const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const g = o.getContext('2d'); g.fillStyle = 'rgba(8,10,16,.45)'; g.beginPath(); g.roundRect(0, 0, o.width, o.height, 12 * d); g.fill(); g.lineJoin = 'round'; for (const [lw, c] of [[5, 'rgba(0,0,0,.45)'], [2.4, 'rgba(255,255,255,.92)']]) { g.strokeStyle = c; g.lineWidth = lw * d; g.beginPath(); for (let i = 0; i <= L; i += 5) { const [px, py] = mini.tf(X[Math.min(i, L)], Z[Math.min(i, L)]); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.stroke(); } const [sx, sy] = mini.tf(X[0], Z[0]); g.fillStyle = '#fff'; g.fillRect(sx - 1.5 * d, sy - 5 * d, 3 * d, 10 * d); mini.bg = o; }
function miniDraw() { if (!mini.bg) return; const cv = mini.c, g = cv.getContext('2d'), d = mini.d; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(mini.bg, 0, 0); for (const r of [...cars.filter(o => o !== me), me]) { const s = md(r.d), [x, y] = mini.tf(at(X, s), at(Z, s)); g.fillStyle = r === me ? '#ff3b30' : LIVERY[cars.indexOf(r)].main; g.strokeStyle = r === me ? '#fff' : 'rgba(0,0,0,.6)'; g.lineWidth = (r === me ? 1.8 : 1.1) * d; g.beginPath(); g.arc(x, y, (r === me ? 4.4 : 2.9) * d, 0, TAU); g.fill(); g.stroke(); } }
const el = { r: $('#rank'), l: $('#lap'), s: $('#spd span'), g: $('#spd i'), b: $('#brk'), dr: $('#draft') }; let hr = 0, hs = -1;
function hud() { if (++mini.n % 2 === 0) miniDraw(); const n = rank(); if (n !== hr) { hr = n; el.r.innerHTML = `${n}<small>/ ${cars.length}</small>`; } const k = Math.round(me.v * 3.6); if (k !== hs) { hs = k; el.s.textContent = k; el.g.textContent = me.v < .5 ? 'N' : me.gear; } const lp = clamp(me.lap + 1, 1, LAPS), lt = T > 0 ? T - me.lapT : 0, bl = me.laps.length ? Math.min(...me.laps) : 0; el.l.innerHTML = `<b>${lp}</b> / ${LAPS} 바퀴<span>${fmt(Math.max(0, lt))}${bl ? ' · 최고 ' + fmt(bl) : ''}</span>`; el.b.classList.toggle('auto', !!me.ab && !inp.brk); el.dr.classList.toggle('on', me.draft > .5); }
// 출발 신호: 빨간 불 다섯이 하나씩 켜지고 한꺼번에 꺼지면 출발
const lightsEl = [...document.querySelectorAll('#lights i')]; let outAt = 5;
function lights(n) { lightsEl.forEach((e, i) => e.classList.toggle('r', i < n)); LAMPS.forEach((o, i) => o.material.color.setRGB(i < n ? 3 : .14, i < n ? .1 : .02, i < n ? .06 : .02)); }
function tick(dt) {
  if (state === 'go' || state === 'end') {
    if (count > 0) { const c0 = count; count += dt; const n0 = Math.min(5, Math.floor(c0 / .8)), n1 = Math.min(5, Math.floor(count / .8)); if (n1 > n0) { lights(n1); beep(0); } if (count >= outAt) { count = 0; lights(0); $('#lights').classList.remove('on'); say('출발!'); beep(1); play('cheers', .7, 1, 33.1, 5); T = 0; kick = .6; for (const r of cars) r.v = r === me ? 2 : 1.5 + Math.random(); } }
    else { let d = dt; while (d > 0) { const h = Math.min(d, 1 / 120); race(h); d -= h; } }
    hud();
  }
  for (const r of cars) place(r, dt); view(dt);
}
const draw = () => { renderer.info.reset(); if (me) { const p = me.g.position, k = 32 / 2048; sun.target.position.set(Math.round(p.x / k) * k, Math.round(p.y / k) * k, Math.round(p.z / k) * k); sun.position.copy(sun.target.position).addScaledVector(SUN, 60); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; } cam.layers.set(0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.clear(); renderer.toneMapping = THREE.NoToneMapping; renderer.render(pScene, pCam); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = post.uniforms.ex.value; dome.visible = false; cam.layers.set(1); renderer.render(scene, cam); dome.visible = true; cam.layers.set(0); };
// 느린 폰은 그림 크기를 줄인다. 크기를 바꾸면 화면이 지워지므로 그리기 전에 바꾼다
let paused = false, last = 0, acc = 0, frames = 0, slowF = 0; function loop(now) { requestAnimationFrame(loop); if (paused) return; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  acc += dt; frames++; if (acc > .7) { const ms = acc / frames * 1000; if (document.visibilityState === 'visible') { if (ms > 19.5 && pr > .8) { pr = Math.max(.8, pr * .9); size(); slowF++; } else if (ms < 17.2 && pr < maxPR && slowF < 3 && frames > 38) { pr = Math.min(maxPR, pr * 1.08); size(); } } acc = frames = 0; }
  tick(dt); draw(); }
// ── 조작: 화면 왼쪽·오른쪽 누르기, 화살표, 폰 기울이기. 가운데 단추와 아래 화살표는 브레이크 ──
const touch = new Map(), key = {}, setT = () => { inp.l = inp.r = 0; for (const x of touch.values()) x < W / 2 ? inp.l = 1 : inp.r = 1; if (key.ArrowLeft || key.KeyA) inp.l = 1; if (key.ArrowRight || key.KeyD) inp.r = 1; inp.rev = touch.size > 0 || inp.brk; };
const tilt = { on: localStorage.getItem('naerimak-tilt') !== '0', ok: 0, a: 0, n: null, t: 0, ask: 0 };
addEventListener('deviceorientation', e => { if (e.beta == null || e.gamma == null) return; const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180, an = (((screen.orientation?.angle ?? window.orientation ?? 0) % 360) + 360) % 360 * Math.PI / 180, d = -Math.cos(b) * Math.sin(g) * Math.cos(an) - Math.sin(b) * Math.sin(an); tilt.a = Math.asin(clamp(-d, -1, 1)) * 180 / Math.PI; tilt.ok = 1; tilt.t = performance.now(); if (tilt.n === null && state === 'go') tilt.n = tilt.a; });
const tiltX = () => { if (!tilt.on || !tilt.ok || tilt.n === null || performance.now() - tilt.t > 600) return 0; const d = tilt.a - tilt.n, m = Math.abs(d); return Math.sign(d) * clamp((m - 3) / 20, 0, 1); };
const askTilt = () => { if (tilt.ask || !tilt.on) return; tilt.ask = 1; const R = window.DeviceOrientationEvent; if (R && typeof R.requestPermission === 'function') R.requestPermission().catch(() => { }); };
const showTilt = () => $('#tilt').classList.toggle('off', !tilt.on); $('#tilt').onclick = () => { tilt.on = !tilt.on; localStorage.setItem('naerimak-tilt', tilt.on ? '1' : '0'); if (tilt.on) { tilt.ask = 0; askTilt(); } showTilt(); $('#tilt').blur(); }; showTilt();
const cv = $('#c'); cv.addEventListener('pointerdown', e => { touch.set(e.pointerId, e.clientX); setT(); }); cv.addEventListener('pointermove', e => { if (touch.has(e.pointerId)) { touch.set(e.pointerId, e.clientX); setT(); } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { touch.delete(e.pointerId); setT(); });
const brake = a => { inp.brk = a; el.b.classList.toggle('on', !!a); setT(); }; el.b.addEventListener('pointerdown', e => { e.preventDefault(); try { el.b.setPointerCapture(e.pointerId); } catch { } brake(1); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.b.addEventListener(n, () => brake(0));
addEventListener('keydown', e => { if (e.repeat) return; key[e.code] = 1; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if ((e.code === 'Enter' || e.code === 'Space') && (state === 'menu' || body.classList.contains('done'))) { go(); return; } if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'KeyS') brake(1); setT(); });
addEventListener('keyup', e => { key[e.code] = 0; if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'KeyS') brake(0); setT(); }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { touch.clear(); for (const k in key) key[k] = 0; brake(0); });
document.addEventListener('visibilitychange', () => { paused = document.hidden; last = 0; if (au.A) document.hidden ? au.A.suspend() : au.A.resume(); });
const showMute = () => { if (au.out) au.out.gain.setTargetAtTime(au.on ? .7 : 0, au.A.currentTime, .05); $('#mute .w').setAttribute('d', au.on ? 'M15.5 8.8a4.5 4.5 0 0 1 0 6.4M18.3 6a8.5 8.5 0 0 1 0 12' : 'M16 9.5l5 5M21 9.5l-5 5'); }; $('#mute').onclick = () => { au.on = !au.on; localStorage.setItem('naerimak-mute', au.on ? '0' : '1'); showMute(); $('#mute').blur(); }; showMute();
const full = () => { const d = document.documentElement; if (!matchMedia('(pointer:coarse)').matches || document.fullscreenElement || document.webkitFullscreenElement) return; const fq = d.requestFullscreen || d.webkitRequestFullscreen; try { fq?.call(d, { navigationUI: 'hide' })?.catch?.(() => { }); } catch { } };
function go() { if (state === 'load') return; audioStart(); askTilt(); full(); tilt.n = null; reset(); mode('run'); state = 'go'; count = .001; outAt = 4.0 + .5 + Math.random() * .9; lights(0); $('#lights').classList.add('on'); document.activeElement?.blur(); }
// 처음 화면: 자전거 게임으로 가거나 이 서킷 메뉴로 돌아온다
$('#start').onclick = () => go(); $('#again').onclick = () => go();
$('#back2').onclick = () => { if (state !== 'end') return; state = 'menu'; reset(); mode(''); };
$('#games [data-g=bike]').onclick = () => { localStorage.setItem('naerimak-game', 'bike'); location.href = './?game=bike'; }; localStorage.setItem('naerimak-game', 'circuit');
document.querySelector('.sub').textContent = `${MD.name} · ${LAPS}바퀴 · 8대`;
// 서킷 고르기: 길을 처음부터 다시 지어야 하니 페이지를 새로 연다
{ const sg = $('#cmaps'); for (const c of CIRCUITS) { const b = document.createElement('button'); b.textContent = c.name; if (c === CM) b.className = 'on'; b.onclick = () => { if (c === CM || state !== 'menu') return; localStorage.setItem('circuit-map', c.id); location.href = `race.html?map=${c.id}`; }; sg.append(b); } }
const showDiff = () => { const sg = $('#diff'); sg.innerHTML = ''; DIFF.forEach((d, i) => { const b = document.createElement('button'); b.textContent = d.name; if (i === diff) b.className = 'on'; b.onclick = () => { diff = i; D = DIFF[i]; localStorage.setItem('circuit-diff', i); showDiff(); }; sg.append(b); }); }; showDiff();
const wait = () => new Promise(r => setTimeout(r, 0));
// ── 불러오기 ──
(async () => {
  let n = 0; const tk = () => { $('#load b i').style.width = Math.min(96, ++n * 2.2) + '%'; };
  try {
    await build(tk); cars = LIVERY.map((lv, i) => { const c = makeCar(lv, i === 0); return Object.assign(c, { i }); }); me = cars[0]; reset(); miniBuild();
    state = 'go'; count = 0; for (const s of [0, 500, 1000, 1500, 2000, 2500]) { me.d = s; for (const r of cars) if (r !== me) r.d = s + 10 + r.i * 6; for (const r of cars) place(r, .016); view(.016); draw(); tk(); await wait(); }
    reset(); state = 'menu'; mode(''); tick(.016); $('#load').style.opacity = 0; $('#load').style.pointerEvents = 'none'; requestAnimationFrame(loop);
  } catch (e) { console.error(e); $('#load p').textContent = '불러오지 못했어요. 인터넷을 확인하고 새로고침해 주세요.'; }
  if (/[?&]dev/.test(location.search)) window.G = { get cars() { return cars; }, get me() { return me; }, get state() { return state; }, get T() { return T; }, L, inp, go, renderer, cam, auto(x) { auto = x; }, pause(x) { paused = x; last = 0; }, set pr(x) { pr = x; size(); }, at(d, u = 0, vv = 70) { if (state !== 'go') go(); count = 0; lights(0); $('#lights').classList.remove('on'); T = 1; cars.forEach((r, i) => { r.d = d + (i ? 8 + i * 9 : 0); r.u = i ? ((i % 3) - 1) * 3 : u; r.v = vv; r.vu = 0; r.lap = Math.max(0, Math.floor(r.d / L)); }); camA = hd(md(me.d)); camU = me.u; camY = 0; }, run(k, dt = 1 / 60) { for (let i = 0; i < k; i++) tick(dt); draw(); } };
})();
