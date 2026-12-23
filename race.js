// 서킷: 솔숲 서킷을 세 바퀴 도는 포뮬러 경주. 차 뒤 낮은 카메라, 흐린 하늘, 빠를수록 화면 가장자리가 번진다
import * as THREE from 'three';
import { capPR, onQuality, mountBar } from './gq.js';
import { fbm, rnd, clamp, mix, ss } from './track.js';
import { CIRCUITS } from './maps.js';
const $ = q => document.querySelector(q), body = document.body, V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), TAU = Math.PI * 2, C = (r, g, b) => new THREE.Color(r, g, b);
const ease = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt)), adiff = d => Math.atan2(Math.sin(d), Math.cos(d));
const mode = c => { body.classList.remove('run', 'done'); if (c) body.classList.add(c); };
// 맵: 주소의 ?map= 또는 지난번 맵. 맵 파일은 maps/circuit 에 있다
const QS = new URLSearchParams(location.search), CM = CIRCUITS.find(c => c.id === (QS.get('map') || localStorage.getItem('circuit-map'))) || CIRCUITS[0], MD = (await CM.load()).def; localStorage.setItem('circuit-map', MD.id);
if (QS.has('d')) localStorage.setItem('circuit-diff', clamp(+QS.get('d') || 0, 0, 2));
// 맵마다 다른 풍경: 하늘, 해, 언덕 높이, 나무와 잔디 빛
const LK = Object.assign({ hdr: 'kl48', skyK: 1, fog: .0016, sun: [.555, .741, .377], sunC: [1, .96, .9], sunI: 2.4, amb: 1.1, hill: 34, pine: .8, tree: 1, leaf: null, grass: [1, 1, 1], canopy: [1, 1, 1] }, MD.look);
const ARC = !!MD.arcade, TOWN = MD.town || null; // 아케이드: 부스터, 점프대, 드리프트, 스포츠카. TOWN: 출발선 앞뒤의 마을 거리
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
const pit = s => !ARC && (s > L - 110 || s < 330), town = s => !!TOWN && (s > L - TOWN[0] || s < TOWN[1]);
// 아케이드: 곧은 길에 점프대(길 한쪽 절반), 돌다리. 돌다리 밑은 길가가 좁다
const straight = (s0, s1, k = .0018) => { for (let s = s0; s <= s1; s += 3) if (Math.abs(KV[wi(Math.round(s))]) > k) return false; return true; };
const RAMPS = [], BRIDGES = [];
if (ARC) { for (let s = 330; s < L - 320 && RAMPS.length < 3; s += 10) if (!town(s - 40) && !RAMPS.some(r => Math.abs(r.s0 - s) < 420) && straight(s - 30, s + 50, .004)) RAMPS.push({ s0: s, len: 10, h: 1.5, c: RAMPS.length % 2 ? -2.9 : 2.9, hw: 2.6 });
  for (let s = 380; s < L - 260 && BRIDGES.length < 2; s += 10) if (!town(s - 40) && !town(s + 40) && !BRIDGES.some(b => Math.abs(b - s) < 700) && !RAMPS.some(r => Math.abs(r.s0 - s) < 70) && straight(s - 40, s + 40, .003)) BRIDGES.push(s); }
