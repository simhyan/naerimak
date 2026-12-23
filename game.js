// 내리막: 달리기 규칙, 카메라, 화면 효과
import * as THREE from 'three';
import { makeSun, makeShade, setAir, setMist, airU, FILM } from './look.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as K from './track.js';
import { fogU, makeKit } from './kit.js';
import { MAPS, CIRCUITS } from './maps.js';
import { makeRider, loadRider, GRIME } from './rider.js';
import { makeRocks } from './rocks.js';
import { makeBirds } from './verge.js';
import { makeRoom } from './room.js';
import { capPR, onQuality, mountBar } from './gq.js';
import * as snd from './snd.js';
const { clamp, mix, ss, pos, dirF, dirR, left, right, ground, slope, curv } = K;
const $ = q => document.querySelector(q), V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), body = document.body, GRAV = 13, TAU = Math.PI * 2;
const mode = c => { body.classList.remove('run', 'done'); if (c) body.classList.add(c); }; // 방 표시(inroom, guest)는 그대로 둔다
const ease = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));

// ── 화면 ──
const renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: false, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
// 칠하는 순서: 가까운 단단한 것 → 구멍 난 잎과 풀 → 먼 산, 바다, 하늘. 앞에 가린 곳은 폰이 색을 셈하지 않고 건너뛴다
{ const key = o => { const b = o.object.boundingSphere || o.geometry.boundingSphere, r = b ? b.radius : 0; return (o.material.alphaTest > 0 ? 64 : 0) + (r > 600 ? 40 : Math.log2(1 + Math.max(o.z - r, 0)) * 2 | 0); };
  renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || key(a) - key(b) || a.material.id - b.material.id || a.z - b.z || a.id - b.id); }
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(96, 1, .1, 7000); scene.add(cam); scene.fog = new THREE.FogExp2('#fff', .001);
const hemi = new THREE.HemisphereLight('#fff', '#fff', 1), sun = makeSun(scene); scene.add(hemi);
const nightLamps = new THREE.Group(); for (let i = 0; i < 5; i++) { const l = new THREE.PointLight('#ffa14a', 0, 26, 1.6); nightLamps.add(l); } scene.add(nightLamps);
const C = (r, g, b) => new THREE.Color(r, g, b);
const skyU = { top: { value: C(0, 0, 0) }, mid: { value: C(0, 0, 0) }, hor: { value: C(0, 0, 0) }, sc: { value: C(0, 0, 0) }, sd: { value: v() }, cl: { value: 0 }, st: { value: 0 }, t: { value: 0 }, gd: { value: C(0, 0, 0) }, gk: { value: 0 }, airU };
const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}', fragmentShader: `uniform vec3 top,mid,hor,sc,sd,gd;uniform float cl,st,t,gk;uniform vec4 airU[6];varying vec3 p;float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float f5(vec2 q){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(q);q=mat2(1.6,1.2,-1.2,1.6)*q+3.1;a*=.5;}return s;}
void main(){vec3 d=normalize(p);float y=d.y;vec3 c=mix(hor,mid,smoothstep(-.02,.22,y));c=mix(c,top,smoothstep(.12,.75,y));c=mix(c,hor*.8,smoothstep(0.,-.25,y));float s=max(dot(d,normalize(sd)),0.);
if(cl>.01&&y>.01){vec2 q=d.xz/(y+.16)*1.3+t*.004;float m=f5(q),m2=f5(q+normalize(sd.xz)*.22);float a=smoothstep(.46,.76,m)*cl*smoothstep(.01,.2,y);c=mix(c,mix(hor*.55,hor*1.15+sc*.12,clamp(.5+(m-m2)*3.,0.,1.)),a);}
float s4=s*s*s*s;c+=airU[1].xyz*(s4*.3+s4*s4*.7)*exp(-max(y,0.)*7.);c+=sc*(pow(s,2200.)*16.+pow(s,220.)*.3+pow(s,24.)*.12+pow(s,6.)*.05);if(gk>0.)c=mix(c,gd,smoothstep(.02,-.12,y)*gk);if(st>.01){vec2 q=d.xz/(abs(y)+.35)*70.;float k=h(floor(q));float r=length(fract(q)-.5);c+=vec3(.3,.36,.5)*step(.985,k)*smoothstep(.16,.0,r)*st*smoothstep(.05,.3,y)*(.4+k);}gl_FragColor=vec4(c,1.);}` });
const dome = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 32), skyM); dome.renderOrder = 90; dome.frustumCulled = false; scene.add(dome);
const setSky = l => { for (const k of ['top', 'mid', 'hor']) skyU[k].value.copy(l[k]); skyU.sc.value.copy(l.sun).multiplyScalar(l.star ? .05 : 1); skyU.sd.value.copy(l.dir); skyU.cl.value = l.cloud; skyU.st.value = l.star; };
const pmg = new THREE.PMREMGenerator(renderer), envS = new THREE.Scene(); envS.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), skyM)); let envs = [];
const makeEnvs = () => { envs.forEach(e => e.dispose()); skyU.gk.value = 1; envs = K.PARTS.map(({ look: l }) => { setSky(l); setAir(l, l.dir); skyU.gd.value.copy(l.hg).multiplyScalar(.5); return pmg.fromScene(envS, .02).texture; }); skyU.gk.value = 0; }; // 쇠와 천이 아래쪽에서는 하늘이 아니라 땅빛을 받는다
// 마지막 한 장: 구석 그늘과 닿는 그림자를 얹고, 빠를수록 가장자리가 번지고, 필름 색으로 옮긴다
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }), shade = makeShade(rt.depthTexture);
const post = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { m: { value: rt.texture }, z: { value: rt.depthTexture }, ao: { value: shade.rt.texture }, ax: { value: shade.px }, ak: { value: 1 }, b: { value: 0 }, ex: { value: 1 }, c: { value: new THREE.Vector2(.5, .62) }, vg: { value: .3 }, as: { value: 1 }, tn: { value: 1 }, px: { value: new THREE.Vector2(1e-3, 1e-3) }, sh: { value: .8 }, t: { value: 0 }, sat: { value: 1.3 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform highp sampler2D z;uniform sampler2D m,ao;uniform float as,tn,b,ex,vg,sh,ak,t,sat;uniform vec2 c,px,ax;varying vec2 u;
float dz(vec2 q){vec2 a=(q*2.-1.)*tn*vec2(as,1.);return sqrt(1.+dot(a,a))*1400./(7000.1-(texture2D(z,q).r*2.-1.)*6999.9);}
float ign(vec2 q){return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));}
${FILM}
void main(){vec2 d=u-c,q=d*vec2(min(as,1.),min(1./as,1.))*2.;float r=smoothstep(.5,1.2,length(q)),Z=dz(u);r*=step(1.5,Z)*mix(1.,.12,smoothstep(25.,260.,Z));vec2 s=d*b*r;vec4 o=vec4(0.);
if(b*r>.002){float j=ign(gl_FragCoord.xy),W=0.;for(int i=0;i<7;i++){float k=(float(i)+j)/7.;vec2 e=u-s*k;float w=step(1.5,dz(e))+.001;o+=w*texture2D(m,e);W+=w;}o/=W;}
else{o=texture2D(m,u);vec3 nb=texture2D(m,u+vec2(px.x,0.)).rgb+texture2D(m,u-vec2(px.x,0.)).rgb+texture2D(m,u+vec2(0.,px.y)).rgb+texture2D(m,u-vec2(0.,px.y)).rgb,dd=o.rgb-nb*.25;float L=max(dot(o.rgb,vec3(.3,.59,.11)),.05);o.rgb=max(o.rgb+clamp(dd*sh,-.25*L,.25*L),0.);}
if(ak>0.&&Z<100.){vec2 p=u/ax-.5,f=fract(p),g=(floor(p)+.5)*ax,h=vec2(0.);float W=0.;for(int i=0;i<4;i++){vec2 e=vec2(i&1,i>>1);vec4 k=texture2D(ao,g+e*ax);vec2 w=mix(1.-f,f,e);float a=(w.x*w.y+.02)/(.03+abs(k.z-Z)/Z);h+=k.xy*a;W+=a;}h/=W;
o.rgb*=mix(1.,h.x,ak*(1.-.75*clamp(o.a,0.,1.)))*(1.-ak*h.y*(.22+.62*clamp(o.a,0.,1.)));}
vec3 k=min(o.rgb,vec3(24.))*ex*1.62*(1.-vg*smoothstep(.45,1.5,length((u-.5)*2.)));k=pow(film(k,sat),vec3(1./2.2));gl_FragColor=vec4(k+(ign(gl_FragCoord.xy+t)-.5)*.014,1.);}` });
const pScene = new THREE.Scene(), pCam = new THREE.Camera(); { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); q.frustumCulled = false; pScene.add(q); }
// 4K: 그리는 점 수를 3840×2160까지 올린다. 폰은 화면 그대로(기기 배율), 보통 PC 화면은 2배로 그려 줄여 보인다. 느리면 아래 고리가 낮춘다
const PX4K = 3840 * 2160, prTop = () => Math.min(Math.max(devicePixelRatio || 1, 2), 4, capPR(innerWidth || 390, innerHeight || 844)); // 고른 화질(1080·2K·4K)만큼만 그린다
let maxPR = prTop(), pr = Math.min(maxPR, 1.6), ceil = 9, minPR = (devicePixelRatio || 1) >= 2 ? 1.3 : .8, ivs = [], W = 1, H = 1; const size = () => { W = innerWidth || 390; H = innerHeight || 844; maxPR = prTop(); pr = Math.min(pr, maxPR); renderer.setPixelRatio(pr); renderer.setSize(W, H, false); { const sm = pr > 2.2 ? 0 : pr > 1.4 ? 2 : 4; if (rt.samples !== sm) { rt.samples = sm; rt.dispose(); } } rt.setSize(Math.max(2, W * pr | 0), Math.max(2, H * pr | 0)); post.uniforms.px.value.set(1 / Math.max(2, W * pr | 0), 1 / Math.max(2, H * pr | 0)); shade.size(Math.max(2, W * pr | 0), Math.max(2, H * pr | 0)); post.uniforms.sh.value = Math.min(1.05, Math.max(.5, 1.5 / pr)); cam.aspect = W / H; post.uniforms.as.value = W / H; }; addEventListener('resize', size); size(); minPR = Math.min(minPR, prTop()); onQuality(() => { ceil = 9; minPR = Math.min(minPR, prTop()); pr = Math.min(prTop(), Math.max(pr, 1.6)); size(); }); mountBar(document.getElementById('gqBar'), { full: false });
// 바람줄
const STR = 64, streak = (() => { const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position); const a = new Float32Array(STR * 4); for (let i = 0; i < STR * 4; i++) a[i] = Math.random(); g.setAttribute('sd', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = STR; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { o: { value: 0 }, k: { value: 0 }, c: { value: C(1, 1, 1) } }, vertexShader: 'attribute vec4 sd;uniform float o,k;varying float a;varying vec2 u;void main(){float L=24.,z=-mod(sd.x*L-o*(.8+sd.w*.5),L);float an=2.75+sd.y*3.9,r=1.7+sd.z*3.2;vec3 c=vec3(cos(an)*r*.8,sin(an)*r+.2,z);vec3 t=vec3(-sin(an),cos(an),0.);vec3 p=c+t*position.x*.014+vec3(0.,0.,position.y*(.7+k*2.2));a=k*smoothstep(-24.,-13.,z)*smoothstep(-.6,-3.5,z);u=position.xy;gl_Position=projectionMatrix*vec4(p,1.);}', fragmentShader: 'uniform vec3 c;varying float a;varying vec2 u;void main(){gl_FragColor=vec4(c,a*max(0.,1.-abs(u.y)*2.)*max(0.,1.-abs(u.x)*2.)*.15);}' })); m.frustumCulled = false; m.renderOrder = 12; scene.add(m); return m; })();
// 흩날림
const PN = 420, dust = (() => { const g = new THREE.BufferGeometry(), A = { position: new Float32Array(PN * 3), col: new Float32Array(PN * 4), sz: new Float32Array(PN) }; g.setAttribute('position', new THREE.BufferAttribute(A.position, 3)); g.setAttribute('col', new THREE.BufferAttribute(A.col, 4)); g.setAttribute('sz', new THREE.BufferAttribute(A.sz, 1)); const P = Array.from({ length: PN }, () => ({ l: 0, p: v(), v: v() })); let i = 0, m;
  return { init(map) { m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: map }, h: { value: 1 } }, vertexShader: 'attribute vec4 col;attribute float sz;uniform float h;varying vec4 c;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(sz*h/-p.z,h*.35);c.a*=smoothstep(.35,1.4,-p.z);gl_Position=projectionMatrix*p;vec4 q=projectionMatrix*vec4(p.xy,min(p.z+sz*.7,-.12),1.);gl_Position.z=q.z/q.w*gl_Position.w;}', fragmentShader: 'uniform sampler2D m;varying vec4 c;void main(){gl_FragColor=vec4(c.rgb,c.a*texture2D(m,gl_PointCoord).a);}' })); m.frustumCulled = false; m.renderOrder = 10; scene.add(m); },
    add(p, vel, s, l, c, a) { const q = P[i = (i + 1) % PN]; q.p.copy(p); q.v.copy(vel); q.s = s; q.l = q.L = l; q.c = c; q.a = a; },
    step(dt) { for (let j = 0; j < PN; j++) { const q = P[j]; if (q.l <= 0) { A.col[j * 4 + 3] = 0; continue; } q.l -= dt; q.v.y -= 3.2 * dt; q.v.multiplyScalar(1 - 1.4 * dt); q.p.addScaledVector(q.v, dt); const k = clamp(q.l / q.L, 0, 1); A.position.set([q.p.x, q.p.y, q.p.z], j * 3); A.col.set([q.c[0], q.c[1], q.c[2], q.a * k], j * 4); A.sz[j] = q.s * (1.7 - k); } for (const k in g.attributes) g.attributes[k].needsUpdate = true; if (m) m.material.uniforms.h.value = rt.height / (2 * Math.tan(cam.fov * Math.PI / 360)); } }; })();

// ── 경주 ──
const LOOKS = [{ top: '#c4121b', legs: '#15171c', glove: '#0c0d0f', bike: '#b9c0c7', helmet: '#e9ecef' }, { top: '#f2b705', legs: '#16181d', glove: '#111214', bike: '#1c1f24', helmet: '#17191d' }, { top: '#1257b8', legs: '#23262d', glove: '#111214', bike: '#e25a1c', helmet: '#f4f5f6' }, { top: '#e8e9ea', legs: '#1a1c21', glove: '#111214', bike: '#12804f', helmet: '#d22f27' }, { top: '#15803f', legs: '#101216', glove: '#111214', bike: '#d8dce0', helmet: '#f2b705' }, { top: '#1b1d22', legs: '#1b1d22', glove: '#b3161d', bike: '#c8102e', helmet: '#1b1d22' }];
const DIFF = [{ ai: .93, lo: -.12, hi: .06, early: .05, edge: 9, fill: .03 }, { ai: 1, lo: -.075, hi: .12, early: .085, edge: 5, fill: .022 }, { ai: 1.045, lo: -.03, hi: .16, early: .1, edge: 3, fill: .018 }];
let mapId = localStorage.getItem('naerimak-map') || 'classic', diff = +(localStorage.getItem('naerimak-diff') ?? 1), D = DIFF[1], vis = [];
const bestKey = () => mapId === 'classic' && diff === 1 ? 'naerimak-best' : `naerimak-best-${mapId}-${diff}`;
let W0, birds, hat = false, R = [], me, state = 'load', T = 0, count = 0, best = 0, shake = 0, kick = 0, third = 1, slow = 1, hit = 0, fov = 90, fellT = 0, orbit = 0, dive = 0, gee = 0, dark = 0, expo = 1;
const inp = { l: 0, r: 0, act: 0, x: 0 }; let auto = false;
const reset = () => { const sl = [1.5, -1.2, 4.1, -3.8, 6.6, -6.4]; R.forEach((r, i) => { const k = r.slot ?? i; Object.assign(r, { s: 11.5, u: sl[k], v: 0, y: ground(11.5, sl[k]), vy: 0, vu: 0, air: 0, big: 0, flip: 0, fv: 0, st: 0, ln: 0, cr: 0, boost: i ? 0 : .5, bo: 0, pit: 0, done: 0, miss: 0, skill: i ? [1.085, 1.06, 1.035, 1.005, .97][i - 1] * D.ai : 1, sd: i * 3.7, fall: 0, crash: 0, down: 0, ghost: 0, ro: 0, plan: 0, lead: sl[k] }); if (r.net) r.n = null; }); R.forEach(r => { if (r.o.body.position.lengthSq() || r.bd) { r.o.body.position.set(0, 0, 0); r.o.body.quaternion.identity(); r.o.pose(0, 0, 0, true); } }); T = 0; shake = kick = 0; slow = 1; hit = 0; fellT = 0; third = 1; };
const airtime = r => { let y = r.y, vy = r.vy, s = r.s, t = 0; while (t < 5) { t += .05; vy -= GRAV * .05; y += vy * .05; s += r.v * .96 * .05; if (y < ground(s, r.u)) return t; } return t; };
const say = (t, c) => { const e = $('#say'); e.textContent = t; e.classList.remove('p'); void e.offsetWidth; e.classList.add('p'); };
function step(r, x, act, dt) {
  if (r.down) { down(r, dt); return; } if (r.ghost > 0) r.ghost -= dt;
  const FINISH = K.FINISH, bk = K.MAP.bank ? 1 - K.MAP.bank(r.s) : 1, pc = K.MAP.pace ? K.MAP.pace(r.s) : 1, k = curv(r.s) * bk, end = r.s > FINISH + 14, lo = left(r.s) + .3, open = K.open(r.s), hi = right(r.s) - .3; r.bo = act && !r.air && r.boost > .01 && !end ? 1 : 0; if (r.bo) r.boost = Math.max(0, r.boost - .42 * dt);
  if (!r.air) { let vt = (27 + clamp(-slope(r.s) - .2, -.12, .16) * 26 + (r.bo ? 11 : 0)) * r.skill; if (r !== me) vt *= 1 + clamp((me.s - r.s) / 240, D.lo, D.hi) + D.early * (1 - ss(FINISH * .13, FINISH * .65, r.s)); vt *= (1 - .36 * (r.ro || 0)) * pc; if (end) vt = clamp((FINISH + 50 - Math.abs(r.sd) * 1.5 - r.s) * .5, 0, 22); r.v += (vt - r.v) * (r.bo ? 1.7 : end ? 1.6 : pc < 1 && vt < r.v ? 1.5 : .62) * dt; if (r.v < 12 && !end) r.v += 7 * dt; }
  const vuT = r.air ? r.vu + x * 2.5 * dt * 4 : x * (4.6 + r.v * .13) - k * r.v * r.v * .40; r.vu = ease(r.vu, vuT, r.air ? 3 : 7.5, dt); r.vu = clamp(r.vu, -9, 9);
  const u0 = r.u, s1 = Math.min(K.L - 8, r.s + r.v * .96 * dt); let u1 = r.u + r.vu * dt, g1 = ground(s1, u1);
  if (!r.air && g1 - r.y > .75 || r.air && g1 - r.y > 2.2 && K.rampAt(s1, u1) > 1) { u1 = u0; r.vu *= -.4; g1 = ground(s1, u1); if (g1 - r.y > .75) g1 = r.y; } // 점프대 옆벽
  r.u = u1; r.s = s1;
  if (r.u < lo) { bump(r, -1); r.u = lo; } if (!open && r.u > hi) { bump(r, 1); r.u = hi; } if (open && r.u > hi && !r.air && r.u < right(r.s) + .7) r.vu -= (r === me ? D.edge : 4) * dt; if (open && r.u > right(r.s) + .85) { if (r === me && !auto || r !== me && T - (r.shT ?? -9) < .8) { knock(r, 'fall'); return; } r.u = right(r.s) + .5; r.vu = -1; }
  r.ro = r.air ? 0 : rough(r); if (r.ro) r.v -= r.v * .32 * r.ro * dt; // 길 가장자리 자갈: 느려지고 덜컹인다
  if (ROCKS.length && r.y - ground(r.s, r.u) < 1.4) { const q = rockAt(r); if (q) { if (r === me && !auto && !(r.ghost > 0) && r.v > 8) { knock(r, 'crash', q); return; } const e = r.u >= q.u ? 1 : -1; r.u = q.u + e * (q.r + .36); r.vu = e * 2; r.v *= r === me ? .7 : .9; if (r === me) { shake = Math.max(shake, .8); snd.play('bump1', .8); } } }
  const vy = r.vy - GRAV * dt, yb = r.y + vy * dt;
  if (!r.air) { if (yb > g1 + .05 && r.v > 9) { r.air = .001; r.vy = vy; r.y = yb; r.flip = 0; r.fv = 0; const t = airtime(r); r.big = t > 1.25 ? t : 0; r.plan = t; if (r === me) { if (r.big) { snd.whoosh(.7); snd.crowd('cheer', .55); } } else if (r.big) r.fs = Math.random() < .7 ? 1 : 0; } else { r.vy = clamp((g1 - r.y) / dt, -20, r.v * .62); r.y = g1; } }
  else { r.air += dt; r.vy = vy; r.y = yb; const done = r.flip % TAU;
    if (r.big) { const want = r === me ? act : r.fs && r.air > .25 && r.flip < 5.2; if (want) r.fv = ease(r.fv, 6.9, 9, dt); else if (done > .05 && done < TAU - .05) r.fv = ease(r.fv, done < 1.2 ? -5 : 6.4, 9, dt); else { r.fv = 0; r.flip = Math.round(r.flip / TAU) * TAU; } const f0 = r.flip; r.flip = Math.max(0, r.flip + r.fv * dt); if (!want && Math.floor(f0 / TAU) !== Math.floor(r.flip / TAU) && r.fv > 0) { r.flip = Math.round(r.flip / TAU) * TAU; r.fv = 0; } if (r === me && Math.floor(f0 / TAU) < Math.floor(r.flip / TAU)) snd.whoosh(.35); }
    if (yb <= g1) land(r, g1, Math.abs(vy - (K.MAP.lands ? (ground(r.s + .6, r.u) - ground(r.s - .6, r.u)) / 1.2 : slope(r.s)) * r.v)); // lands: 내리막 둔덕에 내리면 덜 쿵 한다
  }
}
function land(r, g, im) {
  const n = Math.round(r.flip / TAU), err = Math.abs(r.flip - n * TAU), big = r.big, t = r.air; r.y = g; r.air = 0; r.vy = slope(r.s) * r.v; r.flip = 0; r.fv = 0; r.big = 0; r.cr = Math.min(1.2, .35 + im * .07);
  for (let i = 0; i < (t > .5 ? 22 : 4); i++) puff(r, 3.2, .75);
  if (r !== me) return; shake = Math.min(1.5, shake + im * .085); kick = Math.min(1, im * .07); if (t > .25) { snd.play('bump' + (1 + Math.random() * 2 | 0), Math.min(1.6, im * .13), .75); snd.thump(Math.min(1.1, im * .08)); if (navigator.vibrate) navigator.vibrate(Math.min(70, im * 5)); }
  if (big) { hit = .07; if (err > 1.15) { r.v *= .42; shake = 1.8; snd.play('crash', .8); say('아이고'); } else { r.v += 3 + n * 3; r.boost = Math.min(1, r.boost + .16 + n * .34); if (n) { say(n > 1 ? n + '바퀴!' : '한 바퀴!'); snd.crowd('roar', .9); } } }
}
function bump(r, e) { const q = Math.abs(r.vu); if (r === me) { if (q > 3.2) { shake = Math.max(shake, .9); hit = .04; snd.play('bump1', .9); r.v *= .86; if (navigator.vibrate) navigator.vibrate(35); } else shake = Math.max(shake, .3); } else if (q > 3.2) r.v *= .95; r.v -= Math.min(r.v * .3, 4.5) * .016; r.vu = -e * Math.min(2.2, q * .35); for (let i = 0; i < 3; i++) puff(r, 2, .4, e * .4); }
// ── 길가 자갈, 바위, 넘어짐 ──
const ROCKS = [], SNOWY = [.62, .67, .74, 1], TINT = { classic: SNOWY, coast: [.98, .93, .84], jungle: [.62, .66, .56], castle: [.86, .84, .78], desert: [1.2, .8, .6], redcliff: [1.2, .8, .6], volcano: [.46, .43, .42], serpent: SNOWY, ridge: SNOWY, dusk: [1.12, .7, .55], canyon: [1.2, .78, .58], firesnow: s => s < 2900 ? SNOWY : [.46, .43, .42], fjordcoast: s => s < 2600 ? [.72, .74, .72] : [.98, .93, .84] };
const rough = r => { const l = left(r.s) + .3, h = right(r.s) - .3, b = clamp((h - l) * .15, .45, 1); return Math.max(ss(l + b, l, r.u), K.open(r.s) ? ss(h - b, h + .5, r.u) : ss(h - b, h, r.u)); };
const rockAt = r => { for (const q of ROCKS) { const ds = r.s - q.s; if (ds < -q.r - .5) return null; if (ds > q.r + .5) continue; if (Math.hypot(ds * .85, r.u - q.u) < q.r + .28 && r.y < q.y + q.h * .8) return q; } return null; };
function placeRocks(def) { // 맵마다 같은 자리에 길가 바위를 놓는다. 길 안으로 조금 들어와 있어 가장자리로 달리면 위험하다
  ROCKS.length = 0; if (def.rocks === false) return; const rn = K.rnd([...mapId].reduce((a, c) => a * 31 + c.charCodeAt(0) & 0xfffff, 7) + 1), LD = def.ledges || [], TN = def.tunnels || [];
  const bad = s => K.RAMPS.some(q => s > q.s - q.len - 30 && s < q.s + 35) || LD.some(([c, l]) => s > c - l - 20 && s < c + 25) || TN.some(([a, b]) => s > a - 25 && s < b + 20) || [s - 6, s, s + 6].some(x => (K.P(x).snd ?? 1) === 3);
  for (let s = 95 + rn() * 40; s < K.FINISH - 60; s += 48 + rn() * 46) {
    if (bad(s)) continue; const l = left(s), h = right(s), w = h - l; const op = [-8, 0, 8].some(d => K.open(s + d)); if (w < (op ? 4.4 : 3.4)) continue;
    let side = rn() < .5 ? -1 : 1; if (op) side = -1;
    const r = .55 + rn() * .6, into = Math.min(.35 + rn() * .55, Math.max(.2, (w - 3.2) * .35)), u = side < 0 ? l + .3 + into - r : h - .3 - into + r;
    ROCKS.push({ s, u, r, h: (.75 + rn() * .85) * Math.min(1.2, .5 + r), k: rn() * 1e6 | 0, side, y: ground(s, u) });
  }
}
const qh = new THREE.Quaternion(), mw = new THREE.Matrix4(), mg = new THREE.Matrix4(), PV = v(0, 1, 0), PL = v(0, .15, 0), sc1 = v(1, 1, 1);
function knock(r, kind, q) { // 넘어짐 시작: 몸은 앞으로 날아가고 자전거는 따로 구른다
  const fall = kind === 'fall', side = q ? (r.u >= q.u ? 1 : -1) : 1, b = r.bd ||= { q: new THREE.Quaternion(), w: v() };
  r.down = kind; r.dt = 0; r.cs = r.s; r.cu = r.u; r.fall = fall ? .01 : 0; r.crash = fall ? 0 : .01;
  Object.assign(b, { s: r.s + .3, u: r.u, y: r.y + 1, vs: r.v * (fall ? .5 : .78), vu: fall ? 3.4 : side * 1.4 + r.vu * .3, vy: fall ? 1.6 : 2.7 + r.v * .06, rest: 0, hit: 0 }); b.q.identity(); b.w.set(fall ? 2.4 : 7.5 + Math.random() * 2, (Math.random() - .5) * 3, (Math.random() - .5) * 3 - (fall ? 2.5 : 0));
  r.bs = r.v * (fall ? .5 : .25); r.vy = fall ? 1 : 3; r.vu = fall ? 2.4 : -side * 1.2; r.fw = fall ? 2 : 9; r.lw = (Math.random() - .5) * 3; r.air = r.big = r.bo = 0; r.v = 0;
  if (r !== me) { if (Math.abs(r.s - me.s) < 30) snd.whoosh(.45); return; } inp.x = 0; hit = fall ? .12 : .28; shake = fall ? .8 : 2.2; kick = 1;
  if (fall) { snd.whoosh(1); navigator.vibrate?.(70); } else { snd.play('crash', 1.1); snd.play('bump2', 1, .8); snd.thump(1.3); navigator.vibrate?.([90, 40, 160]); for (let i = 0; i < 26; i++) puff(r, 5, .9, (Math.random() - .5) * 1.2); }
}
function down(r, dt) {
  const b = r.bd, fall = r.down === 'fall'; r.dt += dt; const t = r.dt; if (fall) r.fall = t; else r.crash = t;
  // 자전거
  r.vy -= GRAV * dt; r.s += r.bs * dt; r.u += r.vu * dt; r.y += r.vy * dt; r.flip += r.fw * dt; r.ln += r.lw * dt;
  const offB = fall && r.u > right(r.s) + .6; if (!fall) r.u = clamp(r.u, left(r.s) - .2, right(r.s) + .2);
  const g = ground(r.s, r.u) + .1; if (!offB && r.y < g) { r.y = g; if (r.vy < -2.5 && r === me) { snd.play('bump1', Math.min(1, -r.vy * .12), .8); shake = Math.max(shake, .5); } r.vy = r.vy < -2.5 ? -r.vy * .3 : 0; r.bs *= Math.exp(-3 * dt); r.vu *= Math.exp(-4 * dt); r.fw *= Math.exp(-4 * dt); r.lw *= Math.exp(-3 * dt); r.flip = mix(r.flip, Math.round(r.flip / TAU) * TAU, 1 - Math.exp(-3 * dt)); r.ln = mix(r.ln, r.ln > 0 ? 1.45 : -1.45, 1 - Math.exp(-4 * dt)); }
  // 몸
  b.vy -= GRAV * dt; b.s += b.vs * dt; b.u += b.vu * dt; b.y += b.vy * dt; if (!fall) b.u = clamp(b.u, left(b.s) - .3, right(b.s) + .3);
  const solid = !(fall && b.u > right(b.s) + .5), gb = ground(b.s, b.u) + (b.rest ? .15 : .3);
  if (solid && b.y < gb) { b.y = gb; if (b.vy < -2) { b.hit++; if (r === me) { snd.thump(Math.min(1, -b.vy * .09)); snd.play('bump' + (1 + b.hit % 2), Math.min(1.1, -b.vy * .1), .7); navigator.vibrate?.(40); shake = Math.max(shake, .9); } for (let i = 0; i < 10; i++) puff({ s: b.s, u: b.u, y: b.y - .3, v: 2, st: 0 }, 3, .7); } b.vy = b.vy < -2 ? -b.vy * .32 : 0; b.vs *= Math.exp(-5 * dt); b.vu *= Math.exp(-5 * dt); b.w.multiplyScalar(Math.exp(-4 * dt)); if (b.hit >= 2 || t > 1.3) b.rest += dt; }
  if (b.rest) b.q.slerp(qa.identity(), 1 - Math.exp(-7 * dt)); else if (b.w.lengthSq() > 1e-6) { t1.copy(b.w).normalize(); b.q.multiply(qa.setFromAxisAngle(t1, b.w.length() * dt)); }
  if (fall && t > .9 && !b.far && r === me) { b.far = 1; snd.play('crash', .35, .6); }
  if (t > (fall ? 2.3 : 2.9)) respawn(r);
}
function respawn(r) { // 사고 난 곳 조금 뒤, 길 한가운데에서 다시 출발
  let s = Math.max(11.5, r.cs - 18); for (let i = 0; i < 40 && (K.RAMPS.some(q => s > q.s - q.len - 8 && s < q.s + 6) || ROCKS.some(q => Math.abs(q.s - s) < 6)); i++) s = Math.max(11.5, s - 4);
  const l = left(s), h = right(s), u = clamp((l + h) / 2 - (K.open(s) ? .6 : 0), l + .8, h - .8); Object.assign(r, { s, u, y: ground(s, u), v: 14, vu: 0, vy: 0, air: 0, big: 0, flip: 0, fv: 0, fw: 0, fall: 0, crash: 0, down: 0, ghost: 2, ln: 0, st: 0, ro: 0, pit: 0 });
  if (r.bd) r.bd.far = 0; r.o.body.position.set(0, 0, 0); r.o.body.quaternion.identity(); r.o.pose(0, .3, 0, true); r.cp = undefined;
}
function placeBody(r) { // 날아가는 몸을 자전거와 따로 놓는다
  const b = r.bd, piv = b.rest ? PL : PV; dirF(b.s, f); dirR(b.s, rr); m4.makeBasis(t1.copy(rr).negate(), UP, f); qh.setFromRotationMatrix(m4).multiply(b.q); pos(b.s, b.u, 0, t2); t2.y = b.y - (b.rest ? .15 : .3) + piv.y; t2.sub(t3.copy(piv).applyQuaternion(qh));
  mw.compose(t2, qh, sc1); r.o.g.updateMatrixWorld(); mg.copy(r.o.g.matrixWorld).invert().multiply(mw); mg.decompose(r.o.body.position, r.o.body.quaternion, t3); if (b.rest) r.o.lying(r.dt); else r.o.flail(r.dt);
}
const puff = (r, sp, sz, du = 0, wc) => { const z = K.P(r.s), c = wc || z.dust, p = pos(r.s - .5, r.u + du + (Math.random() - .5) * .4); p.y = r.y + .1; const f = dirF(r.s).multiplyScalar(r.v * (.3 + Math.random() * .25)), q = dirR(r.s).multiplyScalar((Math.random() - .5) * sp - r.st * 2.5); f.add(q); f.y = Math.random() * sp * .9 + slope(r.s) * r.v * .4; dust.add(p, f, sz * (.5 + Math.random()), .35 + Math.random() * .5, c, wc ? .6 : z.da); };
const SPLASH = [.95, .94, .9];
function brain(r, dt) { // 다른 선수: 안쪽 길을 고르고 앞사람과 벽을 피한다
  const s = r.s + r.v * .7, l = left(s) + .65, h = right(s) - .75; let w = curv(s) * 60 + Math.sin(r.s * .016 + r.sd) * .65; w = mix(mix(l, h, .5), w > 0 ? h : l, clamp(Math.abs(w), 0, .85)); if (K.P(s).free) { w = r.lead * .7 + Math.sin(r.s * .02 + r.sd) * 1.2; for (const q of K.RAMPS) if (s > q.s - 70 && s < q.s + 8) w = q.u + (r.sd % 2 - 1) * 1.6; }
  for (const o of R) if (o !== r && o.s > r.s && o.s - r.s < 9 && Math.abs(o.u - r.u) < 1) w += (r.u >= o.u ? 1 : -1) * 1.2; for (const q of ROCKS) if (q.s > r.s - 1 && q.s < r.s + 40) { if (q.side < 0) w = Math.max(w, q.u + q.r + .75); else w = Math.min(w, q.u - q.r - .75); } if (!me.down && !me.done && T > 6) { const ds = me.s - r.s, du = me.u - r.u; if (Math.abs(ds) < 2.2 && Math.abs(du) < 1.8) { let ag = [0, .3, .5][diff]; if (K.open(r.s) && du > 0) ag *= [0, .4, .8][diff]; w = r.u + Math.sign(du) * ag * 1.4 + (w - r.u) * (1 - ag); } } // 옆에 붙으면 몸으로 민다(어려울수록)
  w = clamp(w, l, h); const need = curv(r.s) * (K.MAP.bank ? 1 - K.MAP.bank(r.s) : 1) * r.v * r.v * .40; return clamp(((w - r.u) * 2.6 + need) / (4.6 + r.v * .13), -1, 1);
}
// 선수끼리 몸싸움: 무거운 쪽(쉬울수록 나)이 덜 밀린다. 부딪힌 뒤 잠깐은 벼랑 쪽으로 밀려 떨어질 수 있다
const MASS = [1.6, 1.2, 1];
function shove(a, b, du, ds, dt) {
  const n = du >= 0 ? 1 : -1, pen = .74 - Math.abs(du), ma = a === me ? MASS[diff] : 1, mb = b === me ? MASS[diff] : 1, wa = mb / (ma + mb), wb = ma / (ma + mb);
  a.u += n * pen * wa; b.u -= n * pen * wb; const cl = Math.max(0, (b.vu - a.vu) * n); // 서로 다가오는 빠르기
  const J = 2.2 + cl * 1.3; a.vu += n * J * wa; b.vu -= n * J * wb; a.shT = b.shT = T; a.shN = -n; b.shN = n;
  const bk = ds < 0 ? a : b; bk.v *= 1 - .5 * dt; const av = (a.v + b.v) / 2, k = Math.min(1, 4 * dt); a.v += (av - a.v) * k; b.v += (av - b.v) * k; // 엉켜서 같이 간다
  if (a === me || b === me) { const o = a === me ? b : a, hard = Math.min(1, cl / 5); if (T - (me.hitT || -9) > .35) { me.hitT = T; shake = Math.max(shake, .5 + hard * .9); kick = Math.max(kick, .25 + hard * .4); hit = Math.max(hit, hard > .5 ? .05 : 0); snd.play('bump2', .45 + hard * .7, 1.1 - hard * .25); if (hard > .4) snd.thump(.4 + hard * .5); navigator.vibrate?.(Math.round(20 + hard * 50)); for (let k = 0; k < 4 + hard * 8; k++) puff(me, 2.5, .55, (o.u - me.u) * .5); } }
}
function race(dt) {
  const x = auto ? brain(me, dt) : inp.l || inp.r ? clamp(inp.r - inp.l, -1, 1) : tiltX(); inp.x = ease(inp.x, x, x ? 9 : 12, dt);
  room.tick(dt); for (const r of R) { if (r.off) continue; if (r.net) { follow(r, dt); continue; } const X = r === me ? (r.done ? brain(r, dt) : inp.x) : brain(r, dt), act = r === me ? (auto ? r.big ? r.flip < 5 : r.boost > .5 : inp.act && !r.done) : 0; step(r, X, act, dt); if (r.down) continue; if (r === me && r.ro > .12 && !r.air && !auto) { shake = Math.max(shake, .22 + r.ro * .6); if (Math.random() < dt * 45 * r.ro) puff(r, 3.4, .75, (r.u > 0 ? .25 : -.25)); if (T - (r.vibT || 0) > .18) { r.vibT = T; navigator.vibrate?.(Math.round(10 + r.ro * 22)); } if (Math.random() < dt * 6 * r.ro) snd.play('bump' + (1 + Math.random() * 2 | 0), .18 + .3 * r.ro, 1.35); } r.st = ease(r.st, X, 10, dt); r.ln = ease(r.ln, clamp(curv(r.s) * r.v * r.v * .035 + r.vu * .045, -.62, .62) * (r.air ? .4 : 1), 8, dt); r.cr = ease(r.cr, r.air ? .75 : r.bo ? .85 : .25 + Math.min(.25, r.v / 110), 6, dt); if (!r.air && !r.fall && r.v > 12 && Math.random() < dt * K.P(r.s).rate * (r.bo ? 1.6 : 1)) puff(r, 1.5, K.P(r.s).free ? .55 : .42); if (K.MAP.wet && !r.air && !r.fall && r.v > 6 && K.MAP.wet(r.s)) { r.v -= dt * 2.2; if (Math.random() < dt * 60) puff(r, 2.6, .6, (Math.random() - .5) * .5, SPLASH); if (r === me && Math.random() < dt * 5) snd.whoosh(.18); } if (!r.done && r.s >= K.FINISH) { r.done = T; if (r === me) finish(); } }
  for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], b = R[j], ds = a.s - b.s, du = a.u - b.u; if (Math.abs(ds) < 1.75 && Math.abs(du) < .74 && Math.abs(a.y - b.y) < 1.3 && !a.down && !b.down && !a.off && !b.off) { shove(a, b, du, ds, dt); } else if (a === me && !me.done && Math.abs(ds) < 1.2 && Math.abs(du) < 1.7 && T - b.miss > 3 && T > 4 && me.v > 18) { b.miss = T; me.boost = Math.min(1, me.boost + .13); kick = Math.max(kick, .35); snd.whoosh(.4); } }
  if (!me.done) me.boost = Math.min(1, me.boost + D.fill * dt);
}
function finish() { const n = rank(); state = 'end'; snd.crowd('roar', 1.2); kick = 1; const t = me.done, old = best; if (!auto && (!best || t < best)) { best = t; localStorage.setItem(bestKey(), t); } $('#place').textContent = n + '등'; $('#time').textContent = fmt(t) + (old && t >= old ? `  (최고 ${fmt(old)})` : old ? '  새 기록!' : ''); setTimeout(() => { if (state === 'end') { body.classList.remove('run'); body.classList.add('done'); } }, 2200); }
const fmt = t => `${t / 60 | 0}분 ${(t % 60).toFixed(1)}초`, rank = () => 1 + R.filter(o => o !== me && !o.off && (me.done ? o.done ? o.done < me.done || o.done === me.done && o.slot < me.slot : o.s >= K.FINISH : o.s > me.s)).length;