const under = s => BRIDGES.some(b => Math.abs(md(s - b + L / 2) - L / 2) < 28);
for (let i = 0; i < L; i++) { let a = 0, b = 0, m = 0; for (let k = -45; k <= 45; k += 3) { const q = KV[wi(i + k)]; a = Math.max(a, q); b = Math.min(b, q); if (Math.abs(k) <= 24) m = Math.max(m, Math.abs(q)); } KERB[i] = m > .0045 ? 1 : 0; RUNL[i] = a > .004 ? 1 : 0; RUNR[i] = b < -.004 ? 1 : 0; if (town(i) || under(i)) RUNL[i] = RUNR[i] = 0; BL[i] = pit(i) ? 11.5 : town(i) ? 9.5 : under(i) ? 10.5 : RUNL[i] ? 17 : 15.5; BR[i] = pit(i) ? 15.5 : town(i) ? 9.5 : under(i) ? 10.5 : RUNR[i] ? 17 : 15.5; }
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
const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.95), sun = new THREE.DirectionalLight(C(...LK.sunC), LK.sunI), SUN = v(...LK.sun).normalize(); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 140 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 3; sun.shadow.camera.layers.enableAll(); scene.add(sun.target); hemi.color.setRGB(1, 1.01, 1.05); hemi.groundColor.setRGB(.42, .46, .36); scene.add(hemi, sun); hemi.layers.enableAll(); sun.layers.enableAll();
// 하늘: 실제로 찍은 하늘(Poly Haven HDRI)을 밝기를 눌러 담은 그림. 풀어서 밝은 해와 구름을 되살린다
const skyT = await new THREE.TextureLoader().loadAsync(`a/sky_${LK.hdr}.webp`); skyT.colorSpace = THREE.NoColorSpace; skyT.generateMipmaps = false; skyT.minFilter = THREE.LinearFilter; skyT.wrapS = THREE.RepeatWrapping;
const dec = y => { y = y <= .04045 ? y / 12.92 : Math.pow((y + .055) / 1.055, 2.4); y = Math.min(y, .996); return y / (1 - y); };
const skyAt = (v0, v1) => { const im = skyT.image, c = document.createElement('canvas'), w = 256, h = Math.round(256 * im.height / im.width); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h); const r0 = Math.round((1 - (v1 - .44) / .56) * h), r1 = Math.round((1 - (v0 - .44) / .56) * h), d = g.getImageData(0, r0, w, Math.max(1, r1 - r0)).data, o = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) o[k] += dec(d[i + k] / 255); return C(...o.map(x => x / (d.length / 4) * LK.skyK)); };
const HOR = skyAt(.5, .53), ZEN = skyAt(.75, 1); scene.fog.color.copy(HOR); scene.fog.density = LK.fog;
const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sky: { value: skyT }, k: { value: LK.skyK }, hz: { value: HOR } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D sky;uniform float k;uniform vec3 hz;varying vec3 p;
vec3 dec(vec3 y){y=mix(y/12.92,pow((y+.055)/1.055,vec3(2.4)),step(.04045,y));y=min(y,vec3(.996));return y/(1.-y);}
void main(){vec3 d=normalize(p);float u=atan(d.z,d.x)*.1591549+.5,v=asin(clamp(d.y,-1.,1.))*.3183099+.5;vec3 c=dec(texture2D(sky,vec2(u,max((v-.44)/.56,.003))).rgb)*k;c=mix(c,hz,smoothstep(.02,-.08,d.y));gl_FragColor=vec4(c,1.);}` });
hemi.color.copy(ZEN).multiplyScalar(1.1 / Math.max(.2, ZEN.r * .3 + ZEN.g * .59 + ZEN.b * .11)); hemi.intensity = LK.amb;
const dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 40, 24), skyM); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
{ const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), skyM)); const gr = new THREE.Mesh(new THREE.CircleGeometry(48, 24), new THREE.MeshBasicMaterial({ color: C(.1, .1, .085) })); gr.rotation.x = -Math.PI / 2; gr.position.y = -2; es.add(gr); scene.environment = pm.fromScene(es, .02).texture; scene.environmentIntensity = 1; }
// 마지막 한 장: 가장자리를 바깥으로 번지게 하고 빛을 눈에 맞춘다. 깊이도 써서 내 차는 따로 또렷하게 얹는다
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
const post = new THREE.ShaderMaterial({ depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, uniforms: { m: { value: rt.texture }, z: { value: rt.depthTexture }, b: { value: 0 }, ex: { value: 1 }, c: { value: new THREE.Vector2(.5, .6) }, vg: { value: .3 }, as: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D m,bl;uniform highp sampler2D z;uniform float b,ex,vg,as;uniform vec2 c;varying vec2 u;
float lz(vec2 q){float d=texture2D(z,q).r*2.-1.;return 1000./(5000.1-d*4999.9);}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 d=u-c,q=d*vec2(min(as,1.),min(1./as,1.))*2.;float r=smoothstep(.24,1.15,length(q));float Z=lz(u);r*=mix(1.,.12,smoothstep(30.,320.,Z));vec2 s=d*b*r;vec3 o=vec3(0.);
if(b*r>.002){float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));for(int i=0;i<10;i++){float k=(float(i)+j)/10.;o+=texture2D(m,u-s*k).rgb;}o/=10.;}else o=texture2D(m,u).rgb;
o=min(o,vec3(12.))+texture2D(bl,u).rgb*.4;o*=ex*(1.-vg*smoothstep(.45,1.5,length((u-.5)*2.)));o=aces(o);o=mix(vec3(dot(o,vec3(.3,.59,.11))),o,1.04);gl_FragColor=vec4(pow(max(o,0.),vec3(1./2.2)),1.);gl_FragDepth=texture2D(z,u).r;}` });
// 빛 번짐: 아주 밝은 곳(해, 반짝이는 차체)만 골라 작게 줄이며 흐린 다음 마지막 장에 얹는다
const bRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), bloomM = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { m: { value: rt.texture }, px: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D m;uniform vec2 px;varying vec2 u;void main(){vec3 o=vec3(0.);float w=0.;for(int i=-3;i<=3;i++)for(int j=-3;j<=3;j++){vec2 d=vec2(float(i),float(j));float k=exp(-dot(d,d)*.16);vec3 c=texture2D(m,u+d*px*7.).rgb;float l=dot(c,vec3(.3,.59,.11));o+=c*max(l-2.6,0.)/max(l,.001)*k;w+=k;}gl_FragColor=vec4(o/w,1.);}` });
post.uniforms.bl = { value: bRT.texture };
const bScene = new THREE.Scene(); { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bloomM); q.frustumCulled = false; bScene.add(q); }
const pScene = new THREE.Scene(), pCam = new THREE.Camera(); { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); q.frustumCulled = false; pScene.add(q); }
// 그림 크기: 처음엔 화면 픽셀의 2배까지, 여유가 있으면 화면 픽셀 그대로(폰 3배, 4K 모니터)까지 올린다
let maxPR = Math.min(devicePixelRatio || 1, 3, capPR()), pr = Math.min(maxPR, 2), W = 1, H = 1;
const size = () => { W = innerWidth || 390; H = innerHeight || 844; maxPR = Math.min(devicePixelRatio || 1, 3, capPR(W, H)); pr = Math.min(pr, maxPR); renderer.setPixelRatio(pr); renderer.setSize(W, H, false); rt.setSize(Math.max(2, W * pr | 0), Math.max(2, H * pr | 0)); bRT.setSize(Math.max(2, W * pr / 8 | 0), Math.max(2, H * pr / 8 | 0)); bloomM.uniforms.px.value.set(1 / Math.max(2, W * pr | 0), 1 / Math.max(2, H * pr | 0)); cam.aspect = W / H; post.uniforms.as.value = W / H; }; addEventListener('resize', size); size(); onQuality(() => { pr = Math.max(pr, 2); size(); }); mountBar(document.getElementById('gqBar'), { full: false });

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
const SEL = Math.tan(Math.asin(SUN.y)), shade = (s, u) => { if (pit(s) || town(s)) return 1; const a = hd(s), k = (Math.cos(a) * SUN.x + Math.sin(a) * SUN.z) / Math.hypot(SUN.x, SUN.z), e = k < 0 ? -1 : 1, b = (e < 0 ? at(BL, s) : at(BR, s)) + 9 - u * e, h = b / Math.max(.12, Math.abs(k)) * SEL; return 1 - (LK.shade || .55) * ss(19, 9, h) * ss(-.12, .16, fbm(s * .09 + 40, u * .13 + e * 9, 3)) * Math.min(1, LK.tree + .4); };
const lam = o => new THREE.MeshLambertMaterial(o);
const meshOf = (P, I, Cc, U, mat, o = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (Cc) g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.receiveShadow = true; if (o.ro !== undefined) m.renderOrder = o.ro; world.add(m); return m; };
// 길을 따라 단면을 이어 붙인다. cols(s) → [[u, 높이, uv가로, r, g, b], ...]. pred(s)가 거짓인 곳은 비운다. 200미터씩 끊어 화면 밖은 안 그린다
function band(mat, cols, { step = 2, vs = 1, pred = null, color = false, wuv = 0 } = {}) {
  const n = Math.ceil(L / step), p = v(); let M = 0; const P = [], U = [], Cc = [];
  for (let i = 0; i <= n; i++) { const s = Math.min(L, i * step), c = cols(s); M = c.length; for (const [u, dy, ux, r = 1, g = 1, b = 1] of c) { pos(s, u, p); P.push(p.x, p.y + dy, p.z); if (wuv) U.push(p.x / wuv, p.z / wuv); else U.push(ux, s / vs); Cc.push(r, g, b); } }
  const per = Math.round(200 / step); for (let a = 0; a < n; a += per) { const I = []; for (let i = a; i < Math.min(n, a + per); i++) { if (pred && !pred(i * step + step / 2)) continue; for (let j = 0; j < M - 1; j++) { const q = i * M + j; I.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); } } if (I.length) { const m = meshOf(P, I, color ? Cc : null, U, mat); m.geometry.computeBoundingSphere(); } }
}
async function build(tk) {
  const TL = new THREE.TextureLoader(), an = Math.min(16, renderer.capabilities.getMaxAnisotropy()), tex = async (n, rep = true, lin = false) => { const t = await TL.loadAsync(`a/${n}.webp`); t.colorSpace = lin ? THREE.NoColorSpace : THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; tk(); return t; };
  const [asph, crowdT, puffT, jung, aC, aN, aR, gC, gN] = await Promise.all([tex('asphalt'), tex('crowd', false), tex('puff', false), tex('jungle_c'), tex('asph2_c'), tex('asph2_n', true, true), tex('asph2_r', true, true), tex('grass2_c'), tex('grass2_n', true, true)]); dust.init(puffT);
  const off = (m, f) => { m.polygonOffset = true; m.polygonOffsetFactor = -f; m.polygonOffsetUnits = -f * 2; return m; };
  // 길
  const roadM = new THREE.MeshStandardMaterial({ map: aC, normalMap: aN, normalScale: new THREE.Vector2(1.4, 1.4), roughnessMap: aR, roughness: 1, metalness: 0, vertexColors: true, color: C(.92, .92, .94), envMapIntensity: .8 }); // 사진 아스팔트(Poly Haven asphalt_track)
  roadM.color = C(1.1, 1.13, .88).multiplyScalar(LK.road || 1); roadM.envMapIntensity = .45; roadM.onBeforeCompile = sh => { sh.fragmentShader = `float h1(float x){return fract(sin(x*127.1)*43758.5453);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
` + sh.fragmentShader.replace('#include <color_fragment>', `float rb=smoothstep(.06,.3,1.-vColor.r);diffuseColor.rgb*=vColor.r*mix(vec3(.86,.94,1.08),vec3(1.),vColor.b)*vColor.b;
{vec2 q=vMapUv*3.25;float x=q.x-6.5,s=q.y,fw=fwidth(x)+.02,k=0.;
for(int i=0;i<4;i++){float f=float(i),c=(h1(f+3.)-.5)*7.+sin(s*.011+f*2.)*1.3,on=smoothstep(.56,.72,n1(s*.021+f*17.));k+=on*(1.-smoothstep(.11,.13+fw,abs(abs(x-c)-.78)))*(.5+.5*n1(s*.9+f*5.));}
k=min(k,1.)*(.35+.65*rb);k+=rb*.3*(n1(x*5.+7.)-.35)*(.6+.4*n1(s*.05));diffuseColor.rgb*=1.-.68*clamp(k,-.2,1.);
float cell=floor(s/37.),pa=step(.62,h1(cell+.5)),px=(h1(cell+2.)-.5)*8.,pw=1.+h1(cell+4.)*1.2,ps=(fract(s/37.)-.5)*37.,pl=2.5+h1(cell+6.)*7.;vec2 pd=vec2(abs(x-px)-pw,abs(ps)-pl);float pe=max(pd.x,pd.y),fs=fwidth(s)+.02;
diffuseColor.rgb*=mix(1.,.8,pa*(1.-smoothstep(-fw,fw,pe)))*(1.-.35*pa*(1.-smoothstep(.03,.05+fw,abs(pd.x))*1.)*step(pd.y,0.)*min(1.,.08/fw));
float seam=(1.-smoothstep(.02,.03+fw,abs(x+.12*sin(s*.05))))*min(1.,.06/fw);diffuseColor.rgb*=1.-.4*seam;
diffuseColor.rgb*=.9+.2*n1(s*.06+floor(x/3.25)*9.);}`); };
  const line = s => clamp(kap(s + 12) * 110, -1, 1) * (HW - 1.8); // 고무가 묻은 주행선
  band(roadM, s => { const l = line(s), o = []; for (let j = 0; j <= 12; j++) { const u = -HW + j * HW / 6, d = Math.abs(u - l), w = .66 + .34 * ss(.5, 2.8, d) + fbm(s * .02, u * .2, 2) * .06, e = mix(1, .9, ss(HW - 1.2, HW, Math.abs(u))); o.push([u, 0, (u + HW) / 3.25, w * e, 1, shade(s, u)]); } return o; }, { vs: 3.25, color: true });
  for (const e of [-1, 1]) band(off(new THREE.MeshStandardMaterial({ color: C(.9, .9, .88), roughness: .6 }), 2), s => e < 0 ? [[-HW, .01, 0], [-HW + .3, .01, 1]] : [[HW - .3, .01, 0], [HW, .01, 1]]);
  band(off(lam({ map: chkT }), 2), () => [[-HW, .012, 0], [HW, .012, 1]], { step: 1.6, vs: 1.6, pred: s => s < 1.6 });
  { const P = [], I = [], q = v(); for (let i = 0; i < 8; i++) { const s = L - 12 - i * 7.5 + 3.3, e = i % 2 ? 1 : -1, k = P.length / 3; for (const [ds, u] of [[0, e * 2.6 - 1.1], [0, e * 2.6 + 1.1], [.45, e * 2.6 - 1.1], [.45, e * 2.6 + 1.1]]) { pos(s + ds, u, q); P.push(q.x, q.y + .011, q.z); } I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } meshOf(P, I, null, null, off(lam({ color: C(.9, .9, .88) }), 2)); }
  tk();
  // 연석, 색 띠, 풀밭
  const kerbM = off(lam({ map: kerbT, color: C(.72, .7, .68) }), 3), runM = off(lam({ map: runT, color: C(.62, .6, .57) }), 1);
  band(kerbM, () => [[-HW - KW, .015, 0], [-HW, .05, 1]], { vs: 3, pred: s => zoneAt(KERB, s) });
  band(kerbM, () => [[HW, .05, 0], [HW + KW, .015, 1]], { vs: 3, pred: s => zoneAt(KERB, s) });
  band(runM, () => [[-RO, .008, 0], [-HW - .05, .008, 1]], { vs: 3, pred: s => zoneAt(RUNL, s) && !pit(s) && !ARC });
  band(runM, () => [[HW + .05, .008, 1], [RO, .008, 0]], { vs: 3, pred: s => zoneAt(RUNR, s) && !pit(s) && !ARC });
  const grM = lam({ map: gC, normalMap: gN, vertexColors: true }), p = v(); grM.onBeforeCompile = sh => { sh.uniforms.tJ = { value: jung }; sh.vertexShader = 'attribute float fk;varying float vFk;varying vec2 vJ;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvFk=fk;vJ=position.xz*.03;'); sh.fragmentShader = 'uniform sampler2D tJ;varying float vFk;varying vec2 vJ;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec3 gT=texture2D(map,vMapUv).rgb*mix(vec3(1.),texture2D(map,vMapUv*.13+.31).rgb*2.,.45);vec3 jT=texture2D(tJ,vJ).rgb*.75*mix(vec3(1.),texture2D(tJ,vJ*.21).rgb*2.2,.5);vec3 gc=diffuseColor.rgb*gT;float gl=dot(gc,vec3(.3,.59,.11)),dp=texture2D(map,vMapUv*.037).g*.6+texture2D(map,vMapUv*.011+.4).g*.4;gc=mix(gc,vec3(gl)*vec3(1.16,1.03,.62),.84);gc=mix(gc,vec3(gl)*vec3(1.5,1.12,.6),smoothstep(.3,.62,dp*2.2)*.45)*.5;diffuseColor.rgb=mix(gc,diffuseColor.rgb*jT,vFk);').replace('#include <color_fragment>','float vl=dot(vColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb*=mix(vColor.rgb,vec3(vl)*vec3(1.02,1.04,.68),.45*(1.-vFk));'); };
  const gcol = (s, u) => { pos(s, u, p); const c = grassC(p.x, p.z, 0), m = Math.floor(s / 14) % 2 ? 1.05 : .95; const q = m * 2.5 * shade(s, u); return c.map(x => x * q); }, dirt = s => { const k = .8 + fbm(s * .15, 5, 2) * .5; return [1.1 * k, .9 * k, .55 * k]; };
  band(grM, s => { const b = at(BL, s); return [[-b - 7, -.32, 0, ...gcol(s, -b - 7)], [-b - 1, -.03, 0, ...gcol(s, -b - 1)], [-HW - 1.1 - fbm(s * .2, 1, 2) * .7, -.03, 0, ...gcol(s, -HW - 1)], [-HW + .1, -.03, 0, ...dirt(s)]]; }, { color: true, wuv: 5, pred: s => !town(s) });
  band(grM, s => { const b = at(BR, s); return [[HW - .1, -.03, 0, ...dirt(s + 90)], [HW + 1.1 + fbm(s * .2, 9, 2) * .7, -.03, 0, ...gcol(s, HW + 1)], [b + 1, -.03, 0, ...gcol(s, b + 1)], [b + 7, -.32, 0, ...gcol(s, b + 7)]]; }, { color: true, wuv: 5, pred: s => !town(s) });
  tk();
  // 가드레일과 기둥
  const railM = new THREE.MeshStandardMaterial({ color: C(.36, .37, .385), metalness: .55, roughness: .5, side: THREE.DoubleSide });
  if (ARC) { // 아케이드: 낮은 돌담
    const [sC, sN] = await Promise.all([tex('stone_c'), tex('stone_n', true, true)]), wM = new THREE.MeshStandardMaterial({ map: sC, normalMap: sN, roughness: 1, color: C(1, .9, .78), side: THREE.DoubleSide }), ok = s => !town(s);
    band(wM, s => [[-at(BL, s), -.2, .3], [-at(BL, s), .9, 0], [-at(BL, s) - .55, .9, .15], [-at(BL, s) - .55, -.3, .45]], { vs: 3.2, pred: ok }); band(wM, s => [[at(BR, s) + .55, -.3, .45], [at(BR, s) + .55, .9, .15], [at(BR, s), .9, 0], [at(BR, s), -.2, .3]], { vs: 3.2, pred: ok });
  } else { band(railM, s => [[-at(BL, s), .82, 0], [-at(BL, s), .42, 1]], { pred: s => !pit(s) }); band(railM, s => [[at(BR, s), .42, 0], [at(BR, s), .82, 1]]);
  { const n = Math.ceil(L / 4) * 2, m = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, .8, .12), lam({ color: C(.35, .36, .38) }), n), o = new THREE.Object3D(); let k = 0; for (let s = 0; s < L; s += 4) for (const e of [-1, 1]) { if (e < 0 && pit(s)) continue; pos(s, e * ((e < 0 ? at(BL, s) : at(BR, s)) + .12), o.position); o.position.y += .4; o.rotation.y = -hd(s); o.updateMatrix(); m.setMatrixAt(k++, o.matrix); } m.count = k; world.add(m); } }
  // 피트 길과 피트 벽
  band(off(lam({ map: asph, color: C(.5, .51, .54) }), 1), () => [[-25, -.01, 0], [-11.9, -.01, 2]], { vs: 6.5, pred: s => pit(s) && s > 20 && s < 300 });
  band(lam({ color: C(.78, .78, .76), side: THREE.DoubleSide }), s => [[-at(BL, s), 1.15, 0], [-at(BL, s), -.05, 1]], { pred: s => pit(s) });
  band(lam({ color: C(.7, .7, .68) }), s => [[-at(BL, s) - .35, 1.15, 0], [-at(BL, s), 1.15, 1]], { pred: s => pit(s) });
  tk(); await wait();
  // 땅
  { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < L; i++) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); } x0 -= 900; x1 += 900; z0 -= 900; z1 += 900; const cs = 12, nx = Math.ceil((x1 - x0) / cs), nz = Math.ceil((z1 - z0) / cs), P = [], Cc = [], I = [], U = [], FK = [];
    for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) { const x = x0 + i * cs, z = z0 + j * cs, n = near(x, z), y = terrain(x, z, n), c = grassC(x, z, 0), f = ss(28, 75, n[0]); P.push(x, y, z); U.push(x / 5, z / 5); FK.push(f); Cc.push(...c.map((q, k) => q * mix(2.3, 2.9, f) * (1 - f * .15) * mix(1, LK.canopy[k], f))); } if (j % 20 === 0) { tk(); await wait(); } }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * (nx + 1) + i; I.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); }
    const m = meshOf(P, I, Cc, U, grM); m.geometry.setAttribute('fk', new THREE.Float32BufferAttribute(FK, 1)); m.renderOrder = -1; }
  // 나무: 바늘잎 나무가 많고 넓은잎 나무가 섞인다
  { const R = rnd(9127), q = v(), SP = [{ T: IMP.fir, l: [] }, { T: IMP.leaf, l: [] }]; let t = 0;
    const put = (x, z, n) => { const d = n[0], s = n[2] ?? 0; if (d < 23 || d > 380) return; if (pit(s) && d < 75) return; if (town(s) && d < 50) return; const pn = R() < LK.pine, sp = SP[pn ? 0 : 1], row = R() * sp.T.trees.length | 0, k = sp.T.k[row] * (.75 + R() * .5 + ss(40, 200, d) * .2), tn = !pn && LK.leaf ? LK.leaf[R() * LK.leaf.length | 0] : pn && LK.pineC || [1, 1, 1], c = .85 + R() * .3; sp.l.push(x, terrain(x, z, n) - .25, z, R() * TAU, k, row, tn[0] * c, tn[1] * c, tn[2] * c); };
    for (; t < 9000 * LK.tree; t++) { const s = R() * L, e = R() < .5 ? -1 : 1, d = (e < 0 ? at(BL, s) : at(BR, s)) + 8 + -Math.log(1 - R() * .995) * 42; pos(s, e * d, q); q.x += (R() - .5) * 8; q.z += (R() - .5) * 8; if (fbm(q.x * .006, q.z * .006, 2) > .28 && R() < .7) continue; put(q.x, q.z, near(q.x, q.z)); if ((t & 511) === 0) { tk(); await wait(); } }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < L; i++) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); }
    for (t = 0; t < 2600 * LK.tree; t++) { const x = mix(x0 - 380, x1 + 380, R()), z = mix(z0 - 380, z1 + 380, R()); put(x, z, near(x, z)); }
    const fir = await impostor(SP[0], 'imp_fir', 0), leaf = await impostor(SP[1], 'imp_leaf', 1); world.add(fir, leaf);
    const o = new THREE.Object3D();
    // 숲 가장자리 덤불
    { const bt = await tex('bush', false), bm = soft(lam({ map: bt, alphaTest: .5, side: THREE.DoubleSide, color: C(.27, .27, .2) })), bl = []; for (let i = 0; i < 2600; i++) { const s = R() * L, e = R() < .5 ? -1 : 1, d = (e < 0 ? at(BL, s) : at(BR, s)) + 3 + R() * 26; if ((pit(s) || town(s)) && d < 60) continue; pos(s, e * d, q); const n = near(q.x, q.z); if (n[0] < 18) continue; bl.push([q.x, terrain(q.x, q.z, n) - .15, q.z, 1.6 + R() * 2.4, R() * TAU, R() * 4 | 0]); } for (let c4 = 0; c4 < 4; c4++) { const l = bl.filter(b => b[5] === c4), geo = treeGeo(1), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (c4 + uv.getX(i) * 2) / 4); const m = new THREE.InstancedMesh(geo, bm, l.length); l.forEach(([x, y, z, k, r], i) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.set(k * 1.9, k, k * 1.9); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); world.add(m); } }
    tk(); }
  // 출발 직선: 오른쪽 관중석, 왼쪽 피트 건물, 머리 위 출발 신호
  { const s0 = 40, s1 = 220, a = hd((s0 + s1) / 2), g = new THREE.Group(), ln = s1 - s0, mid = pos((s0 + s1) / 2, 0); g.position.copy(mid); g.rotation.y = -a; world.add(g); // 로컬: x 오른쪽, -z 앞
    const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
    const con = lam({ color: C(.46, .455, .44) }), seat = lam({ color: C(.2, .32, .55) }), dark = lam({ color: C(.08, .09, .1) }), glass = new THREE.MeshStandardMaterial({ color: C(.12, .16, .2), metalness: .8, roughness: .15 }), roof = lam({ color: C(.5, .5, .5) });
    if (!ARC) { for (let r = 0; r < 12; r++) { const x = 21 + r * 1.05, y = .6 + r * .55; box(1.05, .55, ln, x, y - .3, 0, r % 2 ? seat : con); const pl = new THREE.Mesh(new THREE.PlaneGeometry(ln, 1.05), lam({ map: crowdT, alphaTest: .45, side: THREE.DoubleSide })); const uv = pl.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ln / 7, .5 * ((r % 2) + uv.getY(i))); crowdT.wrapS = THREE.RepeatWrapping; pl.position.set(x + .15, y + .5, 0); pl.rotation.y = -Math.PI / 2; g.add(pl); }
    box(2, 13, ln, 34.5, 6.5, 0, con); box(14, 4, ln, 27, -1.9, 0, con); box(14, 3, ln + 40, -31, -1.4, -10, con); box(16, .4, ln + 4, 26, 14.5, 0, roof); for (let z = -ln / 2; z <= ln / 2; z += 20) box(.5, 14, .5, 33.5, 7, z, con);
    box(14, 9, ln + 40, -31, 4.5, -10, con); box(14.4, 2.6, ln + 40.4, -31, 7.2, -10, glass); for (let z = -ln / 2 - 26; z < ln / 2 + 8; z += 12) box(.3, 4.2, 8.5, -23.9, 2.1, z, dark); box(16, .5, ln + 44, -30, 9.25, -10, roof); }
    const gs = pos(0, 0), gg = new THREE.Group(); gg.position.copy(gs); gg.rotation.y = -hd(0); world.add(gg); const gm = lam({ color: C(.18, .19, .21) });
    for (const e of [-1, 1]) { const o = new THREE.Mesh(new THREE.BoxGeometry(.7, 8, .7), gm); o.position.set(e * 11, 4, 0); gg.add(o); }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(23, 1.6, .9), gm); bar.position.set(0, 7.6, 0); gg.add(bar);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.4), lam({ map: cvT(512, 80, (q) => { q.fillStyle = '#141414'; q.fillRect(0, 0, 512, 80); q.fillStyle = '#fff'; q.font = '900 54px "Pretendard Variable",Pretendard,"Apple SD Gothic Neo",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(MD.name, 256, 44); }, false) })); ban.position.set(0, 7.6, .46); gg.add(ban); const ban2 = ban.clone(); ban2.rotation.y = Math.PI; ban2.position.z = -.46; gg.add(ban2);
    for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.CircleGeometry(.32, 16), new THREE.MeshBasicMaterial({ color: 0x220606, fog: false })); o.position.set(-2.4 + i * 1.2, 6.2, .47); gg.add(o); const bk = new THREE.Mesh(new THREE.BoxGeometry(.9, 1.1, .4), gm); bk.position.set(o.position.x, 6.25, .3); gg.add(bk); LAMPS.push(o); }
  }
  // 광고판: 가드레일 뒤
  { const P = [], U = [], I = [], R = rnd(311), p0 = v(), p1 = v(); let k = 0; for (let s = 360; s < L - 140; s += 34 + R() * 30) { if (Math.abs(kap(s)) > .006 || town(s) || under(s) || RAMPS.some(r => Math.abs(s - r.s0) < 30)) continue; const e = R() < .5 ? -1 : 1, b = (e < 0 ? at(BL, s) : at(BR, s)) + 2.2, w = 9, row = R() * 4 | 0; pos(s - w / 2, e * b, p0); pos(s + w / 2, e * b, p1); const y0 = ty(s) + .2, y1 = y0 + 2.1; P.push(p0.x, y0, p0.z, p1.x, y0, p1.z, p1.x, y1, p1.z, p0.x, y1, p0.z); const v0 = 1 - (row + 1) / 4 + .01, v1 = 1 - row / 4 - .01, flip = e > 0; U.push(flip ? 0 : 1, v0, flip ? 1 : 0, v0, flip ? 1 : 0, v1, flip ? 0 : 1, v1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4; } meshOf(P, I, null, U, lam({ map: boardT, side: THREE.DoubleSide })); }
  tk(); if (ARC) await arcadeWorld(tex, off);
}
const LAMPS = [];
// 빛을 위에서 고르게 받게: 판의 뒷면도 앞면처럼 밝게
function soft(m) { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; m.customProgramCacheKey = () => 'soft'; return m; }
// 나무 그림(impostor): Poly Haven 나무 모델(fir_tree_01, jacaranda_tree, tree_small_02)을 여덟 방향에서 찍어 둔 색과 면 방향 그림.
// 판은 늘 카메라를 보고, 카메라가 나무 둘레 어느 쪽에 있는지에 따라 가까운 두 그림을 섞는다. 빛은 면 방향 그림으로 다시 비춘다
// trees: 줄마다 판의 너비, 높이, 밑(모델 단위). k: 줄마다 기본 크기 배율
const IMP = { fir: { NV: 8, trees: [{ w: 7.239, h: 19.304, y0: -.269 }, { w: 6.59, h: 17.573, y0: -1.846 }, { w: 7.265, h: 19.373, y0: -2.52 }], k: [1.05, 1.25, 1.2] },
  leaf: { NV: 8, trees: [{ w: 26.362, h: 26.362, y0: -3.593 }, { w: 5.963, h: 5.963, y0: -.727 }], k: [.85, 2.6] } };
const impT = {};
async function impostor(sp, name, leafy) {
  const TL = new THREE.TextureLoader(), ld = async (n, srgb) => { const t = await TL.loadAsync(`a/${n}.webp`); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
  const [cT, nT] = await (impT[name] ||= Promise.all([ld(name, true), ld(name + '_n', false)])), T = sp.T, n = sp.l.length / 9;
  const g = new THREE.InstancedBufferGeometry(); const b = new THREE.PlaneGeometry(1, 1); b.translate(0, .5, 0); g.index = b.index; g.setAttribute('position', b.attributes.position);
  const A = new Float32Array(sp.l); const ib = new THREE.InstancedInterleavedBuffer(A, 9); g.setAttribute('iPos', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('iD', new THREE.InterleavedBufferAttribute(ib, 3, 3)); g.setAttribute('iT', new THREE.InterleavedBufferAttribute(ib, 3, 6)); g.instanceCount = n;
  const fr = T.trees.map(t => new THREE.Vector3(t.w, t.h, t.y0)); while (fr.length < 4) fr.push(new THREE.Vector3());
  const m = new THREE.ShaderMaterial({ alphaToCoverage: true, uniforms: { map: { value: cT }, nmap: { value: nT }, fr: { value: fr }, rows: { value: T.trees.length }, NV: { value: T.NV }, leafy: { value: leafy && LK.leaf ? 1 : 0 },
      sunD: { value: SUN }, sunC: { value: sun.color.clone().multiplyScalar(sun.intensity) }, skyC: { value: hemi.color.clone().lerp(C(1.1, 1.1, 1.1), .7).multiplyScalar(hemi.intensity) }, gndC: { value: hemi.groundColor.clone().multiplyScalar(hemi.intensity) }, fogC: { value: scene.fog.color }, fogD: { value: scene.fog.density } },
    vertexShader: `attribute vec3 iPos,iD,iT;uniform vec3 fr[4];uniform float rows,NV;varying vec2 u0,u1;varying float bl,vZ,vY;varying vec3 vR,vF,vT;
void main(){float row=iD.z,sc=iD.y;vec3 f=fr[int(row+.5)];vec3 tc=cameraPosition-iPos;tc.y=0.;tc=normalize(tc);vec3 r=vec3(tc.z,0.,-tc.x);
vec3 wp=iPos+r*(position.x*f.x*sc)+vec3(0.,(f.z+position.y*f.y)*sc,0.);
float a=atan(tc.x,tc.z)-iD.x;float k=mod(a*NV/6.2831853,NV),k0=floor(k);bl=k-k0;float k1=mod(k0+1.,NV);
vec2 q=vec2(position.x+.5,clamp(position.y,0.,1.));float vv=(rows-1.-row+q.y)/rows;u0=vec2((k0+q.x)/NV,vv);u1=vec2((k1+q.x)/NV,vv);
vR=r;vF=tc;vT=iT;vY=position.y;vec4 mv=viewMatrix*vec4(wp,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform sampler2D map,nmap;uniform vec3 sunD,sunC,skyC,gndC,fogC;uniform float fogD,leafy;varying vec2 u0,u1;varying float bl,vZ,vY;varying vec3 vR,vF,vT;
void main(){vec4 c=mix(texture2D(map,u0),texture2D(map,u1),bl);float al=(c.a-.42)/max(fwidth(c.a),1e-4)+.5;if(al<.02)discard;
vec3 n=mix(texture2D(nmap,u0).xyz,texture2D(nmap,u1).xyz,bl)*2.-1.;vec3 N=normalize(vR*n.x+vec3(0.,1.,0.)*n.y+vF*n.z);
vec3 col=c.rgb;col.r=max(col.r,col.g*.72);col.b=min(col.b,min(col.r,col.g)*.75);if(leafy>.5){float g=smoothstep(.0,.08,(col.g-max(col.r,col.b))/max(col.g,1e-3));float l=dot(col,vec3(.3,.59,.11));col=mix(col*2.2,vec3(l*5.,l*2.2,l*.42)*vT,g);}else{float g=smoothstep(-.02,.06,(col.g-col.r)/max(col.g,1e-3));col=mix(col*2.4,col*vec3(3.9,4.3,2.7),g)*vT;}
float dn=dot(N,sunD);float ao=mix(.42,1.,smoothstep(.03,.6,vY));vec3 li=mix(gndC,skyC,N.y*.5+.5)*.8*ao+sunC*(max(dn*.8+.2,0.)*.8+vec3(1.,1.05,.5)*max(-dn,0.)*.16)*mix(.35,1.,smoothstep(.05,.5,vY));
col*=li;float fo=1.-exp(-fogD*fogD*vZ*vZ);col=mix(col,fogC,fo);gl_FragColor=vec4(col,clamp(al,0.,1.));}` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
}
function treeGeo(pine) { // 판 두 장을 십자로, 밑동이 0 (덤불에 쓴다)
  const P = [], U = [], N = [], I = [], u0 = pine ? 0 : .5, u1 = pine ? .5 : 1, w = pine ? .5 : .62;
  for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2, cx = Math.cos(a) * w, cz = Math.sin(a) * w, o = P.length / 3; P.push(-cx, 0, -cz, cx, 0, cz, cx, 1, cz, -cx, 1, -cz); U.push(u0, 0, u1, 0, u1, 1, u0, 1); for (let j = 0; j < 4; j++) N.push(-Math.sin(a) * .35, .9, Math.cos(a) * .35); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

// ── 차: 바퀴가 드러난 경주차. 앞은 -z ──
const LIVERY = [{ main: '#e4e6e8', acc: '#d4211b', hel: '#f6f6f6' }, { main: '#c8102e', acc: '#141414', hel: '#f2c43c' }, { main: '#1a4fb8', acc: '#f2c43c', hel: '#1a4fb8' }, { main: '#ff7a1a', acc: '#1d2a3a', hel: '#ffffff' }, { main: '#0f7a4a', acc: '#d8dce0', hel: '#0f7a4a' }, { main: '#b8bec5', acc: '#17a7a0', hel: '#17a7a0' }, { main: '#f2c43c', acc: '#141414', hel: '#141414' }, { main: '#5a2ca0', acc: '#e8e8e8', hel: '#e8e8e8' }];
const weave = cvT(64, 64, (g) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const k = (i + j) % 2; const gr = g.createLinearGradient(i * 8, j * 8, i * 8 + (k ? 8 : 0), j * 8 + (k ? 0 : 8)); gr.addColorStop(0, '#2a2d33'); gr.addColorStop(1, '#121417'); g.fillStyle = gr; g.fillRect(i * 8, j * 8, 8, 8); } }); weave.repeat.set(3, 3);
const carbon = new THREE.MeshPhysicalMaterial({ color: 0x80848c, map: weave, roughness: .45, metalness: .2, clearcoat: .7, clearcoatRoughness: .1 }), tyreM = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .92 }), rimM = new THREE.MeshStandardMaterial({ color: 0x2b2e33, metalness: .7, roughness: .35 }), wallM = new THREE.MeshStandardMaterial({ color: 0xd8261c, roughness: .6 });
const blobM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, opacity: .6 }), glowM = new THREE.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5, fog: false });
// 매끈한 몸통: z를 따라 단면(가로 반폭 w, 세로 반높이 h, 중심 높이 y, 모서리 둥글기 n, 아래 납작함 f)을 이어 붙인다. uv: 가로는 둘레, 세로는 길이
function loft(S, { seg = 28, steps = 48, cap = true } = {}) {
  const P = [], U = [], I = [], at = (t) => { const k = Math.min(S.length - 2, Math.floor(t * (S.length - 1))), u = t * (S.length - 1) - k, a = S[Math.max(0, k - 1)], b = S[k], c = S[k + 1], d = S[Math.min(S.length - 1, k + 2)], o = {}; for (const key of ['z', 'w', 'h', 'y', 'n', 'f', 'x']) { const p0 = a[key] ?? 0, p1 = b[key] ?? 0, p2 = c[key] ?? 0, p3 = d[key] ?? 0; o[key] = .5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u); } return o; };
  for (let i = 0; i <= steps; i++) { const q = at(i / steps), n = q.n || 2.6; for (let j = 0; j < seg; j++) { const a = j / seg * TAU, ca = Math.cos(a), sa = Math.sin(a); let y = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / n); if (sa < 0) y *= 1 - (q.f || 0); P.push((q.x || 0) + q.w * Math.sign(ca) * Math.pow(Math.abs(ca), 2 / n), q.y + q.h * y, q.z); U.push(j / seg, i / steps); } }
  for (let i = 0; i < steps; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; I.push(a, c, b, b, c, d); }
  if (cap) for (const [i, fl] of [[0, 1], [steps, 0]]) { const q = at(i / steps), o = P.length / 3; P.push(q.x || 0, q.y, q.z); U.push(.25, i / steps); for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; fl ? I.push(o, a, b) : I.push(o, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// 날개 단면(앞이 -z): 두꺼운 앞전, 얇은 뒷전. 가로(x)로 밀어 낸다
function wingGeo(chord, thick, span, camber = .06) { const sh = new THREE.Shape(), N = 18, up = [], dn = []; for (let i = 0; i <= N; i++) { const t = i / N, x = (1 - Math.cos(t * Math.PI)) / 2, yt = 5 * thick * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4), yc = camber * 4 * x * (1 - x); up.push([x * chord, (yc + yt) * chord]); dn.push([x * chord, (yc - yt) * chord]); } sh.moveTo(...up[0]); for (const p of up.slice(1)) sh.lineTo(...p); for (const p of dn.reverse()) sh.lineTo(...p); const g = new THREE.ExtrudeGeometry(sh, { depth: span, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -span / 2); g.rotateY(-Math.PI / 2); g.computeVertexNormals(); return g; } // 결과: z는 앞(0)→뒤(chord), x 가운데 기준
function plateGeo(pts, t) { const sh = new THREE.Shape(); sh.moveTo(...pts[0]); for (const p of pts.slice(1)) sh.lineTo(...p); const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2 }); g.translate(0, 0, -t / 2); g.rotateY(Math.PI / 2); return g; } // 판: 그림의 x→z(뒤), y→위
const tyreWallT = cvT(1024, 64, (q, w, h) => { q.fillStyle = '#121212'; q.fillRect(0, 0, w, h); q.fillStyle = '#e8e8e8'; q.font = 'bold 34px "Arial Black",Pretendard,sans-serif'; q.textBaseline = 'middle'; for (let k = 0; k < 2; k++) q.fillText('NAERIMAK  RACING  SLICK', 40 + k * 512, h / 2 + 2); }, false);
function makeCar(lv, mine) {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  // 몸통 무늬: 바탕색 위로 가운데 굵은 띠와 가는 흰 줄(uv 가로 .25가 윗면 가운데)
  const bodyT = cvT(1024, 1024, (q, w, h) => { q.fillStyle = lv.main; q.fillRect(0, 0, w, h); q.fillStyle = lv.acc; q.fillRect(w * .19, 0, w * .12, h); q.fillRect(w * .69, 0, w * .12, h); q.fillStyle = '#f4f4f4'; q.fillRect(w * .175, 0, w * .012, h); q.fillRect(w * .313, 0, w * .012, h); q.fillStyle = 'rgba(0,0,0,.85)'; q.fillRect(w * .58, 0, w * .34, h); }, false);
  const paint = (c, map) => new THREE.MeshPhysicalMaterial({ color: map ? 0xffffff : c, ...(map ? { map } : {}), roughness: .28, metalness: .1, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.3 }), pm = paint(lv.main), bm = paint(0, bodyT), am = paint(lv.acc), hm = new THREE.MeshPhysicalMaterial({ color: lv.hel, roughness: .2, clearcoat: 1, clearcoatRoughness: .04 }), lm = new THREE.MeshBasicMaterial({ color: 0xff2a1a, fog: false }), dark = new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: .5 }), visor = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0c, roughness: .05, metalness: .6, clearcoat: 1 });
  const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); b.add(o); return o; };
  const rod = (a, c, r, m = carbon) => { const A = v(...a), B = v(...c), l = A.distanceTo(B), o = add(new THREE.CylinderGeometry(r, r * .8, l, 6), m); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(v(0, 1, 0), B.clone().sub(A).normalize()); return o; };
  // 바닥판과 디퓨저
  add(new THREE.BoxGeometry(1.4, .035, 3.5), carbon, 0, .075, .1); add(new THREE.BoxGeometry(.06, .06, 3.3), carbon, -.7, .09, .1); add(new THREE.BoxGeometry(.06, .06, 3.3), carbon, .7, .09, .1);
  { const d = add(new THREE.BoxGeometry(1.0, .03, .55), carbon, 0, .17, 2.05, -.42); for (const e of [-.42, -.14, .14, .42]) add(new THREE.BoxGeometry(.02, .22, .5), carbon, e, .17, 2.08, -.42); }
  // 몸통: 코부터 기어통까지 하나로
  add(loft([{ z: -2.78, w: .05, h: .045, y: .3, n: 2.2, f: .5 }, { z: -2.5, w: .12, h: .08, y: .33, n: 2.4, f: .6 }, { z: -1.9, w: .2, h: .13, y: .4, n: 2.6, f: .7 }, { z: -1.25, w: .27, h: .19, y: .48, n: 2.8, f: .75 }, { z: -.75, w: .33, h: .23, y: .52, n: 3, f: .78 }, { z: -.2, w: .36, h: .24, y: .53, n: 3, f: .8 }, { z: .4, w: .3, h: .25, y: .54, n: 3, f: .8 }, { z: 1.1, w: .22, h: .2, y: .5, n: 2.8, f: .75 }, { z: 1.75, w: .14, h: .14, y: .45, n: 2.6, f: .7 }, { z: 2.3, w: .09, h: .09, y: .42, n: 2.4, f: .6 }], { seg: 32, steps: 64 }), bm);
  // 엔진 덮개와 공기 흡입구, 지느러미
  add(loft([{ z: -.12, w: .1, h: .02, y: .76, n: 2.4 }, { z: .02, w: .15, h: .17, y: .86, n: 2.6 }, { z: .5, w: .14, h: .16, y: .83, n: 2.8 }, { z: 1.1, w: .1, h: .1, y: .74, n: 2.6 }, { z: 1.7, w: .05, h: .04, y: .6, n: 2.2 }], { seg: 24, steps: 40 }), bm);
  add(new THREE.CircleGeometry(1, 20), dark, 0, .87, .015).scale.set(.1, .1, 1); // 흡입구 구멍
  add(plateGeo([[0, 0], [1.5, -.1], [1.85, -.18], [1.85, -.04], [.2, .26], [0, .2]], .012), am, 0, .82, .25);
  // 옆 공기통(사이드포드): 앞은 크게 열리고 뒤로 갈수록 잘록
  for (const e of [-1, 1]) {
    add(loft([{ z: -.42, w: .19, h: .17, y: .43, x: e * .6, n: 3.2, f: .3 }, { z: -.2, w: .23, h: .2, y: .43, x: e * .6, n: 3.2, f: .3 }, { z: .35, w: .22, h: .19, y: .41, x: e * .55, n: 3, f: .4 }, { z: .95, w: .13, h: .13, y: .36, x: e * .45, n: 2.8, f: .4 }, { z: 1.5, w: .06, h: .07, y: .3, x: e * .33, n: 2.4, f: .4 }], { seg: 24, steps: 40 }), bm);
    add(new THREE.PlaneGeometry(.34, .3), dark, e * .6, .43, -.425); // 흡입구
    add(new THREE.CapsuleGeometry(.045, .11, 4, 10), pm, e * .5, .86, -.78, 0, 0, Math.PI / 2); rod([e * .36, .7, -.74], [e * .47, .85, -.78], .012); // 거울
  }
  // 운전석 테두리, 헬멧, 헤일로
  add(new THREE.TorusGeometry(.26, .035, 6, 24), carbon, 0, .76, -.42, Math.PI / 2).scale.set(1, 1.45, 1);
  add(new THREE.SphereGeometry(.15, 20, 14), hm, 0, .89, -.46).scale.set(1, 1.05, 1.12); add(new THREE.SphereGeometry(.152, 20, 8, -1.2, 2.4, 1.15, .42), visor, 0, .89, -.46).scale.set(1, 1.05, 1.12);
  { const c = new THREE.CatmullRomCurve3([v(-.34, .76, .06), v(-.31, .95, -.28), v(-.2, .99, -.62), v(0, 1.0, -.72), v(.2, .99, -.62), v(.31, .95, -.28), v(.34, .76, .06)]); add(new THREE.TubeGeometry(c, 40, .026, 8), carbon); rod([0, .99, -.72], [0, .74, -.98], .025); }
  // 앞날개: 세 장, 끝판
  { const w0 = add(wingGeo(.5, .1, 1.82, .04), carbon, 0, .12, -3.1, -.04); const w1 = add(wingGeo(.28, .08, 1.7, .08), am, 0, .19, -2.86, -.3); const w2 = add(wingGeo(.2, .08, 1.6, .08), carbon, 0, .26, -2.74, -.5);
    for (const e of [-1, 1]) add(plateGeo([[0, 0], [.62, 0], [.62, .24], [.3, .3], [0, .12]], .018), carbon, e * .92, .07, -3.12); rod([-.12, .2, -2.95], [-.1, .32, -2.65], .015); rod([.12, .2, -2.95], [.1, .32, -2.65], .015); }
  // 뒷날개: 주 날개와 플랩, 큰 끝판, 아래 날개, 기둥
  { add(wingGeo(.34, .11, 1.0, .06), carbon, 0, .9, 1.98, -.08); add(wingGeo(.2, .09, 1.0, .1), carbon, 0, 1.02, 2.22, -.75); add(new THREE.BoxGeometry(1.0, .012, .02), am, 0, 1.11, 2.38);
    for (const e of [-1, 1]) add(plateGeo([[0, 0], [.6, 0], [.66, .2], [.66, .74], [.18, .74], [0, .5]], .018), carbon, e * .51, .5, 1.9);
    add(wingGeo(.22, .1, .8, .05), carbon, 0, .46, 2.05, -.15); rod([0, .5, 2.05], [0, .9, 2.1], .022); }
  // 기어통 끝과 비상등
  add(new THREE.BoxGeometry(.18, .16, .3), carbon, 0, .44, 2.3); const rl = add(new THREE.BoxGeometry(.13, .12, .02), lm, 0, .5, 2.46); add(new THREE.BoxGeometry(.1, .04, .02), lm, 0, .36, 2.46);
  // 바퀴: 둥근 어깨의 민무늬 타이어, 옆면 글씨 고리, 바퀴 덮개와 바큇살
  const tyreG = (r, w) => { const h = w / 2, pr = [[.22, -h + .02], [r - .07, -h], [r - .02, -h + .03], [r, -h + .1], [r, h - .1], [r - .02, h - .03], [r - .07, h], [.22, h - .02]].map(([x, y]) => new THREE.Vector2(x, y)); const t = new THREE.LatheGeometry(pr, 40); t.rotateZ(Math.PI / 2); return t; };
  const wallG = (r, w, e) => { const g2 = new THREE.RingGeometry(r * .66, r * .9, 48, 1); const p = g2.attributes.position, uv = g2.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x), rr = Math.hypot(x, y); uv.setXY(i, (a / TAU + .5) * 2, (rr - r * .66) / (r * .24)); } g2.rotateY(e * Math.PI / 2); return g2; }, wallTM = new THREE.MeshStandardMaterial({ map: tyreWallT, roughness: .85, transparent: false });
  const W = [[-.84, -1.85, .35, .34], [.84, -1.85, .35, .34], [-.82, 1.55, .37, .43], [.82, 1.55, .37, .43]].map(([x, z, r, w]) => { const pv = new THREE.Group(), wh = new THREE.Group(); pv.position.set(x, r, z); pv.add(wh); b.add(pv); wh.add(new THREE.Mesh(tyreG(r, w), tyreM)); const e = Math.sign(x);
    const wl = new THREE.Mesh(wallG(r, w, e), wallTM); wl.position.x = e * (w / 2 + .002); wh.add(wl); const ring = new THREE.Mesh(new THREE.TorusGeometry(r * .78, .012, 4, 40), wallM); ring.rotation.y = Math.PI / 2; ring.position.x = e * (w / 2 + .004); wh.add(ring);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(.23, .23, w - .03, 24, 1, true), rimM); rim.rotation.z = Math.PI / 2; wh.add(rim); const cov = new THREE.Mesh(new THREE.CircleGeometry(.225, 24), rimM); cov.rotation.y = e * Math.PI / 2; cov.position.x = e * (w / 2 - .03); wh.add(cov);
    for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.012, .2, .03), wallM); sp.position.x = e * (w / 2 - .025); sp.rotation.x = k / 5 * TAU; sp.translateY(.11); wh.add(sp); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .04, 12), wallM); hub.rotation.z = Math.PI / 2; hub.position.x = e * (w / 2 - .02); wh.add(hub);
    // 서스펜션: 위아래 V자 팔과 밀대
    const cx = e * (z < 0 ? .22 : .2), wx = x - e * (w / 2 + .02); for (const [yy, dz] of [[r + .1, .16], [r - .12, .2]]) { rod([cx, yy + .05, z - dz], [wx, yy, z], .016); rod([cx, yy + .05, z + dz], [wx, yy, z], .016); } rod([wx, r - .1, z], [cx, .68, z + (z < 0 ? .15 : -.15)], .014);
    return { pv, wh }; });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 6.2), blobM); blob.rotation.x = -Math.PI / 2; blob.renderOrder = 2; const sh = new THREE.Group(); sh.add(blob); scene.add(sh);
  const glow = null;
  // 글씨: 뒷날개에 팀 이름, 엔진 덮개 옆과 코에 번호
  const no = LIVERY.indexOf(lv) * 7 % 90 + 3, txt = (w, h, f) => new THREE.MeshBasicMaterial({ map: cvT(w, h, f, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const wingT = txt(512, 96, (q, w, h) => { q.fillStyle = '#fff'; q.font = 'italic 900 70px "Arial Black",Pretendard,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('NAERIMAK', w / 2, h / 2 + 4); });
  for (const e of [-1, 1]) { const wp = new THREE.Mesh(new THREE.PlaneGeometry(.56, .105), wingT); wp.position.set(e * .53, 1.06, 2.24); wp.rotation.y = e * Math.PI / 2; b.add(wp); } // 뒷날개 끝판 바깥
  const numT = txt(128, 128, (q, w, h) => { q.fillStyle = lv.acc; q.beginPath(); q.arc(64, 64, 58, 0, TAU); q.fill(); q.fillStyle = '#fff'; q.font = '900 74px "Arial Black",Pretendard,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(no, 64, 70); });
  for (const e of [-1, 1]) { const n = new THREE.Mesh(new THREE.PlaneGeometry(.2, .2), numT); n.position.set(e * .147, .84, .5); n.rotation.y = e * Math.PI / 2; b.add(n); }
  const nn = new THREE.Mesh(new THREE.PlaneGeometry(.17, .17), numT); nn.rotation.x = -Math.PI / 2 + .14; nn.position.set(0, .538, -1.95); b.add(nn);
  b.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } }); if (mine) g.traverse(o => o.layers.set(1)); if (glow) glow.layers.set(0);
  scene.add(g); return { g, b, W, rl, lm, sh, glow };
}

// ── 아케이드 차: 바퀴를 덮은 낮고 넓은 스포츠카. 앞은 -z. 부스터를 쓰면 배기구 두 개에서 불꽃이 나온다 ──
const flameG = (() => { const g = new THREE.ConeGeometry(.1, 1, 14, 6, true); g.rotateX(Math.PI / 2); g.translate(0, 0, .5); const p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = Math.pow(1 - clamp(p.getZ(i), 0, 1), 1.6); c.push(k, k, k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; })();
const fireM = new THREE.MeshBasicMaterial({ vertexColors: true, color: C(1.7, .62, .14), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: true }), coreM = fireM.clone(); coreM.color = C(.45, .85, 2.4);
function makeGT(lv, mine) {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b);
  // 몸통 무늬: 윗면 가운데(uv 가로 .25)로 두 줄, 아랫면은 어둡게
  const bodyT = cvT(1024, 1024, (q, w, h) => { q.fillStyle = lv.main; q.fillRect(0, 0, w, h); q.fillStyle = lv.acc; q.fillRect(w * .2, 0, w * .032, h); q.fillRect(w * .268, 0, w * .032, h); q.fillStyle = 'rgba(0,0,0,.6)'; q.fillRect(w * .6, 0, w * .3, h); q.fillStyle = lv.acc; q.fillRect(w * .02, 0, w * .012, h); q.fillRect(w * .468, 0, w * .012, h); }, false);
  const paint = (c, map) => new THREE.MeshPhysicalMaterial({ color: map ? 0xffffff : c, ...(map ? { map } : {}), roughness: .26, metalness: .25, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.4 }), pm = paint(lv.main), bm = paint(0, bodyT), am = paint(lv.acc);
  const lm = new THREE.MeshBasicMaterial({ color: 0xff2a1a, fog: false }), dark = new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: .55 }), glass = new THREE.MeshPhysicalMaterial({ color: 0x06080b, roughness: .04, metalness: .5, clearcoat: 1, envMapIntensity: 1.6 }), head = new THREE.MeshBasicMaterial({ color: C(3, 3, 2.8) }), metal = new THREE.MeshStandardMaterial({ color: 0x8a8d92, metalness: 1, roughness: .3 });
  const add = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); b.add(o); return o; };
  const rod = (a, c, r, m = carbon) => { const A = v(...a), B = v(...c), l = A.distanceTo(B), o = add(new THREE.CylinderGeometry(r, r, l, 8), m); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(v(0, 1, 0), B.clone().sub(A).normalize()); return o; };
  // 바닥과 몸통(바퀴 사이는 좁고, 바퀴 위는 따로 불룩한 덮개)
  add(new THREE.BoxGeometry(1.5, .06, 4.1), carbon, 0, .16, 0);
  add(loft([{ z: -2.32, w: .6, h: .08, y: .38, n: 3, f: .5 }, { z: -2.12, w: .76, h: .16, y: .42, n: 3.4, f: .6 }, { z: -1.5, w: .8, h: .2, y: .48, n: 3.6, f: .6 }, { z: -.75, w: .82, h: .25, y: .53, n: 3.6, f: .6 }, { z: 0, w: .86, h: .28, y: .55, n: 3.8, f: .6 }, { z: .8, w: .88, h: .3, y: .57, n: 3.8, f: .6 }, { z: 1.6, w: .85, h: .3, y: .6, n: 3.6, f: .6 }, { z: 2.15, w: .8, h: .26, y: .61, n: 3.4, f: .6 }, { z: 2.34, w: .7, h: .2, y: .62, n: 3, f: .6 }], { seg: 36, steps: 60 }), bm);
  for (const e of [-1, 1]) {
    add(loft([{ z: -2.12, w: .1, h: .07, y: .55, x: e * .72, n: 2.6, f: .95 }, { z: -1.9, w: .22, h: .18, y: .6, x: e * .8, n: 3, f: .97 }, { z: -1.45, w: .25, h: .22, y: .62, x: e * .82, n: 3.2, f: .97 }, { z: -1.0, w: .22, h: .18, y: .6, x: e * .8, n: 3, f: .97 }, { z: -.6, w: .08, h: .07, y: .56, x: e * .76, n: 2.6, f: .95 }], { seg: 24, steps: 30 }), pm);
    add(loft([{ z: .45, w: .08, h: .08, y: .6, x: e * .78, n: 2.6, f: .95 }, { z: .9, w: .25, h: .22, y: .66, x: e * .83, n: 3, f: .97 }, { z: 1.35, w: .29, h: .27, y: .68, x: e * .85, n: 3.2, f: .97 }, { z: 1.85, w: .26, h: .23, y: .66, x: e * .84, n: 3, f: .97 }, { z: 2.3, w: .12, h: .12, y: .62, x: e * .78, n: 2.6, f: .95 }], { seg: 24, steps: 30 }), pm);
    add(new THREE.BoxGeometry(.08, .14, 1.2), carbon, e * .86, .3, -.05); add(new THREE.BoxGeometry(.04, .2, .4), dark, e * .9, .58, .55, 0, e * .2, 0); // 옆 문턱, 공기 흡입구
    add(new THREE.CapsuleGeometry(.05, .1, 4, 10), pm, e * .7, .92, -.62, 0, 0, Math.PI / 2); rod([e * .55, .86, -.6], [e * .66, .91, -.62], .015); // 거울
    add(new THREE.BoxGeometry(.32, .05, .14), head, e * .6, .55, -2.06, 0, e * .35, 0); // 앞등
  }
  // 유리 지붕, 지붕, 엔진 덮개와 통풍 구멍
  add(loft([{ z: -1.0, w: .44, h: .05, y: .78, n: 2.4, f: .9 }, { z: -.62, w: .6, h: .2, y: .84, n: 2.6, f: .95 }, { z: 0, w: .64, h: .27, y: .86, n: 2.8, f: .95 }, { z: .7, w: .58, h: .21, y: .86, n: 2.6, f: .95 }, { z: 1.1, w: .4, h: .05, y: .84, n: 2.4, f: .9 }], { seg: 28, steps: 36 }), glass);
  add(loft([{ z: -.45, w: .36, h: .02, y: 1.09, n: 2.4 }, { z: .1, w: .48, h: .045, y: 1.1, n: 2.6 }, { z: .62, w: .42, h: .03, y: 1.07, n: 2.4 }], { seg: 24, steps: 20 }), bm);
  add(loft([{ z: .95, w: .46, h: .03, y: .86, n: 3 }, { z: 1.4, w: .56, h: .07, y: .88, n: 3.2 }, { z: 2.0, w: .58, h: .06, y: .87, n: 3.2 }, { z: 2.3, w: .5, h: .02, y: .86, n: 3 }], { seg: 24, steps: 24 }), bm);
  for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(.7, .02, .05), dark, 0, .945, 1.35 + i * .14);
  // 뒷날개: 높은 기둥 둘 위로 넓은 날개, 끝판
  add(wingGeo(.42, .1, 1.9, .07), carbon, 0, 1.24, 1.9, -.06); add(new THREE.BoxGeometry(1.9, .012, .02), am, 0, 1.31, 2.32);
  for (const e of [-1, 1]) { add(plateGeo([[0, 0], [.56, 0], [.56, .26], [0, .2]], .02), carbon, e * .95, 1.14, 1.86); rod([e * .42, .88, 1.95], [e * .42, 1.24, 2.05], .03); }
  // 뒤: 어두운 판, 디퓨저, 빨간 등, 배기구 둘
  add(new THREE.BoxGeometry(1.5, .3, .06), dark, 0, .44, 2.33); add(new THREE.BoxGeometry(1.4, .04, .5), carbon, 0, .2, 2.15, -.3); for (const e of [-.5, -.17, .17, .5]) add(new THREE.BoxGeometry(.02, .16, .45), carbon, e, .22, 2.2, -.3);
  const rl = add(new THREE.BoxGeometry(.5, .05, .03), lm, -.52, .74, 2.33); add(new THREE.BoxGeometry(.5, .05, .03), lm, .52, .74, 2.33); add(new THREE.BoxGeometry(.5, .022, .03), lm, 0, .76, 2.33);
  for (const e of [-1, 1]) { add(new THREE.CylinderGeometry(.075, .075, .2, 16, 1, true), metal, e * .2, .42, 2.32, Math.PI / 2); add(new THREE.CircleGeometry(.07, 16), dark, e * .2, .42, 2.31); }
  // 앞: 낮은 립, 흡입구
  add(new THREE.BoxGeometry(1.7, .04, .3), carbon, 0, .15, -2.2); add(new THREE.BoxGeometry(1.1, .14, .05), dark, 0, .33, -2.3);
  // 바퀴: 열 갈래 휠, 큰 브레이크 원판과 색 캘리퍼
  const tyreG = (r, w) => { const h = w / 2, pr = [[.24, -h + .02], [r - .06, -h], [r - .02, -h + .03], [r, -h + .08], [r, h - .08], [r - .02, h - .03], [r - .06, h], [.24, h - .02]].map(([x, y]) => new THREE.Vector2(x, y)); const t = new THREE.LatheGeometry(pr, 40); t.rotateZ(Math.PI / 2); return t; };
  const W = [[-.86, -1.45, .36, .3], [.86, -1.45, .36, .3], [-.87, 1.35, .37, .34], [.87, 1.35, .37, .34]].map(([x, z, r, w]) => { const pv = new THREE.Group(), wh = new THREE.Group(); pv.position.set(x, r, z); pv.add(wh); b.add(pv); wh.add(new THREE.Mesh(tyreG(r, w), tyreM)); const e = Math.sign(x);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, w - .04, 28, 1, true), rimM); rim.rotation.z = Math.PI / 2; wh.add(rim);
    for (let k = 0; k < 10; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.03, .22, .035), metal); sp.position.x = e * (w / 2 - .03); sp.rotation.x = k / 10 * TAU; sp.translateY(.12); wh.add(sp); }
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .03, 24), metal); disc.rotation.z = Math.PI / 2; disc.position.x = e * (w / 2 - .12); wh.add(disc);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .05, 12), metal); hub.rotation.z = Math.PI / 2; hub.position.x = e * (w / 2 - .02); wh.add(hub);
    const cal = new THREE.Mesh(new THREE.BoxGeometry(.06, .16, .12), am); cal.position.set(x + e * (w / 2 - .1), r + .13, z + .06); b.add(cal);
    return { pv, wh }; });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.8), blobM); blob.rotation.x = -Math.PI / 2; blob.renderOrder = 2; const sh = new THREE.Group(); sh.add(blob); scene.add(sh);
  // 글씨: 문과 보닛에 번호, 뒤판에 이름
  const no = LIVERY.indexOf(lv) * 7 % 90 + 3, txt = (w, h, f) => new THREE.MeshBasicMaterial({ map: cvT(w, h, f, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const numT = txt(128, 128, (q) => { q.fillStyle = '#fff'; q.beginPath(); q.arc(64, 64, 58, 0, TAU); q.fill(); q.fillStyle = '#111'; q.font = '900 74px "Arial Black",Pretendard,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(no, 64, 70); });
  for (const e of [-1, 1]) { const n = new THREE.Mesh(new THREE.PlaneGeometry(.34, .34), numT); n.position.set(e * .875, .55, -.2); n.rotation.y = e * Math.PI / 2; b.add(n); }
  const nn = new THREE.Mesh(new THREE.PlaneGeometry(.3, .3), numT); nn.rotation.x = -Math.PI / 2 + .12; nn.position.set(0, .71, -1.4); b.add(nn);
  const bk = new THREE.Mesh(new THREE.PlaneGeometry(.7, .13), txt(512, 96, (q, w, h) => { q.fillStyle = '#fff'; q.font = 'italic 900 70px "Arial Black",Pretendard,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('NAERIMAK', w / 2, h / 2 + 4); })); bk.position.set(0, .5, 2.365); b.add(bk);
  b.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });
  // 불꽃: 바깥은 주황, 속은 파랑
  const fl = new THREE.Group(); fl.position.set(0, .42, 2.4); b.add(fl); for (const e of [-1, 1]) { const o = new THREE.Mesh(flameG, fireM); o.position.x = e * .2; o.frustumCulled = false; fl.add(o); const c2 = new THREE.Mesh(flameG, coreM); c2.position.x = e * .2; c2.scale.set(.5, .5, .55); c2.frustumCulled = false; fl.add(c2); } fl.visible = false;
  if (mine) g.traverse(o => o.layers.set(1));
  scene.add(g); return { g, b, W, rl, lm, sh, glow: null, fl };
}

// ── 아케이드 풍경: 출발선 앞뒤 돌집 마을, 성탑, 돌다리, 사이프러스, 점프대, 굽이 화살표, 깃발 줄, 열기구 ──
const BAL = [];
// 상자(겉면 uv를 크기에 맞춰 늘림)
const boxG = (sx, sy, sz, ku, kv = ku) => { const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k, [a, c] = f < 2 ? [sz, sy] : f < 4 ? [sx, sz] : [sx, sy]; uv.setXY(i, uv.getX(i) * a / ku, uv.getY(i) * c / kv); } return g; };
// 여러 덩어리를 한 덩어리로. 덩어리마다 userData.c 색
const geoJoin = list => { let n = 0; const G = list.map(g0 => { const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return [g, g0.userData.c || [1, 1, 1]]; }); const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), Cc = new Float32Array(n * 3); let o = 0;
  for (const [g, c] of G) { const k = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2); for (let i = 0; i < k; i++) Cc.set(c, (o + i) * 3); o += k; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.computeBoundingSphere(); return g; };
const place3 = (g, x, y, z, a) => { g.rotateY(-a); g.translate(x, y, z); return g; };
async function arcadeWorld(tex, off) {
  const R = rnd(4711), q = v();
  const [plas, stuN, roofC, roofN, stoneC, stoneN, cobC, cobN] = await Promise.all([tex('plaster_c'), tex('stucco_n', true, true), tex('roof_c'), tex('roof_n', true, true), tex('stone_c'), tex('stone_n', true, true), tex('cobble_c'), tex('cobble_n', true, true)]);
  // 마을 길: 길과 집 사이 돌 깐 보도
  const cobM = off(new THREE.MeshStandardMaterial({ map: cobC, normalMap: cobN, roughness: .95, color: C(.95, .9, .84) }), 1);
  band(cobM, s => [[-at(BL, s) - 1.6, .03, 0], [-HW - .02, .03, 1]], { wuv: 2.2, pred: town }); band(cobM, s => [[HW + .02, .03, 0], [at(BR, s) + 1.6, .03, 1]], { wuv: 2.2, pred: town });
  // 집: 벽(창과 덧문), 기와 박공 지붕
  const facT = cvT(1024, 1024, (g) => { const w = 512, h = 512; g.scale(2, 2); g.drawImage(plas.image, 0, 0, w, h); g.fillStyle = 'rgba(255,244,222,.45)'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8ccb2'; g.fillRect(150, 386, 212, 20); g.fillRect(158, 100, 196, 16); g.fillStyle = '#16130f'; g.fillRect(188, 116, 136, 270); g.fillStyle = 'rgba(150,180,200,.22)'; g.fillRect(192, 120, 60, 262); g.fillStyle = '#3a342c'; g.fillRect(253, 116, 6, 270); g.fillRect(188, 236, 136, 6); for (const x of [122, 324]) { g.fillStyle = '#5b7650'; g.fillRect(x, 112, 66, 278); g.fillStyle = 'rgba(0,0,0,.3)'; for (let y = 118; y < 386; y += 12) g.fillRect(x + 5, y, 56, 4); } });
  const walls = [], roofs = [], stones = [], TINT = [[1, .84, .6], [1, .78, .64], [1, .95, .84], [.95, .7, .52], [1, .9, .72], [.92, .62, .48]];
  const house = (cx, cy, cz, a, w, d, h, c) => { const bx = boxG(d, h, w, 3.2, 3); bx.translate(0, h / 2, 0); bx.userData.c = c; walls.push(place3(bx, cx, cy, cz, a));
    const rh = d * .28, o = .5, x0 = -d / 2 - o, x1 = d / 2 + o, z0 = -w / 2 - .35, z1 = w / 2 + .35, y0 = h - o * .56, yr = h + rh, sl = Math.hypot(d / 2 + o, rh + o * .56) / 2.4;
    const P = [x0, y0, z0, 0, yr, z0, 0, yr, z1, x0, y0, z0, 0, yr, z1, x0, y0, z1, x1, y0, z1, 0, yr, z1, 0, yr, z0, x1, y0, z1, 0, yr, z0, x1, y0, z0], U = []; for (let i = 0; i < P.length; i += 3) U.push(P[i + 2] / 2.4, P[i] === 0 ? sl : 0);
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); rg.computeVertexNormals(); roofs.push(place3(rg, cx, cy, cz, a));
    const GP = [], GU = []; for (const zz of [-w / 2, w / 2]) { const t = [[-d / 2, h, zz], [d / 2, h, zz], [0, h + rh - .05, zz]]; if (zz > 0) t.reverse(); for (const [x, y, z] of t) { GP.push(x, y, z); GU.push(x / 3.2, y / 3); } } const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(GP, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(GU, 2)); gg.computeVertexNormals(); gg.userData.c = c; walls.push(place3(gg, cx, cy, cz, a)); };
  for (const e of [-1, 1]) for (const row of [0, 1]) { let s = L - TOWN[0] + (row ? 6 : 0); const end = L + TOWN[1] - (row ? 20 : 0); while (s < end) { const w = 6 + R() * 6, d = 9 + R() * 5, fl = 2 + (R() * (row ? 3.4 : 2.6) | 0), h = fl * 3 + 1.4, sm = md(s + w / 2); if ((sm > 16 && sm < L - 16) && !(row && R() < .25)) { const b = at(e < 0 ? BL : BR, sm) + 1.6 + (row ? 16 + R() * 4 : 0); pos(sm, e * (b + d / 2), q); const gy = row ? Math.min(terrain(q.x, q.z), ty(sm) + 3) : ty(sm); house(q.x, gy - 1.4, q.z, hd(sm), w, d, h, TINT[R() * TINT.length | 0]); } s += w + (R() < .14 ? 4 + R() * 6 : .15); } }
  // 성탑 둘: 마을 뒤 언덕에 하나, 마을 끝에 종탑 하나
  const tower = (x, z, wd, ht, c) => { const y = terrain(x, z) - 2; const t = boxG(wd, ht, wd, 4); t.translate(x, y + ht / 2, z); t.userData.c = c; stones.push(t); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const k = (j + .5) / 3 * wd - wd / 2, [dx, dz] = [[k, -wd / 2], [k, wd / 2], [-wd / 2, k], [wd / 2, k]][i], m = boxG(1.1, 1.4, 1.1, 4); m.translate(x + dx, y + ht + .7, z + dz); m.userData.c = c; stones.push(m); } const cap = boxG(wd + .8, .6, wd + .8, 4); cap.translate(x, y + ht - .2, z); cap.userData.c = c; stones.push(cap); };
  pos(md(L - 90), -46, q); tower(q.x, q.z, 9, 30, [1, .95, .85]); pos(150, 40, q); tower(q.x, q.z, 6, 24, [1, .88, .74]);
  // 돌다리: 가운데 큰 아치 밑으로 길이 지나고, 양옆에 작은 아치
  for (const s of BRIDGES) { const sh = new THREE.Shape(), arch = (x0, x1, sy) => { sh.lineTo(x0, -16); sh.lineTo(x0, sy); sh.absarc((x0 + x1) / 2, sy, (x1 - x0) / 2, Math.PI, 0, true); sh.lineTo(x1, -16); }; sh.moveTo(-46, -16); arch(-40, -33, 3); arch(-28, -21, 3); arch(-12, 12, 7); arch(21, 28, 3); arch(33, 40, 3); sh.lineTo(46, -16); sh.lineTo(46, 22); sh.lineTo(-46, 22); sh.lineTo(-46, -16);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 6, bevelEnabled: false, curveSegments: 18 }), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4); g.translate(0, 0, -3); g.userData.c = [1, .92, .8]; const p = pos(s, 0); stones.push(place3(g, p.x, p.y, p.z, hd(s)));
    for (const e of [-1, 1]) { const pr = boxG(92, 1.1, .6, 4); pr.translate(0, 22.5, e * 2.7); pr.userData.c = [.95, .88, .76]; stones.push(place3(pr, p.x, p.y, p.z, hd(s))); } }
  const wallM = new THREE.MeshStandardMaterial({ map: facT, normalMap: stuN, normalScale: new THREE.Vector2(.5, .5), vertexColors: true, roughness: .95 }), roofM = new THREE.MeshStandardMaterial({ map: roofC, normalMap: roofN, roughness: .8, color: C(1, .9, .82), side: THREE.DoubleSide }), stoneM = new THREE.MeshStandardMaterial({ map: stoneC, normalMap: stoneN, roughness: 1, vertexColors: true, side: THREE.DoubleSide });
  for (const [L0, m] of [[walls, wallM], [roofs, roofM], [stones, stoneM]]) { const o = new THREE.Mesh(geoJoin(L0), m); o.castShadow = o.receiveShadow = true; world.add(o); } tk_();
  // 기둥 말뚝: 마을 보도 끝
  { const o = new THREE.Object3D(), l = []; for (let s = L - TOWN[0]; s < L + TOWN[1]; s += 7) { const sm = md(s); if (sm < 14 || sm > L - 14) continue; for (const e of [-1, 1]) { pos(sm, e * (at(e < 0 ? BL : BR, sm) - .7), o.position); o.position.y += .45; o.updateMatrix(); l.push(o.matrix.clone()); } } const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.13, .16, .9, 10), new THREE.MeshStandardMaterial({ color: C(.2, .21, .2), metalness: .3, roughness: .6 }), l.length); l.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = true; world.add(m); }
  // 깃발 줄: 마을 길 위를 가로지른다
  { const P = [], Cc = [], I = [], cols = [[.85, .12, .1], [.95, .95, .92], [.1, .55, .25], [.98, .75, .1]], a0 = v(), a1 = v(); for (let s = L - TOWN[0] + 20; s < L + TOWN[1] - 20; s += 24) { const sm = md(s); if (sm < 20 || sm > L - 20) continue; const bl = at(BL, sm) + 1, br = at(BR, sm) + 1, n = 22, y0 = ty(sm) + 8; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + .8) / n, tm = (i + .4) / n, sag = t => 1.6 * 4 * t * (1 - t); pos(sm, mix(-bl, br, t0), a0); pos(sm, mix(-bl, br, t1), a1); const k = P.length / 3, c = cols[i % 4]; P.push(a0.x, y0 - sag(t0), a0.z, a1.x, y0 - sag(t1), a1.z); pos(sm, mix(-bl, br, tm), a0); P.push(a0.x, y0 - sag(tm) - .75, a0.z); I.push(k, k + 1, k + 2); for (let j = 0; j < 3; j++) Cc.push(...c); } } const m = meshOf(P, I, Cc, null, lam({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = false; }
  // 점프대: 분홍 화살표가 빛나는 비탈
  { const rampT = cvT(128, 256, (g, w, h) => { g.fillStyle = '#26081f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ff3fb4'; g.lineWidth = 15; g.lineJoin = 'miter'; for (let y = -30; y < h; y += 64) { g.beginPath(); g.moveTo(16, y + 54); g.lineTo(w / 2, y + 14); g.lineTo(w - 16, y + 54); g.stroke(); } g.fillStyle = '#ffd1ef'; g.fillRect(0, 0, 9, h); g.fillRect(w - 9, 0, 9, h); });
    const tm = new THREE.MeshBasicMaterial({ map: rampT, color: C(2.2, 2.2, 2.2), side: THREE.DoubleSide }), sm = lam({ color: C(.14, .12, .14), side: THREE.DoubleSide });
    for (const Rm of RAMPS) { const P = [], U = [], I = [], N = 8; for (let i = 0; i <= N; i++) { const t = i / N, s = Rm.s0 + t * Rm.len; for (const k of [0, 1]) { pos(s, Rm.c + (k ? 1 : -1) * Rm.hw, q); P.push(q.x, q.y + t * Rm.h + .03, q.z); U.push(k, t * 2); } } for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } meshOf(P, I, null, U, tm);
      const S = [], SI = [], e1 = Rm.s0 + Rm.len; for (const k of [-1, 1]) { const b0 = S.length / 3; pos(Rm.s0, Rm.c + k * Rm.hw, q); S.push(q.x, q.y, q.z); pos(e1, Rm.c + k * Rm.hw, q); S.push(q.x, q.y, q.z, q.x, q.y + Rm.h + .03, q.z); SI.push(b0, b0 + 1, b0 + 2); } { const b0 = S.length / 3; for (const [u, hh] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos(e1, Rm.c + u * Rm.hw, q); S.push(q.x, q.y + hh * (Rm.h + .03), q.z); } SI.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); } meshOf(S, SI, null, null, sm); } }
  // 굽이 화살표: 굽이 바깥 담 위에 초록 화살표 판
  { const chT = cvT(256, 128, (g, w, h) => { g.fillStyle = '#0a3319'; g.fillRect(0, 0, w, h); g.fillStyle = '#5bff86'; for (let i = 0; i < 3; i++) { const x = 30 + i * 72; g.beginPath(); g.moveTo(x, 16); g.lineTo(x + 28, 16); g.lineTo(x + 64, 64); g.lineTo(x + 28, 112); g.lineTo(x, 112); g.lineTo(x + 36, 64); g.closePath(); g.fill(); } g.strokeStyle = '#e8ffe8'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); });
    const P = [], U = [], I = []; let inC = 0; for (let s = 0; s < L; s += 2) { const k = KV[s], c = Math.abs(k) > .0065; if (c && !inC && !town(s)) { const e = k > 0 ? -1 : 1; for (let j = 0; j < 4; j++) { const ss = md(s - 12 + j * 15); if (town(ss)) continue; const b = (e < 0 ? at(BL, ss) : at(BR, ss)) + .25, a = hd(ss), cx = at(X, ss) + Math.cos(a) * e * (b + 1.4), cz = at(Z, ss) + Math.sin(a) * e * (b + 1.4), y = ty(ss), rx = Math.cos(a) * 1.4, rz = Math.sin(a) * 1.4, o = P.length / 3; P.push(cx - rx, y + 1, cz - rz, cx + rx, y + 1, cz + rz, cx + rx, y + 2.4, cz + rz, cx - rx, y + 2.4, cz - rz); const f = k < 0; U.push(f ? 1 : 0, 0, f ? 0 : 1, 0, f ? 0 : 1, 1, f ? 1 : 0, 1); I.push(o, o + 1, o + 2, o, o + 2, o + 3); } } inC = c; }
    if (P.length) meshOf(P, I, null, U, new THREE.MeshBasicMaterial({ map: chT, color: C(1.7, 1.7, 1.7), side: THREE.DoubleSide })); }
  tk_(); await wait();
  // 사이프러스: 좁고 높은 바늘잎 나무. 길가 가로수 줄, 언덕 위 무리, 밭 사이 줄
  {
    const L2 = [], add2 = (x, z, hh) => { const n = near(x, z); if (n[0] < 20 || (town(n[2] ?? 0) && n[0] < 45)) return; L2.push([x, terrain(x, z, n) - .3, z, hh * (.85 + R() * .4), .9 + R() * .25]); };
    for (let k = 0; k < 4; k++) { const s0 = (TOWN ? TOWN[1] : 0) + 60 + R() * (L - 600); for (let s = s0; s < s0 + 160; s += 8) for (const e of [-1, 1]) { pos(md(s), e * (at(e < 0 ? BL : BR, md(s)) + 6), q); add2(q.x, q.z, 13); } }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < L; i += 5) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); }
    for (let k = 0; k < 60; k++) { const cx = mix(x0 - 350, x1 + 350, R()), cz = mix(z0 - 350, z1 + 350, R()), a = R() * TAU, n = 5 + R() * 12 | 0; for (let i = 0; i < n; i++) add2(cx + Math.cos(a) * i * 9, cz + Math.sin(a) * i * 9, 12); }
    for (let k = 0; k < 140; k++) { const cx = mix(x0 - 400, x1 + 400, R()), cz = mix(z0 - 400, z1 + 400, R()), n = 2 + R() * 6 | 0; for (let i = 0; i < n; i++) add2(cx + (R() - .5) * 18, cz + (R() - .5) * 18, 10 + R() * 5); }
    const CT = { NV: 8, trees: IMP.fir.trees.map(t => ({ w: t.w * .5, h: t.h, y0: t.y0 - 2.6 })) }, l = []; for (const [x, y, z, hh, wk] of L2) { const c = .8 + R() * .25; l.push(x, y, z, R() * TAU, hh / 15.5 * wk, R() * 3 | 0, .62 * c, .72 * c, .62 * c); }
    world.add(await impostor({ T: CT, l }, 'imp_fir', 0)); }
  // 열기구
  { const PAL = ['#e63b2e', '#f2c43c', '#2a6fdb', '#f4f4f0', '#21a366', '#ff7a1a', '#7a3fd0']; for (let i = 0; i < 7; i++) { const c1 = PAL[i % PAL.length], c2 = PAL[(i * 3 + 2) % PAL.length], t = cvT(256, 32, (g, w, h) => { for (let k = 0; k < 12; k++) { g.fillStyle = k % 2 ? c1 : c2; g.fillRect(k * w / 12, 0, w / 12 + 1, h); } }, false);
    const bg = new THREE.Group(), env = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), lam({ map: t })); env.scale.y = 1.2; const bs = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 2.2), lam({ color: C(.35, .24, .14) })); bs.position.y = -14; bg.add(env, bs); const a = R() * TAU, r = 380 + R() * 520; bg.position.set(Math.cos(a) * r + 200, 120 + R() * 110, Math.sin(a) * r + 280); BAL.push({ o: bg, y: bg.position.y, p: R() * TAU }); world.add(bg); } }
}
const tk_ = () => { };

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
  au.wind = loop('bandpass', 500, .5); au.grit = loop('bandpass', 700, .7); au.kerb = loop('lowpass', 140, 2); if (ARC) au.nos = loop('bandpass', 1900, .5);
  for (const k of ['bump1.wav', 'bump2.wav', 'crash.wav', 'cheers.m4a']) fetch('a/' + k).then(r => r.arrayBuffer()).then(b => A.decodeAudioData(b, x => au.B[k.split('.')[0]] = x, () => { })).catch(() => { });
}
const aset = (p, x, t = .05) => p.setTargetAtTime(x, au.A.currentTime, t);
function play(n, g = 1, rate = 1, off = 0, dur) { const A = au.A; if (!A || !au.B[n]) return; const s = A.createBufferSource(), q = A.createGain(); s.buffer = au.B[n]; s.playbackRate.value = rate * (.95 + Math.random() * .1); q.gain.setValueAtTime(0, A.currentTime); q.gain.linearRampToValueAtTime(g, A.currentTime + .03); s.connect(q).connect(au.out); s.start(A.currentTime, off, dur); if (dur) q.gain.setTargetAtTime(0, A.currentTime + dur - .6, .25); }
function whoosh() { const A = au.A; if (!A) return; const t = A.currentTime, o = A.createOscillator(), q = A.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(420, t + .5); q.gain.setValueAtTime(.0001, t); q.gain.exponentialRampToValueAtTime(.3, t + .05); q.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(q).connect(au.out); o.start(t); o.stop(t + .75); }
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
  cars.forEach((r, i) => { const slot = i === 0 ? ME : i <= ME ? i - 1 : i, d = -12 - slot * 7.5, u = slot % 2 ? 2.6 : -2.6; Object.assign(r, { slot, d, u, v: 0, vu: 0, st: 0, y: ty(d), brk: 0, ab: 0, surf: 0, gear: 1, rpm: 4000, lap: 0, lapT: 0, laps: [], done: 0, draft: 0, pw: 1, skill: i ? [1.0, .992, .985, .978, .97, .963, .955][i - 1] : 1, sd: i * 1.7, hitT: -9, n: ARC ? .35 : 0, on: 0, boost: 0, bf: 0, h: 0, vy: 0, air: 0, rp: null, dft: 0, dg: 0 }); });
  T = 0; shake = kick = hit = 0; lastRank = 0; camU = me.u; camA = hd(me.d); camY = 0; flash = 0;
}
const say = (t, small) => { const e = $('#say'); e.textContent = t; e.classList.toggle('s', !!small); e.classList.remove('p'); void e.offsetWidth; e.classList.add('p'); };
const sdiff = (a, b) => { const d = a.d - b.d; return d - Math.round(d / L) * L; };
function surface(r) { const s = md(r.d), au_ = Math.abs(r.u), left = r.u < 0; if (au_ <= HW) return 0; if (au_ < HW + KW && zoneAt(KERB, s)) return 1; if (au_ < RO && zoneAt(left ? RUNL : RUNR, s) && !pit(s)) return 2; return 3; }
function step(r, x, brk, dt) {
  const s = md(r.d), k = kap(s), sf = r.surf = r.air ? 0 : surface(r), bo = r.boost, dr = r.dft;
  const top = [TOP, TOP - 6, TOP - 20, ARC ? 45 : 30][sf] * r.pw * (1 + r.draft * .06) * (1 + bo * .26);
  if (brk && !dr) r.v = Math.max(0, r.v - (sf === 3 ? 18 : 34) * dt); else if (r.v < top && !r.air) r.v += (ARC ? 19 : 15.5) * (1 - (r.v / top) ** 2) * dt + (r.v < 8 ? 6 * dt : 0) + bo * 16 * dt;
  if (dr) r.v -= 4.5 * dt; // 드리프트: 조금만 느려지고 더 꺾인다
  if (r.v > top) r.v -= (sf === 3 ? 26 : 8) * dt; r.v = Math.max(0, r.v - grade(s) * 5 * dt);
  const grip = (sf === 3 ? .55 : sf === 2 ? .9 : 1) * (r.air ? .25 : 1) * (dr ? 1.55 : 1), lv = Math.min(1, r.v / 8);
  const vuT = (x * (SA + r.v * SB) * grip - k * r.v * r.v * CF) * lv; r.vu = clamp(ease(r.vu, vuT, sf === 3 ? 3 : 6.5, dt), -16, 16);
  r.u += r.vu * dt; r.d += r.v * dt;
  const B = r.u < 0 ? at(BL, s) : at(BR, s); if (Math.abs(r.u) > B - 1) { const e = Math.sign(r.u), im = Math.abs(r.vu); r.u = e * (B - 1); r.vu = -e * Math.min(4, im * .35 + .5); r.v *= im > 4 ? (ARC ? .9 : .8) : .97; if (r === me && T - r.hitT > .25) { r.hitT = T; shake = Math.max(shake, .6 + im * .1); hit = .25; play(im > 6 ? 'crash' : 'bump1', Math.min(1.2, .3 + im * .1), .9); navigator.vibrate?.(Math.min(90, 20 + im * 8)); } }
  r.st = ease(r.st, x, 10, dt);
  // 기어와 회전수
  let g = 1; while (g < 8 && r.v > GEAR[g]) g++; if (g !== r.gear) { if (g > r.gear && !brk) { if (r === me) flash = .07; if (ARC && !r.on) r.bf = .09; } r.gear = g; } const lo = GEAR[g - 1] * .82, hi = GEAR[g]; r.rpm = clamp(5200 + (r.v - lo) / Math.max(1, Math.min(hi, 95) - lo) * 6800, 4200, 12400);
  // 랩
  const lp = Math.floor(r.d / L); if (r.d > 0 && lp > r.lap) { r.lap = lp; const t = T - r.lapT; r.laps.push(t); r.lapT = T; if (r === me) lapDone(lp, t); } if (!r.done && r.d >= LAPS * L) { r.done = T; if (r === me) finish(); }
  if (sf === 3 && r.v > 8 && Math.random() < dt * 40) puff(r, DIRT, .55, 1.1); if (brk && r.v > 30 && r === me && Math.random() < dt * (dr ? 40 : 6)) puff(r, SMOKE, dr ? .3 : .18, dr ? 1.3 : .8);
  if (ARC) jump(r, dt);
}
// 점프대: 비탈을 타고 오르다 끝에서 뜬다. 떠 있는 동안 부스터가 찬다
function jump(r, dt) {
  if (r.air) { r.vy -= 15 * dt; r.h += r.vy * dt; if (r.h <= 0) { r.h = 0; r.air = 0; if (r === me) { shake = Math.max(shake, .5); play('bump2', .7, .8); navigator.vibrate?.(30); r.n = Math.min(1, r.n + .1); } } return; }
  const s = md(r.d); for (const R of RAMPS) { const t = (s - R.s0) / R.len; if (t >= 0 && t <= 1 && Math.abs(r.u - R.c) < R.hw + .5) { r.rp = R; r.h = t * R.h; return; } }
  if (r.rp) { const R = r.rp; r.rp = null; if (md(r.d) - R.s0 >= R.len - .6 && r.v > 5) { r.air = 1; r.vy = r.v * R.h / R.len * 1.1; r.h = R.h; if (r === me) say('점프!', true); } else r.h = 0; }
}
// 부스터: 통이 차면 누를 수 있고, 누르면 통이 빌 때까지 빨라진다
function nitro(r, dt) { if (r.on) { r.n -= dt * .36; if (r.n <= 0) { r.n = 0; r.on = 0; } } else r.n = Math.min(1, r.n + dt * (.045 + (r.dft ? .32 : 0) + (r.air ? .35 : 0))); r.boost = ease(r.boost, r.on ? 1 : 0, r.on ? 7 : 3, dt); }
// 다른 차: 굽이 안쪽을 타고, 앞차가 느리면 옆으로 비켜 추월한다
function brain(r) {
  const s = md(r.d), la = r.v * .55 + 10, s1 = md(r.d + la);
  let w = clamp(kap(s1) * 110, -1, 1) * (HW - 1.7) + Math.sin(r.d * .004 + r.sd) * .9;
  for (const o of cars) { if (o === r) continue; const ds = sdiff(o, r); if (ds > 0 && ds < 20 && Math.abs(o.u - r.u) < 2.4 && r.v > o.v - 1.5) { const side = o.u > .5 ? -1 : o.u < -.5 ? 1 : (r.sd % 2 > 1 ? 1 : -1); w = o.u + side * 2.7; } }
  w = clamp(w, -HW + 1.1, HW - 1.1); const need = kap(s) * r.v * r.v * CF;
  return clamp(((w - r.u) * 1.5 + need - r.vu * .3) / (SA + r.v * SB), -1, 1);
}
function aiSpeed(r) { const s = md(r.d); if (ARC && !r.on && r.n > .55 && at(VAI, s + 25) >= TOP && at(VAI, s + 90) >= TOP && Math.random() < .006) r.on = 1; let vt = Math.min(at(VAI, s + 3), TOP) * r.skill * D.ai * (1 + r.boost * .2); if (!me.done) vt *= 1 + clamp(sdiff(me, r) / 350, D.lo, D.hi); r.pw = vt / TOP * 1.08; return r.v > vt + .8; }
function race(dt) {
  T += dt;
  const xm = auto ? brain(me) : inp.l || inp.r ? clamp(inp.r - inp.l, -1, 1) : tiltX(); inp.x = ease(inp.x, xm, xm ? 8 : 12, dt);
  if (ARC) { if (inp.nos) { inp.nos = 0; if (!me.on && me.n >= .2 && state === 'go') { me.on = 1; kick = .7; whoosh(); } } me.dft = !auto && inp.brk && me.v > 20 && !me.air ? 1 : 0; for (const r of cars) nitro(r, dt); }
  for (const r of cars) {
    if (r === me && !me.done && !auto) { const vp = at(VME, md(r.d) + 4); me.ab = me.v > vp + D.assist * (ARC ? 1.5 : 1) + me.boost * 12 && !me.dft ? 1 : 0; me.brk = inp.brk || me.ab; me.pw = 1; step(me, inp.x, me.brk, dt); }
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
  r.dg = ease(r.dg, r.dft ? clamp(r.st * 1.5, -1, 1) * .45 : 0, r.dft ? 4 : 6, dt); const s = md(r.d), a = hd(s), yaw = Math.atan2(r.vu, Math.max(8, r.v)) * .85 + r.st * .04 + r.dg; pos(s, r.u, r.g.position); r.y = r.g.position.y; const gr = grade(s);
  f.set(Math.sin(a + yaw), gr, -Math.cos(a + yaw)).normalize(); rr.crossVectors(f, UP).normalize(); up.crossVectors(rr, f); m4.makeBasis(rr, up, t1.copy(f).negate()); r.g.quaternion.setFromRotationMatrix(m4);
  const sf = r.surf, rough = sf === 3 ? .05 : sf === 1 ? .018 : 0; r.b.position.y = rough ? (Math.random() - .5) * rough * Math.min(1, r.v / 20) : 0; r.b.rotation.z = clamp(-kap(s) * r.v * r.v * .0009, -.03, .03); r.b.rotation.x = r.brk ? .012 : -.006 * (r.v > 10 ? 1 : 0); if (r.rp) r.b.rotation.x = Math.atan(r.rp.h / r.rp.len); else if (r.air) r.b.rotation.x = clamp(Math.atan2(r.vy, Math.max(10, r.v)) * 1.2, -.25, .3);
  for (let i = 0; i < 4; i++) { r.W[i].wh.rotation.x -= r.v * dt / .36; if (i < 2) r.W[i].pv.rotation.y = -r.st * .32; }
  r.sh.position.copy(r.g.position); r.sh.position.y += .03; r.sh.rotation.set(0, -a - yaw, 0); r.g.position.y += r.h;
  if (r.fl) { r.bf = Math.max(0, r.bf - dt); const k = Math.max(r.boost, r.bf > 0 ? .4 : 0), on = k > .04; r.fl.visible = on; if (on) { const f2 = .85 + Math.random() * .3; r.fl.scale.set(f2 * (.9 + k * .7), f2 * (.9 + k * .7), k * (1.5 + Math.random() * .9)); } }
  const lit = r.brk ? 1 : .55 + .45 * (Math.sin(T * 18 + r.sd) > 0 ? 1 : 0); r.lm.color.setRGB(1.6 * lit + .2, .12 * lit, .08 * lit); if (r.glow) r.glow.material.opacity = .08 + lit * .16;
}
let tt = 0; const n3 = () => Math.sin(tt * 71.3) * .6 + Math.sin(tt * 113.7 + 1.3) * .4;
function view(dt) {
  const r = me, s = md(r.d), sp = clamp(r.v / TOP, 0, 1.1); tt += dt;
  const a = hd(s) + Math.atan2(r.vu, Math.max(10, r.v)) * .5; camA += adiff(a - camA) * (1 - Math.exp(-6 * dt)); camU = ease(camU, r.u, 5.5, dt);
  const asp = W / H, portrait = asp < 1, bo = r.boost, back = ARC ? 5.7 + sp * .6 + bo * 1 : 5.5 + sp * .4, hgt = ARC ? 1.85 - sp * .12 : 1.12 - sp * .06, F = t1.set(Math.sin(camA), 0, -Math.cos(camA)), R = t2.set(Math.cos(camA), 0, Math.sin(camA));
  const p = r.g.position, cx = p.x - F.x * back + R.x * (camU - r.u) * .5, cz = p.z - F.z * back + R.z * (camU - r.u) * .5, gy = ty(s - back) + hgt; camY = ease(camY || gy, Math.max(gy, p.y + hgt * .8), 8, dt);
  const sh = shake * .06 + (r.surf === 3 ? .04 : r.surf === 1 ? .015 : 0) * Math.min(1, r.v / 25);
  cam.position.set(cx + n3() * sh, camY + Math.sin(tt * 53) * sh, cz + Math.sin(tt * 61) * sh);
  const la = 14, lk = v(p.x + F.x * la, p.y + (ARC ? 1.1 : .62) - kick * .2 + (grade(s + 8) - grade(s)) * 6, p.z + F.z * la);
  let fw = (portrait ? mix(80, 98, sp) : mix(56, 70, sp)) + r.draft * 3 + kick * 3 + bo * (portrait ? 8 : 10);
  if (state === 'menu' || state === 'end') { orbit += dt * (state === 'menu' ? .18 : .25); const o = state === 'menu' ? 2.6 + Math.sin(orbit) * .5 : Math.PI + orbit, rd = state === 'menu' ? 7.5 : 8.5; cam.position.set(p.x + Math.sin(a + o) * rd, p.y + (state === 'menu' ? 1.6 : 2.4), p.z - Math.cos(a + o) * rd); lk.set(p.x, p.y + .6, p.z); fw = portrait ? 66 : 46; }
  cam.lookAt(lk); if (state !== 'menu' && state !== 'end') cam.rotateZ(clamp(kap(s) * r.v * r.v * .0011, -.07, .07) + n3() * sh * .15);
  fov = ease(fov, fw, 4, dt); cam.fov = fov; cam.aspect = asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); dome.position.copy(cam.position);
  shake = ease(shake, 0, 4, dt); kick = ease(kick, 0, 4, dt); hit = Math.max(0, hit - dt); flash = Math.max(0, flash - dt);
  const kb = state === 'go' || state === 'end' ? clamp((r.v - 22) / 55, 0, 1) : 0; post.uniforms.b.value = ease(post.uniforms.b.value, kb * (portrait ? .13 : .095) * (1 + r.draft * .25 + bo * .7) + kick * .04, 6, dt); for (const b of BAL) b.o.position.y = b.y + Math.sin(tt * .25 + b.p) * 4; post.uniforms.vg.value = .22 + kb * .18; post.uniforms.c.value.set(.5 + clamp(adiff(hd(s + 30) - hd(s)) * .35, -.12, .12), portrait ? .58 : .55); post.uniforms.ex.value = .97;
  $('#hit').style.opacity = Math.min(.8, hit * 3);
  dust.step(dt);
  if (au.A) { const thr = state === 'go' && T > 0 && !r.brk ? 1 : state === 'go' && count > 0 && inp.rev ? .8 : 0, rpm = state === 'go' && T <= 0 ? 4200 + (inp.rev ? 6500 : 0) : r.rpm; engSet(au.me, rpm * (flash > 0 ? .9 : 1) * (1 + r.boost * .06), thr, state === 'menu' ? .5 : 1); if (au.nos) aset(au.nos.g.gain, r.boost * .32 + (r.dft ? .12 : 0)); let nb = null, nd = 1e9; for (const o of cars) { if (o === me) continue; const d = Math.abs(sdiff(o, me)) + Math.abs(o.u - me.u); if (d < nd) { nd = d; nb = o; } } if (nb) engSet(au.ai, nb.rpm, nb.brk ? 0 : 1, state === 'menu' ? .25 : clamp(1.4 / (1 + nd / 9), 0, 1), clamp((nb.u - me.u) / 6, -.8, .8)); const k = r.v / TOP; aset(au.wind.b.frequency, 300 + k * 1500); aset(au.wind.g.gain, k * k * .35); aset(au.grit.g.gain, r.surf === 3 ? Math.min(1, r.v / 20) * .5 : r.surf === 2 ? k * .12 : 0); aset(au.kerb.g.gain, r.surf === 1 ? Math.min(1, r.v / 20) * 1.2 : 0, .02); }
}
// ── 미니맵 ──
const mini = { c: $('#mini'), n: 0 };
function miniBuild() { const cv = mini.c, d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth || 118, h = cv.clientHeight || 96; cv.width = w * d; cv.height = h * d; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < L; i += 5) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); } const pad = 9 * d, k = Math.min((cv.width - pad * 2) / (x1 - x0), (cv.height - pad * 2) / (z1 - z0)), ox = (cv.width - (x1 - x0) * k) / 2 - x0 * k, oy = (cv.height - (z1 - z0) * k) / 2 - z0 * k; mini.tf = (x, z) => [x * k + ox, z * k + oy]; mini.d = d;
  const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const g = o.getContext('2d'); g.fillStyle = 'rgba(8,10,16,.45)'; g.beginPath(); g.roundRect(0, 0, o.width, o.height, 12 * d); g.fill(); g.lineJoin = 'round'; for (const [lw, c] of [[5, 'rgba(0,0,0,.45)'], [2.4, 'rgba(255,255,255,.92)']]) { g.strokeStyle = c; g.lineWidth = lw * d; g.beginPath(); for (let i = 0; i <= L; i += 5) { const [px, py] = mini.tf(X[Math.min(i, L)], Z[Math.min(i, L)]); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.stroke(); } const [sx, sy] = mini.tf(X[0], Z[0]); g.fillStyle = '#fff'; g.fillRect(sx - 1.5 * d, sy - 5 * d, 3 * d, 10 * d); mini.bg = o; }
function miniDraw() { if (!mini.bg) return; const cv = mini.c, g = cv.getContext('2d'), d = mini.d; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(mini.bg, 0, 0); for (const r of [...cars.filter(o => o !== me), me]) { const s = md(r.d), [x, y] = mini.tf(at(X, s), at(Z, s)); g.fillStyle = r === me ? '#ff3b30' : LIVERY[cars.indexOf(r)].main; g.strokeStyle = r === me ? '#fff' : 'rgba(0,0,0,.6)'; g.lineWidth = (r === me ? 1.8 : 1.1) * d; g.beginPath(); g.arc(x, y, (r === me ? 4.4 : 2.9) * d, 0, TAU); g.fill(); g.stroke(); } }
const el = { r: $('#rank'), l: $('#lap'), s: $('#spd span'), g: $('#spd i'), b: $('#brk'), dr: $('#draft'), n: $('#nbar'), ni: $('#nbar i'), nb: $('#nos') }; let hr = 0, hs = -1;
function hud() { if (++mini.n % 2 === 0) miniDraw(); const n = rank(); if (n !== hr) { hr = n; el.r.innerHTML = `${n}<small>/ ${cars.length}</small>`; } const k = Math.round(me.v * 3.6); if (k !== hs) { hs = k; el.s.textContent = k; el.g.textContent = me.v < .5 ? 'N' : me.gear; } const lp = clamp(me.lap + 1, 1, LAPS), lt = T > 0 ? T - me.lapT : 0, bl = me.laps.length ? Math.min(...me.laps) : 0; el.l.innerHTML = `<b>${lp}</b> / ${LAPS} 바퀴<span>${fmt(Math.max(0, lt))}${bl ? ' · 최고 ' + fmt(bl) : ''}</span>`; el.b.classList.toggle('auto', !!me.ab && !inp.brk); el.dr.classList.toggle('on', me.draft > .5); if (ARC) { el.ni.style.width = (me.n * 100).toFixed(1) + '%'; el.n.classList.toggle('on', !!me.on); el.n.classList.toggle('full', me.n > .99); el.nb.classList.toggle('rdy', !me.on && me.n >= .2); el.nb.classList.toggle('on', !!me.on); } }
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
const draw = () => { renderer.info.reset(); if (me) { const p = me.g.position, k = 32 / 4096; sun.target.position.set(Math.round(p.x / k) * k, Math.round(p.y / k) * k, Math.round(p.z / k) * k); sun.position.copy(sun.target.position).addScaledVector(SUN, 60); sun.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; } cam.layers.set(0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(bRT); renderer.render(bScene, pCam); renderer.setRenderTarget(null); renderer.clear(); renderer.toneMapping = THREE.NoToneMapping; renderer.render(pScene, pCam); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = post.uniforms.ex.value; dome.visible = false; cam.layers.set(1); renderer.render(scene, cam); dome.visible = true; cam.layers.set(0); };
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
{ const nb = $('#nos'); nb.addEventListener('pointerdown', e => { e.preventDefault(); inp.nos = 1; nb.classList.add('dn'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) nb.addEventListener(n, () => nb.classList.remove('dn')); }
addEventListener('keydown', e => { if (e.repeat) return; key[e.code] = 1; if (/ArrowUp|KeyW|ShiftLeft|ShiftRight/.test(e.code)) inp.nos = 1; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if ((e.code === 'Enter' || e.code === 'Space') && (state === 'menu' || body.classList.contains('done'))) { go(); return; } if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'KeyS') brake(1); setT(); });
addEventListener('keyup', e => { key[e.code] = 0; if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'KeyS') brake(0); setT(); }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { touch.clear(); for (const k in key) key[k] = 0; brake(0); });
document.addEventListener('visibilitychange', () => { paused = document.hidden; last = 0; if (au.A) document.hidden ? au.A.suspend() : au.A.resume(); });
const showMute = () => { if (au.out) au.out.gain.setTargetAtTime(au.on ? .7 : 0, au.A.currentTime, .05); $('#mute .w').setAttribute('d', au.on ? 'M15.5 8.8a4.5 4.5 0 0 1 0 6.4M18.3 6a8.5 8.5 0 0 1 0 12' : 'M16 9.5l5 5M21 9.5l-5 5'); }; $('#mute').onclick = () => { au.on = !au.on; localStorage.setItem('naerimak-mute', au.on ? '0' : '1'); showMute(); $('#mute').blur(); }; showMute();
const full = () => { const d = document.documentElement; if (!matchMedia('(pointer:coarse)').matches || document.fullscreenElement || document.webkitFullscreenElement) return; const fq = d.requestFullscreen || d.webkitRequestFullscreen; try { fq?.call(d, { navigationUI: 'hide' })?.catch?.(() => { }); } catch { } };
function go() { if (state === 'load') return; audioStart(); askTilt(); full(); tilt.n = null; reset(); mode('run'); state = 'go'; count = .001; outAt = 4.0 + .5 + Math.random() * .9; lights(0); $('#lights').classList.add('on'); document.activeElement?.blur(); }
// 처음 화면: 자전거 게임으로 가거나 이 서킷 메뉴로 돌아온다
$('#start').onclick = () => go(); $('#again').onclick = () => go();
$('#back2').onclick = () => { if (state !== 'end') return; state = 'menu'; reset(); mode(''); };
$('#games [data-g=bike]').onclick = () => { localStorage.setItem('naerimak-game', 'bike'); location.href = './?game=bike'; }; $('#games [data-g=gun]').onclick = () => { localStorage.setItem('naerimak-game', 'gun'); location.href = './?game=gun'; }; localStorage.setItem('naerimak-game', 'circuit');
document.querySelector('.sub').textContent = `${MD.name} · ${LAPS}바퀴 · 8대${ARC ? ' · 아케이드' : ''}`; if (ARC) { body.classList.add('arc'); $('.how').innerHTML = '왼쪽·오른쪽을 눌러 핸들 · 가운데를 누르고 꺾으면 드리프트<br>불꽃 단추를 누르면 부스터'; $('#brk span').textContent = '드리프트'; $('#brk').setAttribute('aria-label', '드리프트'); }
// 서킷 고르기: 길을 처음부터 다시 지어야 하니 페이지를 새로 연다
{ const sg = $('#cmaps'); for (const c of CIRCUITS) { const b = document.createElement('button'); b.textContent = c.name; if (c === CM) b.className = 'on'; b.onclick = () => { if (c === CM || state !== 'menu') return; localStorage.setItem('circuit-map', c.id); location.href = `race.html?map=${c.id}`; }; sg.append(b); } }
const showDiff = () => { const sg = $('#diff'); sg.innerHTML = ''; DIFF.forEach((d, i) => { const b = document.createElement('button'); b.textContent = d.name; if (i === diff) b.className = 'on'; b.onclick = () => { diff = i; D = DIFF[i]; localStorage.setItem('circuit-diff', i); showDiff(); }; sg.append(b); }); }; showDiff();
const wait = () => new Promise(r => setTimeout(r, 0));
// ── 불러오기 ──
(async () => {
  let n = 0; const tk = () => { $('#load b i').style.width = Math.min(96, ++n * 2.2) + '%'; };
  try {
    await build(tk); cars = LIVERY.map((lv, i) => { const c = (ARC ? makeGT : makeCar)(lv, i === 0); return Object.assign(c, { i }); }); me = cars[0]; reset(); miniBuild();
    state = 'go'; count = 0; for (const s of [0, 500, 1000, 1500, 2000, 2500]) { me.d = s; for (const r of cars) if (r !== me) r.d = s + 10 + r.i * 6; for (const r of cars) place(r, .016); view(.016); draw(); tk(); await wait(); }
    reset(); state = 'menu'; mode(''); tick(.016); $('#load').style.opacity = 0; $('#load').style.pointerEvents = 'none'; requestAnimationFrame(loop);
  } catch (e) { console.error(e); $('#load p').textContent = '불러오지 못했어요. 인터넷을 확인하고 새로고침해 주세요.'; }
  if (/[?&]dev/.test(location.search)) window.G = { get cars() { return cars; }, get me() { return me; }, get state() { return state; }, get T() { return T; }, L, inp, RAMPS, BRIDGES, go, renderer, cam, auto(x) { auto = x; }, pause(x) { paused = x; last = 0; }, set pr(x) { pr = x; size(); }, at(d, u = 0, vv = 70) { if (state !== 'go') go(); count = 0; lights(0); $('#lights').classList.remove('on'); T = 1; cars.forEach((r, i) => { r.d = d + (i ? 8 + i * 9 : 0); r.u = i ? ((i % 3) - 1) * 3 : u; r.v = vv; r.vu = 0; r.lap = Math.max(0, Math.floor(r.d / L)); }); camA = hd(md(me.d)); camU = me.u; camY = 0; }, run(k, dt = 1 / 60) { for (let i = 0; i < k; i++) tick(dt); draw(); } };
})();