// ── 그리기 ──
const f = v(), rr = v(), up = v(), t1 = v(), t2 = v(), t3 = v(), m4 = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), AX = v(1, 0, 0), AZ = v(0, 0, 1), UP = v(0, 1, 0), lookQ = new THREE.Quaternion(), camP = v();
function place(r, dt) { // 자전거를 땅에 세운다
  const a = r.s, yaw = r.down ? 0 : Math.atan2(r.vu, Math.max(10, r.v)) * .7, want = r.down ? r.pit : r.air ? clamp(Math.atan2(r.vy, r.v) * .7, -.6, .5) : Math.atan2(ground(a + .55, r.u) - ground(a - .55, r.u), 1.1); r.pit = ease(r.pit, clamp(want, -.75, .75), r.air ? 3.5 : 16, dt); dirF(a, f); dirR(a, rr); f.multiplyScalar(Math.cos(yaw)).addScaledVector(rr, Math.sin(yaw)); f.multiplyScalar(Math.cos(r.pit)); f.y = Math.sin(r.pit); t1.crossVectors(UP, f).normalize(); up.crossVectors(f, t1); m4.makeBasis(t1, up, f); const g = r.o.g; g.quaternion.setFromRotationMatrix(m4).multiply(qa.setFromAxisAngle(AZ, r.ln));
  pos(a, r.u, 0, g.position); g.position.y = r.y - .018; /* 타이어 돌기가 땅에 살짝 파고든다 */ if (r.flip) { t2.set(0, 1, 0).applyQuaternion(g.quaternion); g.position.add(t2); g.quaternion.multiply(qa.setFromAxisAngle(AX, -r.flip)); g.position.sub(t2.set(0, 1, 0).applyQuaternion(g.quaternion)); }
  if (r.down) placeBody(r); else r.o.pose(-r.st * .34 - curv(a) * 2.2, r.cr, -r.ln, false); r.o.spin((r.down ? r.bs : r.v) * dt); const b = r.o.blob; pos(a, r.u, 0, b.position); const gy = ground(a, r.u); b.position.y = gy + .035; b.rotation.set(0, Math.PI - K.head(a), 0, 'YXZ'); b.rotateX(-Math.atan2(ground(a + .7, r.u) - ground(a - .5, r.u), 1.2)); b.visible = r.y - gy < 4 && !r.down; b.scale.setScalar(1 + (r.y - gy) * .12);
}
const AR = { sun: C(0, 0, 0), hor: C(0, 0, 0), fog: C(0, 0, 0) }; let tt = 0, zoneNow = -1, cullN = 0; const n3 = () => Math.sin(tt * 71.3) * .6 + Math.sin(tt * 113.7 + 1.3) * .4;
function view(dt) {
  const r = me, s = r.s, sp = r.v / 30; tt += dt; W0.time.value = tt; skyU.t.value = tt;
  const wantThird = state === 'menu' || state === 'end' || r.down || r.big && r.air > .12 && r.air < r.plan - .34 ? 1 : 0; third = ease(third, wantThird, state === 'go' && !r.air && s < 40 ? 3.2 : wantThird ? 5.5 : 9, dt); if (!wantThird && third < .01) third = 0; r.o.head(hat = third > .05 || hat && r.flip > 0, Math.sin(r.flip * .5) ** 2 > .003); /* 뒤집은 뒤에는 땅에 닿을 때까지 온몸을 보인다 */
  // 1인칭: 몸보다 카메라가 덜 기운다
  dirF(s, f); dirR(s, rr); const ld = K.head(s + 7 + r.v * .28) - K.head(s), sl = Math.atan(slope(s + 4)) * .8 + r.pit * .2; r.cp = ease(r.cp ?? sl, r.air ? sl + .1 : sl, 5, dt); const MD = K.MAP, dn = MD.dn ? MD.dn(s) : 0, py = r.cp - .36 - .085 * dn + kick * .02 + 0 + Math.sin(tt * 27) * .0035 * sp + n3() * .004 * shake, yw = ld * .55 + r.st * .06 + n3() * .003 * shake, ro = r.ln * .72 + clamp(ld * .2, -.09, .09) * Math.min(1, r.v / 24) + n3() * .0035 * sp * (r.air ? .2 : 1) + Math.sin(tt * 88) * .02 * shake * .5;
  t1.copy(f).multiplyScalar(Math.cos(yw)).addScaledVector(rr, Math.sin(yw)).multiplyScalar(Math.cos(py)); t1.y = Math.sin(py); t2.crossVectors(t1, UP).normalize(); t3.crossVectors(t2, t1); m4.makeBasis(t2, t3, t1.clone().negate()); lookQ.setFromRotationMatrix(m4).multiply(qa.setFromAxisAngle(AZ, -ro));
  const tun = MD.tunnels ? Math.max(0, ...MD.tunnels.map(([a, b]) => ss(a - 4, a + 14, s) * (1 - ss(b - 8, b + 4, s)))) : 0, rg = (tun > .5 ? .7 : K.P(s).bob ?? 1) * (1 + (r.ro || 0) * 3.5), bob = r.air ? 0 : (Math.sin(tt * 138) * .0035 + Math.sin(tt * 91) * .003 + Math.sin(tt * 29) * .006) * sp * rg; t1.set(0, 1.84 - r.cr * .05 + .04 * dn, -.14 + .13 * Math.max(dn, r.air ? Math.min(1, r.air * 4) : 0)).applyQuaternion(qb.copy(r.o.g.quaternion).multiply(qa.setFromAxisAngle(AZ, -r.ln * .35))); camP.copy(r.o.g.position).add(t1); if (r.flip) camP.copy(r.o.g.position).add(t1.set(0, 1.7, 0)); camP.y += bob + Math.sin(tt * 60) * .02 * shake - Math.max(0, r.cr - .3) * .06;
  const steep = state === 'go' && !r.down ? clamp((-slope(s + 3) - .22) / .16, 0, 1) * clamp(r.v / 26, 0, 1) : 0, press = state === 'go' && !r.air ? clamp((slope(s + 5) - slope(Math.max(0, s - 3))) * r.v * r.v * .0011, -.1, .14) : 0; dive = ease(dive, steep, 2.6, dt); gee = ease(gee, press, 7, dt); camP.y -= dive * .03 + gee * .6; const asp = W / H, portrait = asp < 1, k = clamp((r.v - 10) / 28, 0, 1.1), fF = (portrait ? mix(86, 104, k) : mix(60, 76, k)) + (r.bo ? (portrait ? 8 : 9) : 0) + kick * 4 + dive * 5 - gee * 16; let fw = fF;
  if (third > 0) { let d, h, x; if (state === 'menu') { orbit += dt * .16; const a = 2.55 + Math.sin(orbit) * .35; d = -Math.cos(a) * 3.5; x = Math.sin(a) * 3.2; h = 1.15; } else if (state === 'end') { orbit += dt * .25; d = -3.6; x = 2.1 + Math.sin(orbit) * .5; h = .75; } else { const p = r.big && r.plan ? ss(.1, .85, r.air / r.plan) : 0; d = mix(5.6, 1.7, p); x = mix(2.1, 4.7, p); h = mix(-.35, .1, p); }
    if (r.down && state === 'go') { const b = r.bd, fl = r.down === 'fall', cs = fl ? r.cs - 3 : Math.max(r.cs - 7, b.s - 6.5), cu = fl ? right(r.cs) - 1.4 : clamp(b.u + (r.cu > 0 ? -2.6 : 2.6), left(cs) - .5, right(cs) + .5); pos(cs, cu, 0, t1); t1.y = ground(cs, cu) + (fl ? 2.2 : 2.6); pos(b.s, b.u, 0, t2); t2.y = b.y - (fl ? 0 : .2); m4.lookAt(t1, t2, UP); qb.setFromRotationMatrix(m4); const e = third * third * (3 - 2 * third); camP.lerp(t1, e); lookQ.slerp(qb, e); fw = mix(fF, portrait ? 74 : 56, e); d = null; }
    if (d !== null) {
    t1.copy(r.o.g.position); if (state !== 'menu') t1.y = r.y; t1.addScaledVector(f, -d).addScaledVector(rr, x); t1.y += h + (state === 'go' ? d * .12 : 0); const us = r.u + x; t1.y = Math.max(t1.y, ground(Math.max(0, s - d), clamp(us, left(s), right(s))) + .7); t2.copy(r.o.g.position); t2.y = r.y + (state === 'menu' ? .95 : state === 'go' ? 1.25 : 1); m4.lookAt(t1, t2, UP); qb.setFromRotationMatrix(m4); const e = third * third * (3 - 2 * third); camP.lerp(t1, e); lookQ.slerp(qb, e); fw = mix(fF, portrait ? 68 : 48, e); } }
  cam.position.copy(camP); cam.quaternion.copy(lookQ); fov = ease(fov, fw, 9, dt); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); dome.position.copy(cam.position);
  shake = ease(shake, 0, 4.5, dt); kick = ease(kick, 0, 5, dt);
  // 구간: 굴 안에서 다음 세상의 빛으로 바꾼다
  if (zoneNow < 0 || --cullN < 0) { cullN = 7; W0.cull(cam.position); }
  const PS = K.PARTS; let pi = 0; for (let j = 0; j < PS.length - 1; j++) if (s > PS[j].blend[0]) pi = j; const A = PS[pi].look, B = (PS[pi + 1] || PS[pi]).look, q = PS.length > 1 ? ss(PS[pi].blend[0], PS[pi].blend[1], s) : 0, lf = (k, d) => mix(A[k] ?? d, B[k] ?? d, q), lc = (o, k) => o.copy(A[k]).lerp(B[k], q), zi = K.part(s), PZ = PS[zi];
  dark = Math.max(tun, MD.dark ? MD.dark(s) : 0);
  if (q > 0 && q < 1 || zoneNow !== zi) { for (const k of ['top', 'mid', 'hor']) lc(skyU[k].value, k); lc(skyU.sc.value, 'sun').multiplyScalar(mix(A.star ? .05 : 1, B.star ? .05 : 1, q)); skyU.sd.value.copy(A.dir).lerp(B.dir, q); skyU.cl.value = lf('cloud'); skyU.st.value = lf('star'); lc(scene.fog.color, 'fog'); fogU.c.value.copy(scene.fog.color); lc(hemi.color, 'hs'); lc(hemi.groundColor, 'hg'); lc(AR.sun, 'sun'); lc(AR.hor, 'hor'); AR.fog.copy(scene.fog.color); AR.glow = lf('glow', .5); AR.fh = lf('fh', .004); AR.fs = lf('fs', .85); { const a = K.PARTS[zi].dust, d = K.P(me.s).dust; GRIME.value.setRGB(...a.map((x, i) => mix(x, d[i], q) * .55)); } setAir(AR, skyU.sd.value.normalize()); }
  if (zoneNow !== zi) { zoneNow = zi; scene.environment = envs[zi]; nightLamps.visible = !!PZ.night; }
  setMist(MD.mist && MD.mist(cam.position)); const wm = MD.water ? MD.water(s) : 0; scene.fog.density = lf('fd') * .8 + wm * .004; fogU.d.value = scene.fog.density; hemi.intensity = lf('hi') * lf('amb', .55) * (1 - dark * .3); scene.environmentIntensity = lf('env') * lf('amb', .55) * 1.25 * (1 - dark * .3); expo = ease(expo, lf('ex') * (state === 'end' ? 1.7 : 1) * (1 + dark * 1.25), dark > .4 ? 2.2 : 1.7, dt); post.uniforms.ex.value = expo;
  for (const [g, a, b] of vis) g.visible = s > a && s < b; birds.at(s, PZ.night || dark > .3 || MD.id === 'arena', scene.fog.color);
  sun.set(t1.copy(skyU.sd.value).normalize(), r.o.g.position, f, AR.sun, lf('si') * lf('key', 1.3) * (1 - dark * .93));
  if (PZ.night) { const l = W0.lamps, c = []; t3.copy(cam.position).addScaledVector(f, 7); for (const e of l) { const d = e.p.distanceToSquared(t3); if (d < 900) c.push([d, e]); } c.sort((a, b) => a[0] - b[0]); nightLamps.children.forEach((p, i) => { const e = c[i]; if (e) { p.position.copy(e[1].p); p.color.setRGB(...e[1].c); p.intensity = e[1].k * 16 * (1 - ss(220, 800, e[0])); } else p.intensity = 0; }); }
  const kb = clamp((r.v - 17) / 20, 0, 1) * (1 - third * .55) + (r.bo ? .45 : 0); post.uniforms.b.value = ease(post.uniforms.b.value, state === 'go' ? kb * (portrait ? .052 : .042) + kick * .02 : 0, 8, dt); post.uniforms.tn.value = Math.tan(cam.fov * Math.PI / 360); post.uniforms.t.value = tt * 60 % 97 | 0; post.uniforms.vg.value = .26 + kb * .16; post.uniforms.c.value.set(.5 + ld * .25, portrait ? .64 : .6); const su = streak.material.uniforms; su.o.value += r.v * dt * 1.25; su.k.value = ease(su.k.value, state === 'go' && third < .5 ? clamp((r.v - 19) / 16, 0, 1) * (r.bo ? 1.5 : .7 + dive * .5) : 0, 6, dt); su.c.value.setRGB(...(PZ.night ? [.9, .55, .3] : [1, 1, 1]));
  dust.step(dt); snd.run({ v: r.v, air: r.air > .08, zone: PZ.snd ?? 1, boost: r.bo, water: wm + (PZ.amb || 0), dark: dark > .3, steer: r.st, rough: r.down ? 0 : r.ro || 0 });
}
// ── 미니맵: 길 전체 모양과 선수 자리. 출발→결승이 위쪽을 보게 돌려 그린다 ──
const mini = { P: null, c: [$('#mini'), $('#miniM')], bg: [], n: 0 };
function miniBuild() {
  const F = K.FINISH, P = [], p = v(); for (let s = 0; s <= F; s += 5) { pos(s, 0, 0, p); P.push([p.x, p.z]); }
  // 상자를 가장 크게 채우는 쪽으로 돌린다 (출발은 초록 점, 결승은 체크 깃발)
  const cv0 = mini.c[0], asp = (cv0.clientWidth || 118) / (cv0.clientHeight || 132), rotA = (be, Pp) => { const cb = Math.cos(be), sb = Math.sin(be), Q = Pp.map(([x, z]) => [x * cb - z * sb, x * sb + z * cb]); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of Q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { Q, x0, x1, y0, y1, cb, sb, k: Math.min(asp / Math.max(1, x1 - x0), 1 / Math.max(1, y1 - y0)) }; };
  let bestR = null; for (let i = 0; i < 72; i++) { const o = rotA(i / 72 * Math.PI * 2, P.filter((q, j) => j % 4 === 0)); if (!bestR || o.k > bestR.k * 1.0001 || o.k > bestR.k * .97 && o.Q[0][1] > o.Q[o.Q.length - 1][1] && !(bestR.Q[0][1] > bestR.Q[bestR.Q.length - 1][1])) bestR = Object.assign(o, { be: i / 72 * Math.PI * 2 }); } // 비슷하면 출발이 아래쪽인 것
  const { Q, x0, x1, y0, y1, cb, sb } = rotA(bestR.be, P); mini.P = Q; mini.rot = [cb, sb];
  mini.c.forEach((cv, i) => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.max(40, r.width || cv.clientWidth || 100), h = Math.max(40, r.height || cv.clientHeight || 120); cv.width = w * d | 0; cv.height = h * d | 0;
    const pad = 9 * d, k = Math.min((cv.width - pad * 2) / Math.max(1, x1 - x0), (cv.height - pad * 2) / Math.max(1, y1 - y0)), ox = (cv.width - (x1 - x0) * k) / 2 - x0 * k, oy = (cv.height - (y1 - y0) * k) / 2 - y0 * k;
    const tf = ([x, y]) => [x * k + ox, y * k + oy], o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const g = o.getContext('2d');
    g.fillStyle = 'rgba(8,14,26,.5)'; g.beginPath(); g.roundRect(0, 0, o.width, o.height, 12 * d); g.fill(); g.lineJoin = g.lineCap = 'round';
    const line = (w, c) => { g.strokeStyle = c; g.lineWidth = w * d; g.beginPath(); Q.forEach((q, j) => { const [X, Y] = tf(q); j ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); }; line(5, 'rgba(0,0,0,.45)'); line(2.4, 'rgba(255,255,255,.9)');
    const [sx, sy] = tf(Q[0]), [fx, fy] = tf(Q[Q.length - 1]); g.fillStyle = '#3ddc84'; g.beginPath(); g.arc(sx, sy, 3.4 * d, 0, TAU); g.fill(); const q = 2.2 * d; for (let ii = 0; ii < 3; ii++) for (let jj = 0; jj < 2; jj++) { g.fillStyle = (ii + jj) % 2 ? '#111' : '#fff'; g.fillRect(fx - 3 * q / 2 + ii * q, fy - q + jj * q, q, q); }
    mini.bg[i] = { o, tf, d }; });
  miniDraw(true);
}
function miniDraw(all) { // 경주 중에는 두 장 그림마다 한 번
  if (!mini.P) return; const [cb, sb] = mini.rot, p = v(); mini.c.forEach((cv, i) => { if (!all && i) return; const B = mini.bg[i]; if (!B) return; const g = cv.getContext('2d'), d = B.d; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(B.o, 0, 0);
    if (i || !me) return; const at = s => { pos(clamp(s, 0, K.FINISH), 0, 0, p); return B.tf([p.x * cb - p.z * sb, p.x * sb + p.z * cb]); };
    const n = Math.min(mini.P.length - 1, Math.max(0, me.s / 5 | 0)); if (n > 0) { g.strokeStyle = '#ffb21a'; g.lineWidth = 2.6 * d; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let j = 0; j <= n; j++) { const [X, Y] = B.tf(mini.P[j]); j ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); }
    R.forEach((r, j) => { if (r.off || r === me) return; const [X, Y] = at(r.s); g.fillStyle = dots[j]?.style.background || '#fff'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1.2 * d; g.beginPath(); g.arc(X, Y, 3 * d, 0, TAU); g.fill(); g.stroke(); });
    const [X, Y] = at(me.s); g.fillStyle = '#ffb21a'; g.strokeStyle = '#fff'; g.lineWidth = 1.8 * d; g.beginPath(); g.arc(X, Y, 4.6 * d, 0, TAU); g.fill(); g.stroke(); });
}
addEventListener('resize', () => { if (mini.P) miniBuild(); });
const bar = $('#bar'), dots = [], el = { r: $('#rank'), s: $('#spd span'), g: $('#go') }; let hr = 0, hs = -1, hb = -1;
let placeT = 0; function hud() { if (++mini.n % 2 === 0) miniDraw(); if (state === 'end' && room.on && (placeT += .016) > .5) { placeT = 0; $('#place').textContent = rank() + '등'; }  const n = rank(); if (n !== hr) { hr = n; el.r.innerHTML = `${n}<small>/ ${R.filter(o => !o.off).length}</small>`; } const k = Math.round(me.v * 3.6); if (k !== hs) { hs = k; el.s.textContent = k; } const b = Math.round(me.boost * 100) / 100; if (b !== hb) { hb = b; el.g.style.setProperty('--b', b); } el.g.classList.toggle('air', me.big > 0); R.forEach((r, i) => dots[i].style.display = r.off ? 'none' : ''); R.forEach((r, i) => dots[i].style.left = clamp(r.s / K.FINISH, 0, 1) * 100 + '%'); $('#dim').style.opacity = me.down ? (me.down === 'fall' ? ss(1.6, 2.2, me.dt) : ss(2.25, 2.8, me.dt)) : ease(+$('#dim').style.opacity || 0, 0, 6, .016); }
let slowF = 0, frames = 0, acc = 0, last = 0; const perf = { ms: [], cpu: [], slow: [] };
function tick(dt) {
  if (state === 'go' || state === 'end') { hit -= dt; const g = me.big && third > .6 ? .82 : 1; slow = ease(slow, hit > 0 ? .12 : g, hit > 0 ? 60 : 12, dt); if (count > 0) { if (tilt.ok) tilt.n = tilt.n === null ? tilt.a : mix(tilt.n, tilt.a, Math.min(1, dt * 4)); const c0 = Math.ceil(count); count -= dt; const c1 = Math.ceil(count); if (c1 !== c0) { if (c1 > 0) { say(c1); snd.beep(0); } else { say('출발!'); snd.beep(1); snd.crowd('cheer', .8); for (const r of R) r.v = r === me ? 6 : 9; } } for (const r of R) r.st = ease(r.st, 0, 6, dt); } else { let d = dt * slow; T += d; while (d > 0) { const h = Math.min(d, 1 / 90); race(h); d -= h; } } hud(); }
  for (const r of R) { r.o.g.visible = !r.off; if (!r.off) place(r, dt); else r.o.blob.visible = false; } view(dt);
}
const draw = () => { renderer.info.reset(); renderer.setRenderTarget(rt); renderer.render(scene, cam); if (shade.on) shade.render(renderer, cam, skyU.sd.value, sun.near.intensity > .3); post.uniforms.ak.value = shade.on ? 1 : 0; renderer.setRenderTarget(null); renderer.render(pScene, pCam); };
// 느린 폰에서 차례로 줄이는 것: 잔무늬와 그늘 세기 → 그림자 크기 → 구석 그늘 → 화면 크기의 아래 한도. 다음에 열 때는 한 단계 위에서 시작한다
const LESS = [() => { shade.fine = false; if (W0) W0.detail.value = 0; }, () => { sun.size(1024); R.forEach(r => r.o.lite(true)); }, () => { shade.on = false; }, () => { minPR *= .82; }, () => { minPR *= .82; }]; let tier = 0;
const ease1 = i => { LESS[i](); localStorage.setItem('naerimak-tier', i + 1); };
let paused = false; function loop(now) { requestAnimationFrame(loop); if (paused) return; const dt = Math.min(.05, (now - last) / 1000 || .016); if (last) { perf.ms.push(now - last); if (now - last > 30 && perf.slow.length < 400) perf.slow.push([Math.round(me.s), Math.round(now - last), +pr.toFixed(2)]); } if (perf.ms.length > 4000) perf.ms.shift(); last = now; const c = performance.now(); tick(dt); draw(); perf.cpu.push(performance.now() - c); if (perf.cpu.length > 4000) perf.cpu.shift();
  acc += dt; frames++; ivs.push(dt * 1000); if (acc > .7 || acc > .35 && acc > frames * .03) { const ms = acc / frames * 1000, cap = ivs.filter(x => x > 30 && x < 37).length > ivs.length * .8; ivs = []; if (document.visibilityState === 'visible') { if (ms > 30 && !cap && (pr > minPR || tier < LESS.length)) { if (tier < LESS.length) ease1(tier++); if (pr > minPR) { ceil = Math.min(ceil, pr * .9); pr = Math.max(minPR, pr * Math.max(.65, Math.sqrt(22 / ms))); slowF++; } size(); } /* 30프레임 밑이면 단계와 크기를 한꺼번에 낮춰 곧바로 되찾는다 */ else if (ms > 21.5 && !cap && (!tier || pr <= minPR + .01) && tier < LESS.length) { ease1(tier++); size(); } else if (ms > 21.5 && pr > minPR && !cap) { ceil = Math.min(ceil, pr * .95); pr = Math.max(minPR, pr * (ms > 28 ? .85 : .93)); size(); slowF++; } else if (ms < 17.2 && pr < Math.min(maxPR, ceil) && frames > 38) { pr = Math.min(maxPR, ceil, pr * 1.07); size(); } /* 느려진 높이 바로 아래(ceil)까지만 다시 올린다 */ } acc = frames = 0; } }
// ── 조작 ──
const touch = new Map(), setT = () => { inp.l = inp.r = 0; for (const x of touch.values()) x < W / 2 ? inp.l = 1 : inp.r = 1; keys(); }, key = {}, keys = () => { if (key.ArrowLeft || key.KeyA) inp.l = 1; if (key.ArrowRight || key.KeyD) inp.r = 1; };
// 폰 기울이기: 화면 가로 방향으로 기운 만큼 돈다. 출발 전 잡은 자세가 가운데. 화면을 누르면 누르기가 먼저
const tilt = { on: localStorage.getItem('naerimak-tilt') !== '0', ok: 0, a: 0, n: null, t: 0, ask: 0 };
const roll = e => { if (e.beta == null || e.gamma == null) return; const b = e.beta * Math.PI / 180, g = e.gamma * Math.PI / 180, an = (((screen.orientation?.angle ?? window.orientation ?? 0) % 360) + 360) % 360 * Math.PI / 180, d = -Math.cos(b) * Math.sin(g) * Math.cos(an) - Math.sin(b) * Math.sin(an); tilt.a = Math.asin(clamp(-d, -1, 1)) * 180 / Math.PI; if (!tilt.ok) tip(''); tilt.ok = 1; tilt.t = performance.now(); };
addEventListener('deviceorientation', roll);
const tiltX = () => { if (!tilt.on || !tilt.ok || performance.now() - tilt.t > 600) return 0; if (tilt.n === null) tilt.n = tilt.a; // 출발 뒤에 허락돼도 그때 자세가 가운데
  const d = tilt.a - tilt.n, m = Math.abs(d); return Math.sign(d) * clamp((m - 3) / 20, 0, 1); }; // 핸들처럼: 3도까지는 가만, 23도면 끝까지
const askTilt = () => { if (tilt.ask || !tilt.on) return; tilt.ask = 1; const R = window.DeviceOrientationEvent; if (R && typeof R.requestPermission === 'function') R.requestPermission().then(x => { if (x !== 'granted') tilt.ask = 0; }, () => { tilt.ask = 0; }); }; // 아이폰은 처음 누를 때 묻는다
addEventListener('touchend', askTilt, true); addEventListener('click', askTilt, true);
// 기울기 신호가 안 오면(같이 하기는 출발을 누르지 않고 시작돼 허락을 못 받았을 수 있다) 알려 주고, 다음에 누를 때 다시 묻는다
const tip = t => { let e = $('#tip'); if (!e) { e = document.createElement('div'); e.id = 'tip'; e.style.cssText = 'position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 58px);text-align:center;font-weight:700;font-size:16px;color:#fff;text-shadow:0 1px 4px #000;pointer-events:none;z-index:6'; body.append(e); } e.textContent = t; };
let tipT = 0; const tiltCheck = () => { clearTimeout(tipT); tip(''); tipT = setTimeout(() => { if (state === 'go' && tilt.on && !tilt.ok && matchMedia('(pointer:coarse)').matches) { tilt.ask = 0; tip('화면을 한 번 누르면 기울여 조종이 켜져요'); } }, 4000); };
const showTilt = () => { $('#tilt').classList.toggle('off', !tilt.on); }; $('#tilt').onclick = () => { tilt.on = !tilt.on; localStorage.setItem('naerimak-tilt', tilt.on ? '1' : '0'); if (tilt.on) { tilt.ask = 0; askTilt(); } showTilt(); $('#tilt').blur(); }; showTilt();
const cv = $('#c'); cv.addEventListener('pointerdown', e => { touch.set(e.pointerId, e.clientX); setT(); }); cv.addEventListener('pointermove', e => { if (touch.has(e.pointerId)) { touch.set(e.pointerId, e.clientX); setT(); } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { touch.delete(e.pointerId); setT(); });
const act = a => { inp.act = a; el.g.classList.toggle('on', !!a); if (a && state === 'go' && !me.big && me.boost > .05) { kick = Math.max(kick, .5); snd.whoosh(.5); } }; el.g.addEventListener('pointerdown', e => { e.preventDefault(); try { el.g.setPointerCapture(e.pointerId); } catch { } act(1); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.g.addEventListener(n, () => act(0));
addEventListener('keydown', e => { if (e.repeat) return; key[e.code] = 1; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (e.code === 'Space' || e.code === 'ArrowUp') { if (state === 'menu' || body.classList.contains('done')) go(); else act(1); } if (e.code === 'Enter' && (state === 'menu' || body.classList.contains('done'))) { e.preventDefault(); go(); } setT(); }); addEventListener('keyup', e => { key[e.code] = 0; if (e.code === 'Space' || e.code === 'ArrowUp') act(0); setT(); }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { touch.clear(); for (const k in key) key[k] = 0; setT(); act(0); });
document.addEventListener('visibilitychange', () => { paused = document.hidden; last = 0; snd.pause(document.hidden); });
let quiet = localStorage.getItem('naerimak-mute') === '1'; const showMute = () => { snd.mute(quiet); $('#mute .w').setAttribute('d', quiet ? 'M16 9.5l5 5M21 9.5l-5 5' : 'M15.5 8.8a4.5 4.5 0 0 1 0 6.4M18.3 6a8.5 8.5 0 0 1 0 12'); }; $('#mute').onclick = () => { quiet = !quiet; localStorage.setItem('naerimak-mute', quiet ? '1' : '0'); showMute(); $('#mute').blur(); }; showMute();
let rand = localStorage.getItem('naerimak-rand') === '1', played = false; const other = () => { const l = MAPS.filter(m => m.id !== mapId); return l[Math.random() * l.length | 0].id; }; // 랜덤: 판마다 다른 맵
// 전체 화면: 카톡 안 브라우저는 폰의 기본 브라우저로 열고, 아이폰은 홈 화면에 추가해 열어야 전체 화면이 된다
const UA = navigator.userAgent, KAKAO = /KAKAOTALK/i.test(UA), IOS = /iPhone|iPod/.test(UA) || /Macintosh/.test(UA) && navigator.maxTouchPoints > 1, ALONE = navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
const openOut = () => { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href); };
const full = () => { const d = document.documentElement; if (!matchMedia('(pointer:coarse)').matches || document.fullscreenElement || document.webkitFullscreenElement) return; const f = d.requestFullscreen || d.webkitRequestFullscreen; try { const p = f?.call(d, { navigationUI: 'hide' }); p?.catch?.(() => { }); } catch { } };
if (IOS && !ALONE && !KAKAO) { // 아이폰 사파리: 위로 쓸어 올려 주소창을 숨기게 하고, 숨기기 전까지 안내를 띄운다(아이패드는 전체 화면이 되니 안내만)
  let shut = false; const IPH = /iPhone|iPod/.test(UA); if (IPH) { document.documentElement.classList.add('sc'); history.scrollRestoration = 'manual'; }
  // 사파리 줄이 펼쳐져 있는지: 보이는 높이가 가장 큰 화면 높이보다 눈에 띄게 작다. 펼쳐져 있으면 달리는 중에도 위로 쓸어 접을 수 있게 하고 알려 준다. 폰을 돌리면 줄이 다시 펼쳐지므로 맨 위로 되돌려 다시 쓸 수 있게 한다
  const lv = document.createElement('div'); lv.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:100lvh;visibility:hidden;pointer-events:none'; body.append(lv); const BT = '↑ 위로 쓸어 올리면 사파리 줄이 줄어들어요'; let barT = 0;
  const hint = e => { const bars = IPH && lv.offsetHeight - innerHeight > 24; document.documentElement.classList.toggle('bars', bars); $('#ios').classList.toggle('on', !shut && (!IPH || bars || scrollY < 12));
    if (IPH) { if (bars && e?.type === 'resize' && scrollY > 12) scrollTo(0, 0); const run = body.classList.contains('run'), t = $('#tip')?.textContent || ''; if (bars && run && !t) tip(BT); else if (t === BT && (!bars || !run)) tip(''); } };
  // 단추: 화면을 스스로 밀어 본다. 사파리가 손으로 민 것만 쳐주면 줄이 그대로이므로, 그때는 사파리의 '도구 막대 가리기'를 알려 준다
  $('#iosMin').onclick = () => { scrollTo({ top: 240, behavior: 'smooth' }); setTimeout(() => { hint(); if (document.documentElement.classList.contains('bars')) $('#iosT').textContent = "안 줄었다면: 주소창 왼쪽 단추(가ᴀ 또는 ⋯) → '도구 막대 가리기'를 누르세요. 줄이 한 줄로 줄어요."; }, 900); };
  hint(); addEventListener('scroll', hint, { passive: true }); addEventListener('resize', hint); addEventListener('orientationchange', () => setTimeout(() => hint({ type: 'resize' }), 350)); if (IPH) setInterval(hint, 1000);
  $('#ios button').onclick = () => { shut = true; hint(); }; }
function go(fromRoom) { if (state === 'load') return; if (room.on && fromRoom !== true) { if (KAKAO) { openOut(); return; } askTilt(); full(); if (room.host) room.begin(); return; } if (rand && played) { played = false; if (state === 'end') { state = 'menu'; reset(); mode(''); } loadMap(other()).then(() => go(fromRoom)); return; } if (KAKAO) { openOut(); return; } played = true; snd.start(); askTilt(); tilt.n = null; tiltCheck(); full(); reset(); mode('run'); state = 'go'; count = 3.4; zoneNow = -1; document.activeElement?.blur(); }
$('#roomB').addEventListener('click', e => { if (KAKAO) { e.stopImmediatePropagation(); openOut(); } else full(); }, true); for (const q of ['#roomP .mk', '#roomP .go']) $(q).addEventListener('click', full, true); // 손님도 누를 때 전체 화면
$('#start').onclick = () => game === 'circuit' ? toCircuit() : go(); $('#again').onclick = () => go();
// ── 맵 고르기 ──
const pick = $('#maps'), seg = $('#diff'), names = ['쉬움', '보통', '어려움'];
// 게임 둘: 자전거(이 화면에서 바로)와 서킷(race.html). 서킷을 고르면 서킷 맵이 나오고 출발하면 서킷으로 간다
let game = new URLSearchParams(location.search).get('game') || localStorage.getItem('naerimak-game') || 'bike', cmap = localStorage.getItem('circuit-map') || CIRCUITS[0].id; if (!['bike', 'circuit'].includes(game)) game = 'bike';
const toCircuit = () => { localStorage.setItem('naerimak-game', 'circuit'); location.href = `race.html?map=${cmap}&d=${diff}`; };
const showGames = () => { body.classList.toggle('circuit', game === 'circuit'); document.querySelectorAll('#games button').forEach(b => { b.classList.toggle('on', b.dataset.g === game); b.onclick = () => { if (state !== 'menu' && state !== 'load' || room.on) return; game = b.dataset.g; localStorage.setItem('naerimak-game', game); showPick(); }; }); };
const showPick = () => { showGames(); if (game === 'circuit') return showCircuits(); $('#start').textContent = '출발'; pick.innerHTML = ''; { const b = document.createElement('button'); b.className = 'map' + (rand ? ' on' : ''); b.innerHTML = '<b>랜덤</b><i>매번 다른 맵</i>'; b.onclick = () => { if (state !== 'menu') return; if (room.on) return; rand = true; localStorage.setItem('naerimak-rand', '1'); played = false; loadMap(other()); }; pick.append(b); }
  for (const m of MAPS) { const b = document.createElement('button'); b.className = 'map' + (!rand && m.id === mapId ? ' on' : ''); b.innerHTML = `<b>${m.name}</b><i>${'●'.repeat(m.stars)}${'○'.repeat(4 - m.stars)}</i>`; b.onclick = () => { if (state !== 'menu') return; rand = false; localStorage.setItem('naerimak-rand', '0'); if (m.id !== mapId) loadMap(m.id).then(() => room.picked()); else showPick(); }; pick.append(b); if (!rand && m.id === mapId) requestAnimationFrame(() => pick.scrollLeft = b.offsetLeft - (pick.clientWidth - b.offsetWidth) / 2); }
  seg.innerHTML = ''; names.forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; if (i === diff) b.className = 'on'; b.onclick = () => { diff = i; D = DIFF[i]; localStorage.setItem('naerimak-diff', i); best = +localStorage.getItem(bestKey()) || 0; showPick(); room.picked(); }; seg.append(b); }); };
const showCircuits = () => { pick.innerHTML = ''; for (const m of CIRCUITS) { const b = document.createElement('button'); b.className = 'map race' + (m.id === cmap ? ' on' : ''); b.innerHTML = `<b>${m.name}</b><i>${'●'.repeat(m.stars)}${'○'.repeat(4 - m.stars)}</i>`; b.onclick = () => { cmap = m.id; localStorage.setItem('circuit-map', cmap); showCircuits(); }; pick.append(b); } $('#start').textContent = '서킷 출발'; seg.innerHTML = ''; names.forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; if (i === diff) b.className = 'on'; b.onclick = () => { diff = i; D = DIFF[i]; localStorage.setItem('naerimak-diff', i); showPick(); }; seg.append(b); }); };
const shared = new Set();
let SRC = null, dressed = '0,1,2,3,4,5';
function dress(order) { if (order.join() === dressed) return; dressed = order.join(); R.forEach((r, i) => { scene.remove(r.o.g, r.o.blob); r.o = makeRider(SRC, LOOKS[order[i]], i === 0); sun.moving(r.o.g); r.o.lite(tier > 1); scene.add(r.o.g, r.o.blob); if (i) dots[i].style.background = LOOKS[order[i]].top; }); }
function follow(r, dt) { // 다른 폰의 선수: 받은 자리로 부드럽게, 받은 뒤 지난 만큼은 앞으로 내다본다
  const n = r.n; if (!n) return; const age = Math.min(.5, (performance.now() - n.at) / 1000), ts = n.s + n.v * .96 * age, k = 1 - Math.exp(-10 * dt), wasD = !!r.down;
  if (Math.abs(ts - r.s) > 12 || wasD !== !!n.d) { r.s = ts; r.u = n.u; r.y = n.y; } else { r.s = mix(r.s + r.v * .96 * dt, ts, k); r.u = mix(r.u, n.u + n.vu * age, k); r.y = mix(r.y, n.y, k); }
  Object.assign(r, { v: n.v, vu: n.vu, st: n.st, ln: n.ln, cr: n.cr, flip: n.fl, air: n.a ? r.air || .01 : 0, big: 0, done: n.done || 0, bs: n.bs || 0 });
  if (n.d) { r.down = n.d; r.dt = n.dt; const b = r.bd ||= { q: new THREE.Quaternion(), w: v() }, q = n.b; if (q) { b.s = q[0]; b.u = q[1]; b.y = q[2]; b.q.set(q[3], q[4], q[5], q[6]); b.rest = q[7]; } }
  else if (wasD) { r.down = 0; r.o.body.position.set(0, 0, 0); r.o.body.quaternion.identity(); r.o.pose(0, .3, 0, true); }
}
const toMenu = () => { tip(''); if (state === 'end' || state === 'go') { state = 'menu'; reset(); mode(''); zoneNow = -1; third = 1; } };
function startRoom(slots) { const my = room.slot, order = [my, ...slots.filter(k => k !== my)]; for (let k = 0; k < 6; k++) if (!order.includes(k)) order.push(k); dress(order); R.forEach((r, i) => { r.slot = order[i]; r.npc = i >= slots.length; r.net = i > 0 && (!r.npc || !room.host); r.off = false; r.n = null; }); toMenu(); go(true); } // 빈자리는 컴퓨터 선수: 방장 폰이 굴리고 손님 폰은 받아서 따라 그린다
function solo() { dress([0, 1, 2, 3, 4, 5]); R.forEach((r, i) => { r.slot = i; r.net = r.off = r.npc = false; r.n = null; }); }
const pack = r => ({ s: r.s, u: r.u, y: r.y, v: r.v, vu: r.vu, st: r.st, ln: r.ln, cr: r.cr, fl: r.flip, a: r.air ? 1 : 0, d: r.down || 0, dt: r.dt || 0, bs: r.bs || 0, done: r.done || 0, b: r.down && r.bd ? [r.bd.s, r.bd.u, r.bd.y, r.bd.q.x, r.bd.q.y, r.bd.q.z, r.bd.q.w, r.bd.rest ? 1 : 0] : 0 });
const room = makeRoom({
  pick: () => ({ map: mapId, diff }), state: () => state, changed: () => { if (room?.on && (state === 'menu' || state === 'load')) { const my = room.slot, order = [my, ...[0, 1, 2, 3, 4, 5].filter(k => k !== my)]; dress(order); R.forEach((r, i) => r.slot = order[i]); reset(); } if (state === 'menu') showPick(); },
  async load(map, d, quiet) { if (map === undefined) { toMenu(); if (rand && played) await loadMap(other()); played = true; return; } if (quiet && state !== 'menu') return; diff = d; D = DIFF[d]; localStorage.setItem('naerimak-diff', d); if (!quiet) toMenu(); if (map !== mapId) await loadMap(map); else showPick(); },
  start: startRoom, toMenu: leaving => { toMenu(); if (leaving) solo(); showPick(); },
  apply(slot, m) { const now = performance.now(), r = R.find(o => o.net && !o.npc && o.slot === slot); if (r) { m.at = now; r.n = m; } if (m.n && !room.host) for (const [k, q] of m.n) { const c = R.find(o => o.net && o.npc && o.slot === k); if (c) { q.at = now; c.n = q; } } },
  gone(slot) { const r = R.find(o => o.net && !o.npc && o.slot === slot); if (r) { r.net = false; r.off = true; } },
  stateOf: () => { if (state !== 'go' && state !== 'end') return null; const m = pack(me); if (room.host) m.n = R.filter(r => r.npc && !r.off).map(r => [r.slot, pack(r)]); return m; },
});
async function loadMap(id, first) {
  const m = MAPS.find(q => q.id === id) || MAPS[0]; mapId = m.id; localStorage.setItem('naerimak-map', mapId); state = 'load'; showPick();
  const lo = $('#load'); lo.style.opacity = first ? 1 : .86; lo.style.pointerEvents = 'auto'; let n = first ? 12 : 0; const tk = () => { $('#load b i').style.width = Math.min(96, ++n * 5) + '%'; }, wait = () => new Promise(r => setTimeout(r, 0)); tk(); await wait();
  const mod = await m.load(); tk();
  const old = new Set(vis.map(e => e[0])); for (const g of old) { scene.remove(g); g.traverse(o => { o.geometry?.dispose(); const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const x of ms) if (!shared.has(x)) x.dispose(); }); }
  const SD = (mod.def.sun || mod.def.parts[0].look.dir).clone().normalize(); for (const p of mod.def.parts) p.look.dir = SD; W0.sun.copy(SD); // 해는 맵마다 하나: 하늘의 해, 그림자, 물빛, 빛줄기가 모두 이것을 쓴다
  K.use(mod.def); miniBuild(); W0.lamps.length = 0; W0.fresh(); const w = await mod.build(W0, scene, tk); vis = w.vis; placeRocks(mod.def); if (ROCKS.length) { const rg = makeRocks(W0, ROCKS, TINT[mapId] || [1, 1, 1]); scene.add(rg); vis.push([rg, -1e9, 1e9]); } makeEnvs(); size(); tk(); await wait();
  best = +localStorage.getItem(bestKey()) || 0; scene.environment = null;
  reset(); sun.redo(); post.uniforms.b.value = 0; state = 'go'; for (const s of mod.def.warm || []) { me.s = s; me.u = 0; me.y = ground(s, 0); R.forEach((r, i) => { if (i) { r.s = s + 3 + i; r.u = 0; r.y = ground(r.s, 0); } }); for (const r of R) place(r, .016); zoneNow = -1; view(.016); draw(); tk(); await wait(); } // 미리 한 번씩 그려 달리는 동안 멈칫하지 않게
  reset(); state = 'menu'; mode(''); zoneNow = -1; third = 1; expo = K.PARTS[0].look.ex; tick(.016); fov = 68; tick(.016); lo.style.opacity = 0; lo.style.pointerEvents = 'none';
}
$('#home').onclick = () => { if (room.on && !room.host) return; room.menu(); if (state === 'end') { state = 'menu'; reset(); mode(''); zoneNow = -1; if (rand && played) { played = false; loadMap(other()); } } };
// ── 불러오기 ──
(async () => {
  let n = 0; const tk = () => { $('#load b i').style.width = Math.min(30, ++n * 1.4) + '%'; };
  try {
    SRC = await loadRider(MeshoptDecoder); tk(); W0 = await makeKit(renderer, tk); for (const x of [W0.rock, W0.rock2, W0.dirt, W0.plantM, W0.pebble, W0.pane.m]) shared.add(x); dust.init(W0.T.puff); birds = makeBirds(W0.time); scene.add(birds.o); snd.load();
    R = LOOKS.map((l, i) => { const o = makeRider(SRC, l, i === 0); sun.moving(o.g); scene.add(o.g, o.blob); const d = document.createElement('i'); if (!i) d.className = 'me'; bar.append(d); dots.push(d); return { o, slot: i }; }); me = R[0]; D = DIFF[diff] || DIFF[1];
    if (!MAPS.some(m => m.id === mapId)) mapId = 'classic'; const q = location.search.match(/[?&]map=(\w+)/); if (q) { mapId = q[1]; rand = false; } else if (rand) mapId = other();
    for (const t = Math.min(LESS.length, (+localStorage.getItem('naerimak-tier') || 0) - 1); tier < t;) LESS[tier++](); await loadMap(mapId, 1); requestAnimationFrame(loop);
  } catch (e) { console.error(e); $('#load p').textContent = '불러오지 못했어요. 인터넷을 확인하고 새로고침해 주세요.'; }
  if (/[?&]dev/.test(location.search)) window.G = { LESS, R, me, inp, ROCKS, room, startRoom, tilt, knock, rough, perf, renderer, K, cam, scene, W0, post, rt, get state() { return state; }, get T() { return T; }, get pr() { return pr; }, set pr(x) { pr = x; size(); }, auto(x) { auto = x; }, go, map: loadMap, diff(i) { diff = i; D = DIFF[i]; }, pause(x) { paused = x; last = 0; }, at(s, u = 0, vv = 28, o = {}) { if (state !== 'go') { go(); } count = 0; R.forEach((r, i) => { r.s = s + (i ? 5 + i * 5 : 0); r.u = i ? (i % 2 - .5) * 1.2 : u; r.v = vv; r.y = ground(r.s, r.u); r.vy = slope(r.s) * vv; r.air = r.big = r.fall = r.done = r.down = r.crash = r.ghost = 0; r.flip = 0; r.vu = 0; }); third = 0; zoneNow = -1; Object.assign(me, o); }, run(n, dt = 1 / 60) { for (let i = 0; i < n; i++) tick(dt); draw(); }, async shot(n) { draw(); const b = await new Promise(r => renderer.domElement.toBlob(r, 'image/jpeg', .9)); await fetch('/' + n, { method: 'PUT', body: b }); return b.size; } };
})();
