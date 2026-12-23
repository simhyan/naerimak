// 흙 경기장: 큰 경기장 안에 깐 흙길(흙먼지 컵). 직선 여덟 줄을 둑이 선 턴 일곱 개로 이어 지그재그로 달린다
// 출발문(붉은 황토) → 물결 둔덕 → 세 봉우리 큰 점프 → 리듬 둔덕 → 구덩이 넘기 → 용등 → 올라탔다 내리기 → 결승 점프
import * as THREE from 'three';
import * as K from '../../track.js';
import { v } from '../../kit.js';
const { mix, ss, clamp, ns, fbm, pos, right, ground } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);

// ── 길 모양: 줄 수, 첫 줄·가운데 줄·마지막 줄 길이, 턴 길이, 반폭 ──
const NL = 8, FIRST = 215, LANE = 180, LAST = 256, BN = 63, W = 5.6;
const LANES = [[0, FIRST]], BERMS = [], TURN = [[FIRST, 0]];
{ let s = FIRST; for (let i = 1; i < NL; i++) { const sg = i % 2 ? 1 : -1; BERMS.push([s, s + BN, sg]); s += BN; TURN.push([s, sg * 180 / BN]); const a = s; s += i === NL - 1 ? LAST : LANE; LANES.push([a, s]); TURN.push([s, 0]); } TURN[TURN.length - 1][0] = 9999; }
const LEN = LANES[NL - 1][1], FIN = LANES[NL - 1][0] + 132;

// ── 둔덕과 점프: [모양, 그 줄에서 몇 미터, ...]. 턱이 꺾여 있어야 뜬다(둥근 마루는 붙어서 넘는다)
// K 도약대(길이, 높이) J 작은 점프 둔덕(오르막, 높이, 내리막) T 탁자 점프(오르막, 윗면, 내리막, 높이) D 착지 둔덕(앞, 높이, 내리막)
// P 올라타는 단(앞, 윗면, 내리막, 높이, 꺾임) G 용등(길이, 높이, 혹 수) M 둥근 둔덕(가운데, 반길이, 높이) W 물결(개수, 간격, 높이)
const bell = t => { t = clamp(t, -1, 1); const q = 1 - t * t; return q * q; }, cosr = t => .5 + .5 * Math.cos(Math.PI * clamp(t, 0, 1)), face = t => t * t * (1.15 - .15 * t);
const SHP = {
  K: (x, a, h, b = 1.1) => x <= a ? h * face(x / a) : h * (1 - clamp((x - a) / b, 0, 1)),
  J: (x, a, h, d) => x <= a ? h * face(x / a) : h * Math.pow(1 - clamp((x - a) / d, 0, 1), 2.2),
  T: (x, a, p, d, h) => x <= a ? h * face(x / a) : x <= a + p ? h : h * cosr((x - a - p) / d),
  D: (x, f, h, d) => x <= f ? h * ss(0, f, x) : h * cosr((x - f) / d),
  P: (x, f, p, d, h, pw = 0) => x <= f ? h * ss(0, f, x) : x <= f + p ? h : pw ? h * Math.pow(1 - clamp((x - f - p) / d, 0, 1), pw) : h * cosr((x - f - p) / d),
  G: (x, a, h, n) => x <= a ? h * Math.pow(x / a, 1.1) + .28 * (x / a) * Math.sin(Math.PI * n * x / a) ** 2 : h * (1 - clamp((x - a) / 1.1, 0, 1)),
  M: (x, l, h) => h * bell(x / l - 1),
  W: (x, n, sp, h) => h * (.5 - .5 * Math.cos(2 * Math.PI * x / sp)),
}, SPAN = { K: f => f[2] + (f[4] ?? 1.1), J: f => f[2] + f[4], T: f => f[2] + f[3] + f[4], D: f => f[2] + f[4], P: f => f[2] + f[3] + f[4], G: f => f[2] + 1.1, M: f => f[2] * 2, W: f => f[2] * f[3] };
// 물결은 보이는 땅과 달리는 땅이 다르다: 바퀴는 마루만 스치며 떤다
const skim = (x, n, sp, h) => h * (.84 + .16 * Math.cos(2 * Math.PI * x / sp + Math.PI)) * ss(-.25 * sp, .5 * sp, x) * (1 - ss((n - .5) * sp, (n + .25) * sp, x));
const F = [], put = (i, ...l) => { for (const f of l) F.push([f[0], LANES[i][0] + f[1] - (f[0] === 'M' ? f[2] : 0), ...f.slice(2)]); };
put(0, ['M', 60, 5, .5], ['M', 73, 5, .6], ['T', 92, 7, 12, 10, 1.2], ['K', 140, 8, 1.7], ['D', 165, 5, 1.5, 12]);
put(1, ['W', 18, 12, 3.6, .55], ['K', 78, 9, 1.4], ['P', 90.5, 3.5, 17, 13, 1.3], ['M', 138, 5, .55]);
put(2, ['M', 16, 5, .45], ['K', 34, 10.6, 2.4], ['M', 56, 3.6, 1.4], ['D', 62, 5.5, 2, 13], ['T', 104, 7, 13, 10, 1.3]);
put(3, ['J', 30, 5.5, .85, 6], ['J', 42.5, 5.5, .85, 6], ['J', 55, 5.5, .85, 6], ['J', 67.5, 5.5, .85, 6], ['J', 80, 5.5, .85, 6], ['J', 92.5, 5.5, .85, 6], ['T', 112, 7, 12.5, 11.5, 1.4]);
put(4, ['M', 16, 5, .5], ['K', 32, 12, 2.9], ['D', 63, 6, 2.3, 14], ['W', 98, 11, 3.6, .55]);
put(5, ['G', 18, 22, 1.6, 4], ['D', 44, 4, 1, 10], ['K', 84, 8.5, 1.8], ['D', 110, 5, 1.6, 12]);
put(6, ['M', 15, 5, .45], ['K', 30, 10, 2.2], ['P', 51, 3.5, 15, 16, 2.7, 2.2], ['J', 100, 5.5, .85, 6], ['J', 112.5, 5.5, .85, 6], ['J', 125, 5.5, .85, 6]);
put(7, ['M', 15, 5, .45], ['T', 30, 7, 13, 10, 1.3], ['K', 74, 8, 1.6], ['D', 97.5, 5, 1.4, 12], ['K', 118.4, 13.6, 3.1], ['D', 151.5, 6.5, 2.5, 15]);
const PR = new Float32Array(LEN * 4 + 16), PV = new Float32Array(LEN * 4 + 16), BK = new Float32Array(LEN * 2 + 8), PC = new Float32Array(LEN * 2 + 8);
// 턱: 턱을 지나자마자 달리는 땅이 뚝 떨어져야 어느 걸음에서든 제 힘으로 뜬다(보이는 땅은 그대로). [자리, 떨어지는 높이, 되돌아오는 길이]
const LIPS = [], LIPI = new Int16Array(LEN + 4).fill(-1);
for (const f of F) { const k = f[0], at = k === 'P' ? (f[6] ? f[2] + f[3] : -1) : 'KJTG'.includes(k) ? f[2] : -1; if (at < 0) continue; const q = [f[1] + at, k === 'K' || k === 'G' ? .6 : k === 'P' ? .5 : .32, k === 'T' ? 1.3 : 1]; for (let i = Math.floor(q[0]); i <= q[0] + q[2]; i++) LIPI[i] = LIPS.length; LIPS.push(q); }
for (const f of F) { const n = SPAN[f[0]](f), w = f[0] === 'W', a = w ? -1.5 : 0; for (let i = Math.ceil((f[1] + a) * 4); i <= (f[1] + n - a) * 4; i++) { const x = i / 4 - f[1], y = x >= 0 && x <= n ? SHP[f[0]](x, ...f.slice(2)) : 0; PV[i] += y; PR[i] += w ? skim(x, ...f.slice(2)) : y; } }
// 턴: 둑 쪽(+면 오른쪽), 들어가며 줄이고 나오며 밀어 주는 빠르기
for (let i = 0; i < BK.length; i++) { const s = i / 2; let b = 0, p = 0, x = 0; for (const [a, e, sg] of BERMS) { const q = ss(a - 8, a + 14, s) * (1 - ss(e - 14, e + 8, s)); if (q > Math.abs(b)) b = -sg * q; p = Math.max(p, ss(a - 36, a + 2, s) * (1 - ss(e - 24, e - 2, s))); x = Math.max(x, Math.exp(-(((s - e - 8) / 16) ** 2))); } BK[i] = b; PC[i] = .86 - .3 * p + .17 * x * (1 - p); }
const arr = (A, s, k) => { const x = clamp(s, 0, LEN) * k, i = x | 0; return A[i] + (A[i + 1] - A[i]) * (x - i); };
const prof = s => { let y = arr(PR, s, 4); const j = LIPI[s | 0]; if (j >= 0) { const q = LIPS[j], d = s - q[0]; if (d > 0 && d < q[2]) y -= q[1] * (1 - d / q[2]); } return y; }, seen = s => arr(PV, s, 4), bankS = s => arr(BK, s, 2), LIFT = .14, BH = 2.7;
const clay = s => Math.max(1 - ss(FIRST + 6, FIRST + BN - 6, s), ss(LANES[NL - 1][0] - BN + 6, LANES[NL - 1][0] - 6, s)); // 첫 줄과 마지막 줄은 붉은 황토

export const def = {
  id: 'arena', L: LEN, finish: FIN, sun: v(.546, .731, -.409), /* 하늘 사진 속 해 자리 */ rocks: false, smooth: [6, 7, 6],
  turn: TURN, grade: [[9999, 0]],
  wl: [[50, 8.6], [92, W], [FIN + 6, W], [9999, 7.5]], lands: 1,
  bump(s, u) { const b = bankS(s), w = right(s), q = b ? clamp(((b > 0 ? u : -u) + 1.2) / (w + 1.2), 0, 1.06) : 0; return LIFT + prof(s) + BH * Math.abs(b) * Math.pow(q, 1.8) + (fbm(s * .07, u * .22, 2) + .5) * .08 + .2 * ss(w - 1.1, w + .1, Math.abs(u)); },
  open: () => false,
  bank: s => .62 * Math.abs(bankS(s)), pace: s => arr(PC, s, 2), // 둑이 받쳐 주는 만큼, 턴에서의 빠르기 (game.js)
  parts: [
    { dust: [.7, .55, .4], da: .5, rate: 40, bob: 1, snd: 1,
      look: { top: C(.09, .22, .5), mid: C(.3, .46, .74), hor: C(.84, .86, .88), fog: C(.68, .71, .76), fd: .0005, fh: .002, glow: .6, hs: C(.64, .74, .93), hg: C(.46, .36, .25), hi: 1, sun: C(1, .93, .8), si: 4.5, dir: v(.546, .731, -.409), cloud: .5, star: 0, ex: .9, env: .7, amb: .65 } }],
  tunnels: [], warm: [20, 250, 700, 1200, 1900],
};
export const info = { LANES, BERMS, F, prof, seen, LEN, FIN }; // 시험용

export async function build(k, scene, tick) {
  await k.need('sand_c sand_n crowd');
  const { add, ribbon, an } = k;
  const g = new THREE.Group(); scene.add(g);
  const TL = new THREE.TextureLoader(), own = [];
  const tex = async (n, lin) => { const t = await TL.loadAsync(`a/${n}.webp`); if (!lin) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; own.push(t); return t; };
  const [dC, dN, rN, tN, skyT] = await Promise.all([tex('dirt2_c'), tex('dirt2_n', 1), tex('ruts_n', 1), tex('tread_n', 1), TL.loadAsync('a/sky_kl48.webp')]); own.push(skyT); tick();
  const R = K.rnd(8123), rr = (a, b) => a + (b - a) * R();

  // ── 흙: 사진 흙 위에 바퀴가 헤집은 골과 타이어 자국을 겹친다. lane이면 길(u, s), 아니면 마당(x, z) ──
  const dirtM = lane => {
    const m = new THREE.MeshStandardMaterial({ map: dC, normalMap: dN, vertexColors: true, roughness: .96, metalness: 0, envMapIntensity: .5 });
    m.customProgramCacheKey = () => 'arena' + lane; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tR: { value: rN }, tT: { value: tN } });
      s.vertexShader = 'varying vec2 vF;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvF=uv;\n#ifdef USE_MAP\nvMapUv=uv*.31;\n#endif\nvNormalMapUv=uv*.31;');
      s.fragmentShader = 'uniform sampler2D tR,tT;varying vec2 vF;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec4 dc=texture2D(map,vMapUv);float dl=dot(texture2D(map,vMapUv*.217+.37).rgb,vec3(.3,.59,.11));
        vec3 rn=texture2D(tR,vF*vec2(.42,.36)).xyz*2.-1.;float rut=clamp(length(rn.xy)*1.6-.12,0.,1.),trk=0.,grv=0.;vec2 trn=vec2(0.);
        ${lane ? `for(int i=0;i<5;i++){float fi=float(i);float c=(fi-2.)*1.75+sin(vF.y*.033*(1.+fi*.31)+fi*2.4)*1.05+sin(vF.y*.13+fi*5.1)*.3;float x=(vF.x-c)/.19;float e=smoothstep(.5,.34,abs(x));vec3 t=texture2D(tT,vec2(x+.5,vF.y*1.32+fi*.37)).xyz*2.-1.;trn+=t.xy*e;trk=max(trk,e*clamp(length(t.xy)*2.2+.35,0.,1.));grv=max(grv,exp(-x*x*.09));}` : ''}
        float dm=dot(texture2D(map,vMapUv*.041+.73).rgb,vec3(.3,.59,.11));diffuseColor.rgb*=dc.rgb*mix(1.,dl/.3,.7)*mix(1.,dm/.3,.6)*(1.-${lane ? '.3' : '.14'}*rut)*(1.-.3*trk)*(1.-.18*grv)${lane ? '*(1.+.09*smoothstep(3.4,5.6,abs(vF.x)))' : ''};`)
        .replace('#include <normal_fragment_maps>', `vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;vec3 mn2=texture2D(normalMap,vNormalMapUv*.217+.37).xyz*2.-1.;vec3 mn3=texture2D(normalMap,vNormalMapUv*3.73+.11).xyz*2.-1.;mapN.xy=mapN.xy*normalScale+mn2.xy*.5+mn3.xy*.4+rn.xy*${lane ? '.75' : '.3'}+trn*1.25;normal=normalize(tbn*normalize(mapN));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness-.12*trk-.06*rut;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90=.25;material.specularColor*=.45;material.specularColorBlended*=.45;');
    }; return m;
  };
  const laneM = dirtM(1), yardM = dirtM(0); laneM.addEventListener('dispose', () => own.forEach(t => t.dispose()));
  const BROWN = [.62, .74, .92], CLAY = [.92, .57, .55], YARD = [.84, .98, 1.18];
  const yardC = (x, z) => { const n = .88 + .14 * fbm(x * .03, z * .03, 3) - .1 * ss(.2, .6, fbm(x * .011 + 3, z * .011, 3) + .5); return YARD.map(c => c * n); }, P0 = v(0, 0, 0);
  const tint = (s, u, e = 1) => { const c = clay(s), n = 1 + .16 * fbm(s * .05, u * .2, 2), d = 1.06 - .34 * ss(.3, .62, fbm(s * .017 + 7, u * .09, 3) + .5); return [0, 1, 2].map(i => mix(BROWN[i], CLAY[i], c) * n * d * e); };
  // 길: 가운데 아홉 줄은 달리는 땅 그대로, 바깥 네 줄씩은 마당까지 흘러내리는 흙 비탈
  const IN = [-.91, -.72, -.5, -.25, 0, .25, .5, .72, .91], OUT = [.3, 1.1, 2.1, 3.3], NC = IN.length + OUT.length * 2;
  const skin = (s, u) => { const w = right(s), sd = u < 0 ? -1 : 1, o = Math.abs(u) - w, dv = seen(s) - prof(s), e = ground(s, sd * (w + .3)) + dv, h = q => q <= .3 ? e + .02 : mix(e, -.2, Math.pow(ss(.3, 3.3, q), .8)); if (o <= .3) return mix(ground(s, sd * .91 * w) + dv + .02, e + .02, clamp((o + .09 * w) / (.3 + .09 * w), 0, 1)); const i = o < 1.1 ? 0 : o < 2.1 ? 1 : 2; return mix(h(OUT[i]), h(OUT[i + 1]), clamp((o - OUT[i]) / (OUT[i + 1] - OUT[i]), 0, 1)); }; // 그려진 땅의 높이(길 가장자리와 바깥 비탈)
  ribbon(g, laneM, 0, LEN, .6, NC, (s, j) => {
    const w = right(s); const dv = seen(s) - prof(s); if (j >= 4 && j < 4 + IN.length) { const u = IN[j - 4] * w; return [u, ground(s, u) + dv + .02, ...tint(s, u)]; }
    const sd = j < 4 ? -1 : 1, o = OUT[j < 4 ? 3 - j : j - 4 - IN.length], u = sd * (w + o), e = ground(s, sd * (w + .3)) + dv; const c = tint(s, u, 1 - .1 * ss(.3, 2, o)), f = ss(.9, 3.3, o); if (f > 0) { pos(s, u, 0, P0); const y = yardC(P0.x, P0.z); for (let i = 0; i < 3; i++) c[i] = mix(c[i], y[i], f); } return [u, o <= .3 ? e + .02 : mix(e, -.2, Math.pow(ss(.3, 3.3, o), .8)), ...c];
  }, { cast: 1 }); tick();
  // 마당
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; { const p = v(0, 0, 0); for (let s = 0; s <= LEN; s += 4) { pos(s, 0, 0, p); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, HX = (x1 - x0) / 2 + 27, HZ = (z1 - z0) / 2 + 27;
  { const q = new THREE.PlaneGeometry(HX * 2 + 40, HZ * 2 + 40, 110, 110).rotateX(-Math.PI / 2), a = q.attributes.position, uv = q.attributes.uv, col = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { const x = a.getX(i) + cx, z = a.getZ(i) + cz; a.setXYZ(i, x, -.02, z); uv.setXY(i, x, z); col.set(yardC(x, z), i * 3); }
    q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.computeBoundingSphere(); add(g, q, yardM); } tick();
  // 하늘: 실제로 찍은 뭉게구름 하늘(Poly Haven HDRI). 해가 def의 해 방향에 오게 돌린다
  { skyT.colorSpace = THREE.NoColorSpace; skyT.generateMipmaps = false; skyT.minFilter = THREE.LinearFilter; skyT.wrapS = THREE.RepeatWrapping; skyT.needsUpdate = true;
    const d = def.parts[0].look.dir, ry = .5969 - Math.atan2(d.z, d.x);
    const m = new THREE.Mesh(new THREE.SphereGeometry(4600, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { sky: { value: skyT }, ry: { value: ry } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',
      fragmentShader: `uniform sampler2D sky;uniform float ry;varying vec3 p;vec3 dec(vec3 y){y=mix(y/12.92,pow((y+.055)/1.055,vec3(2.4)),step(.04045,y));y=min(y,vec3(.996));return y/(1.-y);}
void main(){vec3 d=normalize(p);float u=(atan(d.z,d.x)+ry)*.1591549+.5,q=asin(clamp(d.y,-1.,1.))*.3183099+.5;gl_FragColor=vec4(dec(texture2D(sky,vec2(u,max((q-.44)/.56,.003))).rgb)*1.05,1.);}` }));
    m.position.set(cx, 0, cz); m.updateMatrix(); m.matrixAutoUpdate = false; m.renderOrder = 91; m.frustumCulled = false; g.add(m); }
  tick();
  // ── 그림판: 광고판, 관중, 전광 띠 ──
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const ctex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = an; t.wrapS = t.wrapT = THREE.RepeatWrapping; own.push(t); return t; };
  const FONT = '"Arial Black","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif';
  const word = (c, t, x, y, w, h, bg, fg, o = {}) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = bg; c.fillRect(x, y, w, h); c.fillStyle = fg; c.globalAlpha = .06; for (let i = -2; i < 12; i++) { c.beginPath(); c.moveTo(x + i * w / 8, y + h); c.lineTo(x + i * w / 8 + h * .7, y); c.lineTo(x + i * w / 8 + h * .7 + w / 22, y); c.lineTo(x + i * w / 8 + w / 22, y + h); c.fill(); } c.globalAlpha = 1;
    let px = h * (o.k || .66); c.font = `italic 900 ${px}px ${FONT}`; const m = c.measureText(t).width; if (m > w * .86) { px *= w * .86 / m; c.font = `italic 900 ${px}px ${FONT}`; } c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = px * .05; c.strokeStyle = 'rgba(0,0,0,.14)'; c.strokeText(t, x + w / 2 + px * .03, y + h * .54 + px * .04); c.fillText(t, x + w / 2, y + h * .54); c.restore(); };
  const ADS = [['내리막', '#7e2a24', '#ece7dc'], ['DIRT CUP', '#1c1e22', '#c99f45'], ['흙먼지 컵', '#dcd7cb', '#6f2a25'], ['HOLESHOT', '#27374f', '#e4dfd3'], ['BIG AIR', '#b38d42', '#1c1e22'], ['두바퀴', '#1c1e22', '#cfcabd'], ['NAERIMAK', '#dcd7cb', '#1c1e22'], ['점프!', '#9a5a34', '#1c1e22'], ['WHOOPS', '#33433f', '#dcd7cb'], ['달려라', '#34493f', '#dcd7cb'], ['BERM', '#27374f', '#c99f45'], ['먼지구름', '#2d3135', '#b98c43'], ['날아라', '#d3cec2', '#2e4360'], ['내리막', '#1c1e22', '#a8483c'], ['RHYTHM', '#6b4636', '#dcd7cb'], ['흙길', '#54402f', '#d9ccb1']];
  const [adC, adX] = cv(2048, 512); ADS.forEach((q, i) => word(adX, q[0], i % 4 * 512, (i / 4 | 0) * 128, 512, 128, q[1], q[2])); adX.strokeStyle = 'rgba(0,0,0,.5)'; adX.lineWidth = 3; for (let i = 0; i < 16; i++) adX.strokeRect(i % 4 * 512 + 1.5, (i / 4 | 0) * 128 + 1.5, 509, 125);
  const adT = ctex(adC), adM = new THREE.MeshLambertMaterial({ map: adT, vertexColors: true }), clothT = (() => { const [c, x] = cv(2048, 512); x.drawImage(adC, 0, 0); for (let i = 0; i < 2048; i += 7) { const a = .05 + .05 * Math.sin(i * .021) + .04 * Math.sin(i * .073 + 2); x.fillStyle = `rgba(0,0,0,${Math.max(0, a)})`; x.fillRect(i, 0, 7, 512); } for (let r = 0; r < 4; r++) { const g2 = x.createLinearGradient(0, r * 128 + 60, 0, r * 128 + 128); g2.addColorStop(0, 'rgba(112,84,58,0)'); g2.addColorStop(1, 'rgba(112,84,58,.75)'); x.fillStyle = g2; x.fillRect(0, r * 128 + 60, 2048, 68); for (let i = 0; i < 240; i++) { x.fillStyle = `rgba(104,78,54,${rr(.1, .5)})`; const y = Math.pow(R(), .4) * 122, q = rr(1, 4); x.beginPath(); x.ellipse(R() * 2048, r * 128 + y, q * 1.4, q, 0, 0, 7); x.fill(); } } return ctex(c); })(), fenceM = new THREE.MeshStandardMaterial({ map: clothT, vertexColors: true, roughness: .92, envMapIntensity: .5 }), /* 길가 현수막: 천 주름과 튄 흙 */ AD = i => [i % 4 / 4, 1 - ((i / 4 | 0) + 1) / 4, i % 4 / 4 + .25, 1 - (i / 4 | 0) / 4]; // 광고 i의 u0 v0 u1 v1
  const plainM = new THREE.MeshLambertMaterial({ vertexColors: true }), plain2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  // 관중: 앉은 사람을 줄줄이. 뒤 줄 몸을 앞 줄 머리가 가린다
  const [crC, crX] = cv(2048, 1024), ppl = k.T.crowd.image, [tmp, tx] = cv(128, 160), CW = 64, CH = 1024 / 12;
  crX.fillStyle = '#1a2130'; crX.fillRect(0, 0, 2048, 1024); const WEAR = '#cfccc3 #cfccc3 #bdb9ae #aaa9a5 #1b1d21 #1b1d21 #24262b #2f3238 #4b4f56 #74777d #212b40 #212b40 #2f3f5e #5e2b26 #6f3a30 #55697d #8d784a #3d5045 #75523a #5d4c3d #93876f #2f3338'.split(' ');
  for (let r = -1; r < 12; r++) for (let c = 0; c < 32; c++) { if (c % 16 === 7) continue; const x = c * CW + CW / 2 + rr(-5, 5), y = (r + 1) * CH + 46;
    for (const oy of r === 11 ? [0, -1024] : [0]) { if (R() < .06) { crX.fillStyle = '#2b3850'; crX.fillRect(x - 24, y + oy - 92, 48, 60); continue; } const i = R() * 16 | 0, up = i >= 12 && R() < .6 ? R() * 4 | 0 : i; tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, 128, 160); tx.drawImage(ppl, (up % 8) * 128, (up / 8 | 0) * 160, 128, 160, 0, 0, 128, 160); tx.globalCompositeOperation = 'source-atop'; tx.fillStyle = WEAR[R() * WEAR.length | 0]; tx.globalAlpha = rr(.66, .9); tx.fillRect(0, 62, 128, 98); tx.globalAlpha = 1; const q = rr(.78, .9); crX.drawImage(tmp, x - 64 * q, y + oy - 160 * q, 128 * q, 160 * q); } }
  for (const c of [7, 23]) { crX.fillStyle = '#8b9098'; crX.fillRect(c * CW + 6, 0, CW - 12, 1024); crX.fillStyle = '#5c6068'; for (let r = 0; r < 24; r++) crX.fillRect(c * CW + 6, r * CH / 2, CW - 12, 5); crX.fillStyle = '#b89a4a'; crX.fillRect(c * CW + 6, 0, 4, 1024); crX.fillRect(c * CW + CW - 10, 0, 4, 1024); }
  { for (let r = 0; r < 12; r++) { const g4 = crX.createLinearGradient(0, r * CH, 0, (r + 1) * CH); g4.addColorStop(0, 'rgba(10,12,18,0)'); g4.addColorStop(1, 'rgba(10,12,18,.34)'); crX.fillStyle = g4; crX.fillRect(0, r * CH, 2048, CH); } }
  const crT = ctex(crC), crowdM = new THREE.MeshLambertMaterial({ map: crT, vertexColors: true });
  // 전광 띠: 글자가 흘러간다
  const [ldC, ldX] = cv(2048, 64); ldX.fillStyle = '#05070c'; ldX.fillRect(0, 0, 2048, 64); ldX.font = `900 44px ${FONT}`; ldX.textBaseline = 'middle'; { let x = 20; for (const [t, c] of [['내리막 흙먼지 컵', '#ffc42e'], ['★', '#fff'], ['NAERIMAK DIRT CUP', '#fff'], ['★', '#ffc42e'], ['결승까지 달려라', '#6fe1ff'], ['★', '#fff'], ['BIG AIR', '#ff5b4a'], ['★', '#fff']]) { ldX.fillStyle = c; ldX.fillText(t, x, 34); x += ldX.measureText(t).width + 46; } } ldX.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 0; x < 2048; x += 4) ldX.fillRect(x, 0, 1, 64); for (let y = 0; y < 64; y += 4) ldX.fillRect(0, y, 2048, 1);
  const ledM = new THREE.MeshBasicMaterial({ map: ctex(ldC), color: C(1.15, 1.15, 1.15) }); ledM.onBeforeCompile = s => { s.uniforms.uT = k.time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv.x+=uT*.03;'); };
  tick();

  // ── 경기장: 둥근 네모 둘레를 따라 단면을 돌린다. 마당 벽 → 길 → 아래층 → 전광 띠 → 위층 → 지붕 ──
  const RC = 84, ax = HX - RC, az = HZ - RC, ring = [];
  { let t = 0; const push = (x, z, nx, nz, end) => { if (ring.length) { const q = ring[ring.length - 1]; t += Math.hypot(cx + x - q.x, cz + z - q.z); } ring.push({ x: cx + x, z: cz + z, nx, nz, t, end }); };
    const side = (x0, z0, x1, z1, nx, nz) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 11); for (let i = 0; i < n; i++) push(mix(x0, x1, i / n), mix(z0, z1, i / n), nx, nz, nx === 0); };
    const corner = (ox, oz, a0) => { for (let i = 0; i < 12; i++) { const a = a0 + i / 12 * Math.PI / 2; push(ox + Math.cos(a) * RC, oz + Math.sin(a) * RC, Math.cos(a), Math.sin(a), false); } };
    side(HX, -az, HX, az, 1, 0); corner(ax, az, 0); side(ax, HZ, -ax, HZ, 0, 1); corner(-ax, az, Math.PI / 2); side(-HX, az, -HX, -az, -1, 0); corner(-ax, -az, Math.PI); side(-ax, -HZ, ax, -HZ, 0, -1); corner(ax, -az, Math.PI * 1.5); push(HX, -az, 1, 0, false); }
  const PL = ring[ring.length - 1].t;
  const ringAt = t => { t = ((t % PL) + PL) % PL; let i = 0; while (i < ring.length - 2 && ring[i + 1].t <= t) i++; const a = ring[i], b = ring[i + 1], f = (t - a.t) / (b.t - a.t || 1), nx = mix(a.nx, b.nx, f), nz = mix(a.nz, b.nz, f), l = Math.hypot(nx, nz); return { x: mix(a.x, b.x, f), z: mix(a.z, b.z, f), nx: nx / l, nz: nz / l }; };
  const RF = q => ({ P: (x, y, z) => v(q.x + q.nx * z + q.nz * x, y, q.z + q.nz * z - q.nx * x) }); // x 벽을 따라, z 바깥으로
  // 둘레 띠: 단면의 두 점 [바깥으로, 높이]을 이어 한 바퀴. uf(t, j): j=0 아래 1 위. only: 그 자리만
  const band = (mat, d0, h0, d1, h1, uf, col = [1, 1, 1], only) => { const P = [], N = [], U = [], Cc = [], I = [], dd = d1 - d0, dh = h1 - h0, l = Math.hypot(dd, dh);
    ring.forEach((q, i) => { for (let j = 0; j < 2; j++) { const d = j ? d1 : d0; P.push(q.x + q.nx * d, j ? h1 : h0, q.z + q.nz * d); N.push(-dh / l * q.nx, dd / l, -dh / l * q.nz); U.push(...uf(q.t, j)); Cc.push(...(typeof col === 'function' ? col(q, j) : col)); } if (i < ring.length - 1 && (!only || only(q))) { const a = i * 2; I.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); } });
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); b.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); b.setIndex(I); return add(g, b, mat, { rec: false }); };
  const KU = Math.round(PL / 16) / PL, KA = Math.round(PL / 19.2) / PL, u0 = () => [0, 0], adRow = r => (t, j) => [t * KA + r * .37, 1 - (r + 1 - j) / 4], rows = n => (t, j) => [t * KU, j * n / 12];
  const roofed = q => !q.end, shade = (q, j) => { const e = roofed(q) && j ? .62 : 1; return [e, e, e]; };
  band(adM, 0, 0, 0, 1.15, adRow(1)); band(plainM, 0, 1.15, .5, 1.15, u0, [.6, .6, .58]); band(plainM, .5, 1.15, .5, 0, u0, [.5, .5, .5]);
  band(plainM, .5, .04, 10, .04, u0, q => { const n = .16 + .03 * ns(q.t * .2, 3); return [n, n, n * 1.05]; });
  band(adM, 10, .04, 10, 1.3, adRow(2)); band(plainM, 10, 1.3, 10, 3.5, u0, [.09, .115, .16]);
  const mob = (q, k2) => { const n = k2 * (1 + .22 * ns(q.t * .031, 4) + .12 * ns(q.t * .11, 9)); return [n, n, n]; }; band(crowdM, 10, 3.5, 34, 15.5, rows(30), q => mob(q, .95));
  band(ledM, 34, 15.5, 34, 16.8, (t, j) => [t * Math.round(PL / 60) / PL, j]); band(plainM, 34, 16.8, 34, 18.7, u0, [.05, .08, .13]); band(plainM, 34, 18.7, 34.6, 18.7, u0, [.5, .5, .52]);
  band(crowdM, 34.6, 18.7, 54, 32.3, rows(24), (q, j) => mob(q, shade(q, j)[0] * .92));
  band(plainM, 54, 32.3, 54, 37.5, u0, [.2, .24, .32]);
  band(plainM, 24, 38.2, 58.5, 41, u0, [.86, .88, .9], roofed); band(plainM, 58.5, 40.6, 24, 37.8, u0, [.2, .22, .26], roofed); band(plainM, 24, 37.8, 24, 38.2, u0, [.34, .07, .05], roofed);
  { // 지붕 받침, 깃발, 조명탑
    const st = new k.Pile(), fl = new k.Pile(), steel = [.3, .32, .36], FC = [[.36, .05, .04], [.5, .36, .1], [.05, .1, .22], [.66, .64, .58], [.07, .16, .11]];
    ring.forEach((q, i) => { if (i === ring.length - 1) return; const F = RF(q);
      if (roofed(q) && i % 2 === 0) { st.box(F, -.35, .35, 32.3, 40.6, 55, 55.8, steel); st.tube(F.P(0, 40.3, 55.4), F.P(0, 37.6, 24.6), .32, .2, steel, 5); st.tube(F.P(0, 34.5, 55.4), F.P(0, 38.6, 40), .2, .2, steel, 5); }
      if (roofed(q) && i % 3 === 0) { const c = FC[i / 3 % 5 | 0]; fl.tube(F.P(0, 41, 57.5), F.P(0, 47, 57.5), .07, .05, [.8, .8, .8], 4); fl.quad(F.P(0, 44.9, 57.5), F.P(2.9, 44.7, 57.5), F.P(2.9, 46.6, 57.5), F.P(0, 46.9, 57.5), c); } });
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const o = v(cx + sx * (HX + 8), 0, cz + sz * (HZ + 8)), F = { P: (x, y, z) => v(o.x + sx * z * .7071 + sz * x * .7071, y, o.z + sz * z * .7071 - sx * x * .7071) };
      st.tube(F.P(0, 0, 46), F.P(0, 62, 46), 1, .6, steel, 6); st.box(F, -7, 7, 60, 68, 44.6, 45.6, [.16, .17, .2]); for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) st.box(F, -6.2 + a * 2.6, -4.2 + a * 2.6, 60.8 + b * 2.4, 62.6 + b * 2.4, 44.2, 44.6, [1.6, 1.6, 1.5]); }
    add(g, st.geo(), plainM, { rec: false }); add(g, fl.geo(), plain2, { rec: false }); }
  { // 양 끝 전광판
    const [sc, sx] = cv(1024, 384); sx.fillStyle = '#070a12'; sx.fillRect(0, 0, 1024, 384); const gr = sx.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#8e2a22'); gr.addColorStop(1, '#a8642e'); sx.fillStyle = gr; sx.beginPath(); sx.moveTo(0, 0); sx.lineTo(600, 0); sx.lineTo(470, 384); sx.lineTo(0, 384); sx.fill();
    sx.fillStyle = '#fff'; sx.textBaseline = 'middle'; sx.font = `italic 900 150px ${FONT}`; sx.fillText('내리막', 44, 150); sx.font = `italic 900 54px ${FONT}`; sx.fillText('흙먼지 컵', 50, 292); sx.fillStyle = '#ffd21f'; sx.font = `900 40px ${FONT}`; sx.fillText('DIRT CUP · FINAL', 600, 64);
    sx.font = `900 34px ${FONT}`; ['빨강', '노랑', '파랑', '하양', '초록'].forEach((n, i) => { sx.fillStyle = i ? '#cfd6e2' : '#fff'; sx.fillText(`${i + 1}`, 612, 132 + i * 50); sx.fillText(n, 668, 132 + i * 50); sx.fillStyle = ['#e5261f', '#f2b705', '#1257b8', '#e8e9ea', '#15803f'][i]; sx.fillRect(590, 114 + i * 50, 10, 36); });
    sx.fillStyle = 'rgba(0,0,0,.3)'; for (let x = 0; x < 1024; x += 3) sx.fillRect(x, 0, 1, 384);
    const sm = new THREE.MeshBasicMaterial({ map: ctex(sc), color: C(1.1, 1.1, 1.1) }), fr = new k.Pile();
    for (const e of [-1, 1]) { const F = { P: (x, y, z) => v(cx + e * x, y, cz + e * (HZ + z)) }, q = new k.Pile(); q.quad(F.P(25, 33.5, 41), F.P(-25, 33.5, 41), F.P(-25, 52, 41), F.P(25, 52, 41), [1, 1, 1]); add(g, q.geo(), sm, { rec: false });
      fr.box(F, -26.5, 26.5, 32.3, 53.5, 41.3, 43.5, [.07, .08, .1]); for (const x of [-20, 0, 20]) fr.box(F, x - .8, x + .8, 20, 33, 42, 43.5, [.25, .27, .3]); }
    add(g, fr.geo(), plainM, { rec: false }); }
  tick();

  // ── 폼 블록: 길 양옆에 줄지어. 구간마다 빛깔을 바꾼다 ──
  const BLK = [['내리막', '#7e2a24', '#e4dfd3'], ['DIRT', '#b38d42', '#1c1e22'], ['점프', '#2a4163', '#e4dfd3'], ['흙먼지', '#d8d3c7', '#6f2a25'], ['BERM', '#1f2125', '#d8d3c7'], ['달려', '#3a4d45', '#d8d3c7'], ['WHOOPS', '#a0623a', '#1c1e22']];
  const blkG = new THREE.BoxGeometry(1.5, .62, .56, 3, 3, 3); { // 면마다 모서리 줄을 바짝 붙여 둥글린다
    const u = blkG.attributes.uv, p = blkG.attributes.position, nn = blkG.attributes.normal, H = [.75, .31, .28], r = .075, q = v(0, 0, 0), RT = [[.75, 0, 1, .5], [.75, 0, 1, .5], [0, 0, .75, .5], [0, 0, .75, .5], [0, .5, 1, 1], [0, .5, 1, 1]];
    for (let i = 0; i < p.count; i++) { const [a, b, c, d] = RT[i / 16 | 0]; const fc = i / 16 | 0, E = (t, h) => t < .1 ? 0 : t < .5 ? r / 2 / h : t < .9 ? 1 - r / 2 / h : 1; u.setXY(i, mix(a, c, E(u.getX(i), fc < 2 ? H[2] : H[0])), mix(b, d, E(u.getY(i), fc === 2 || fc === 3 ? H[2] : H[1]))); const e = [p.getX(i), p.getY(i), p.getZ(i)], n = H.map((h, j) => { const s = Math.sign(e[j]), t = Math.abs(e[j]) / h; return s * (t > .9 ? h : h - r); }), c0 = n.map((x, j) => Math.sign(x) * Math.min(Math.abs(x), H[j] - r)); q.set(n[0] - c0[0], n[1] - c0[1], n[2] - c0[2]); const l = q.length() || 1; q.multiplyScalar(1 / l); const f = [q.x, q.y, q.z], w = l > 1e-6 ? r : 0, y = c0[1] + f[1] * w, t = y > 0 ? 1 - y / .31 : 1; p.setXYZ(i, (c0[0] + f[0] * w) * mix(.95, 1, t), y, (c0[2] + f[2] * w) * mix(.85, 1, t)); nn.setXYZ(i, q.x, q.y, q.z); } }
  const blkM = BLK.map(([t, bg, fg]) => { const [c, x] = cv(512, 256); word(x, t, 0, 0, 512, 128, bg, fg, { k: .74 }); x.fillStyle = bg; x.fillRect(0, 128, 512, 128); word(x, t, 0, 128, 384, 128, bg, fg, { k: .5 }); word(x, t, 384, 128, 128, 128, bg, fg, { k: .5 }); const gd = x.createLinearGradient(0, 0, 0, 128); gd.addColorStop(0, 'rgba(255,255,255,.16)'); gd.addColorStop(.25, 'rgba(255,255,255,0)'); gd.addColorStop(.8, 'rgba(0,0,0,0)'); gd.addColorStop(1, 'rgba(0,0,0,.4)'); x.fillStyle = gd; x.fillRect(0, 0, 512, 128); x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 3; x.strokeRect(8, 8, 496, 112); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(112,84,58,${rr(.08, .5)})`; const y = Math.pow(R(), .45) * 128, z = rr(1, 5); x.beginPath(); x.ellipse(R() * 512, (i & 3 ? 0 : 128) + y, z * 1.5, z, 0, 0, 7); x.fill(); } const dg = x.createLinearGradient(0, 50, 0, 128); dg.addColorStop(0, 'rgba(112,84,58,0)'); dg.addColorStop(1, 'rgba(112,84,58,.7)'); x.fillStyle = dg; x.fillRect(0, 50, 512, 78); return new THREE.MeshStandardMaterial({ map: ctex(c), roughness: .62, envMapIntensity: .55 }); });
  const blocks = BLK.map(() => []), berm = s => Math.abs(bankS(s)), bside = s => Math.sign(bankS(s));
  for (let s = 22; s < LEN - 6; s += 5.2) { const sec = (s / 47 | 0) % BLK.length; for (const e of [-1, 1]) { if (berm(s) > .25 && bside(s) === e) continue; if (R() < .12) continue; const w = right(s), u = e * (w + .62 + rr(-.08, .12)), ss0 = s + rr(-.6, .6), y = ground(ss0, e * w) + seen(ss0) - prof(ss0) + .22, sl = clamp((seen(ss0 + .8) - seen(ss0 - .8)) / 1.6, -.3, .3) * .8; blocks[sec].push({ p: pos(ss0, u).setY(y - .1 * Math.abs(sl)), ry: Math.PI / 2 - K.head(ss0) + rr(-.14, .14), rz: Math.atan(sl), rx: rr(-.05, .05) }); } }
  blocks.forEach((l, i) => { if (!l.length) return; const m = k.inst(g, blkG, blkM[i], l.length, (d, j) => { const e = l[j]; d.position.copy(e.p); d.rotation.set(e.rx, e.ry, e.rz); d.scale.set(1, 1, 1); }, { cast: 1, rec: 1 }); m.frustumCulled = false; });
  tick();

  // ── 줄 사이 현수막 울타리, 턴 바깥 가림막 ──
  { const fn = new k.Pile(), po = new k.Pile(), LX = LANES.map(([a, b]) => pos((a + b) / 2, 0).x), bz = BERMS.map(([a, e]) => pos((a + e) / 2, 0).z);
    const panel = (A, B, y0, y1, i, both = 1) => { const [p0, q0, p1, q1] = AD(i), a0 = A.clone().setY(y0), b0 = B.clone().setY(y0), a1 = A.clone().setY(y1), b1 = B.clone().setY(y1); fn.quad(a0, b0, b1, a1, [1, 1, 1], [p0, q0, p1, q0, p1, q1, p0, q1]); fn.quad(b0, a0, a1, b1, both ? [1, 1, 1] : [.07, .07, .08], [p0, q0, p1, q0, p1, q1, p0, q1]); }; // 뒷면: 같은 광고, 아니면 검은 천
    for (let i = 0; i < NL - 1; i++) { const x = (LX[i] + LX[i + 1]) / 2, zb = bz[i], far = pos(LANES[i][0] + 6, 0).z, dir = Math.sign(far - zb), n = Math.floor((Math.abs(far - zb) - 17) / 5); // 턴에서 17m 떨어진 데부터 줄 끝까지
      for (let j = 0; j < n; j++) { const z0 = zb + dir * (17 + j * 5), z1 = z0 + dir * 4.9; panel(v(x, 0, z0), v(x, 0, z1), .22, 1.42, (i * 5 + j) % 16); po.tube(v(x, 0, z0), v(x, 1.5, z0), .04, .04, [.2, .2, .22], 4); } }
    for (const [a, e, sg] of BERMS) for (let s = a - 2; s < e + 2; s += 3.2) { const u = -sg * (right(s) + 1.5), A = pos(s, u), B = pos(s + 3.15, u), y = ground(s + 1.6, -sg * right(s)) - .25; if (sg > 0) panel(A, B, y, y + 1.25, 13, 0); else panel(B, A, y, y + 1.25, 13, 0); po.tube(A.clone().setY(y - .4), A.clone().setY(y + 1.3), .04, .04, [.2, .2, .22], 4); }
    // 심판대: 점프 옆 높은 단 위에서 지켜보는 사람
    const crew = [], POST = [[0, 128, -1], [1, 66, 1], [2, 48, -1], [3, 60, 1], [3, 124, -1], [4, 47, 1], [5, 74, -1], [6, 44, 1], [6, 94, -1], [7, 62, 1], [7, 112, -1]];
    const stand = (F, n, ry) => { const h = .75, A = F.P(-h, 0, -h), B = F.P(h, 0, -h), Cq = F.P(h, 0, h), D = F.P(-h, 0, h);
      po.box(F, -h, h, -.1, 1.05, -h, h, [.17, .18, .21]); for (const [a, b] of [[A, B], [B, Cq], [Cq, D], [D, A]]) panel(b, a, 1.05, 1.97, (n * 3 + 1) % 16, 0);
      for (const q of [A, B, Cq, D]) po.tube(q.clone().setY(1), q.clone().setY(2.02), .035, .035, [.2, .2, .22], 4);
      crew.push({ s: n * 90, p: F.P(rr(-.15, .15), 1.05, rr(-.15, .15)), ry: ry + rr(-.4, .4), k: 1, i: [0, 1, 5, 9, 11, 12, 14, 15][R() * 8 | 0], c: [1, 1, 1] }); };
    POST.forEach(([i, d, e], n) => { const s0 = LANES[i][0] + d; stand(k.frameAt(s0, e * (right(s0) + 4.6), 0, 1), n, -K.head(s0)); }); // 달려오는 쪽을 본다
    BERMS.forEach(([a, e, sg], i) => { const c = pos((a + e) / 2, sg * 20.05); stand({ P: (x, y, z) => v(c.x + x, y, c.z + z) }, POST.length + i, -K.head(a)); }); // 턴 안쪽 섬 한가운데에도
    k.people(g, crew, k.card(k.T.people), 0);
    add(g, fn.geo(), fenceM, { cast: 1 }); add(g, po.geo(), plainM, { cast: 1 }); }
  // ── 벽 너머 정비 구역: 천막과 화물차 ──
  { const pd = new k.Pile(), TC = [[.62, .61, .57], [.05, .09, .18], [.3, .06, .045], [.05, .05, .055], [.46, .33, .1], [.07, .14, .1], [.62, .61, .57], [.62, .61, .57]], leg = [.72, .73, .76];
    for (let t = 6, run = 0; t < PL - 6;) { if (run <= 0) { t += rr(4, 13); run = 2 + R() * 7 | 0; } run--; const F = RF(ringAt(t)), c = TC[R() * TC.length | 0], w = 1.5, z0 = 1.5, z1 = 4.5, hip = 2.15, d = c.map(x => x * .82);
      for (const [x, z] of [[-w, z0], [w, z0], [-w, z1], [w, z1]]) pd.box(F, x - .035, x + .035, .04, hip, z - .035, z + .035, leg);
      const A = F.P(-w - .1, hip, z0 - .1), B = F.P(w + .1, hip, z0 - .1), Cq = F.P(w + .1, hip, z1 + .1), D = F.P(-w - .1, hip, z1 + .1), T = F.P(0, 3.05, 3), lo = q => q.clone().setY(hip - .26);
      for (const [a, b] of [[B, A], [Cq, B], [D, Cq], [A, D]]) { pd.quad(a, b, T, T, c); pd.quad(lo(a), lo(b), b, a, d); }
      if (R() < .55) pd.quad(F.P(w, .04, z1), F.P(-w, .04, z1), F.P(-w, hip - .26, z1), F.P(w, hip - .26, z1), d);
      t += 3.3 + rr(0, .5); }
    for (let t = 20; t < PL - 20; t += rr(13, 30)) { const F = RF(ringAt(t)), c = TC[R() * TC.length | 0], f = R() < .5 ? 1 : -1, G = { P: (x, y, z) => F.P(f * x, y, 6.9 + f * z) }, dk = [.07, .07, .08];
      pd.box(G, -3.3, 2.1, .95, 3.55, -1.2, 1.2, c); pd.box(G, 2.25, 4.1, .7, 2.75, -1.12, 1.12, c.map(x => x * .7 + .1)); pd.box(G, 3.3, 4.12, 1.75, 2.6, -1.02, 1.02, [.12, .16, .2]); pd.box(G, -3.3, 4.05, .5, .95, -1.05, 1.05, dk);
      for (const x of [-2.4, -1.3, 3.1]) pd.box(G, x - .46, x + .46, .04, .96, -1.22, 1.22, dk); }
    add(g, pd.geo(), plain2, { rec: false }); }
  tick();
  // ── 깃발: 물방울 모양 세로 깃발 ──
  const flags = []; // [x, z, 높이 배율, 무늬, 방향]
  { const [fc, fx] = cv(512, 512), FL = [['내리막', '#7e2a24', '#ece7dc'], ['흙먼지', '#b38d42', '#1c1e22'], ['달려라', '#2a4163', '#e4dfd3'], ['점프', '#1c1e22', '#c99f45']];
    FL.forEach(([t, bg, fg], i) => { const x0 = i * 128 + 8; fx.beginPath(); fx.moveTo(x0, 506); fx.lineTo(x0, 64); fx.quadraticCurveTo(x0, 6, x0 + 52, 6); fx.quadraticCurveTo(x0 + 112, 12, x0 + 112, 118); fx.lineTo(x0 + 102, 418); fx.closePath(); fx.fillStyle = bg; fx.fill(); fx.save(); fx.clip(); fx.fillStyle = fg; fx.globalAlpha = .14; fx.fillRect(x0 + 70, 0, 14, 512); fx.fillRect(x0 + 90, 0, 6, 512); fx.globalAlpha = 1; fx.font = `900 62px ${FONT}`; fx.textAlign = 'center'; fx.textBaseline = 'middle'; [...t].forEach((ch, j) => fx.fillText(ch, x0 + 50, 110 + j * 76)); fx.restore(); });
    const fm = new THREE.MeshLambertMaterial({ map: ctex(fc), alphaTest: .5, side: THREE.DoubleSide }), fq = new k.Pile(), fp = new k.Pile();
    const LXm = LANES.map(([a, b]) => pos((a + b) / 2, 0).x);
    for (let i = 0; i < NL - 1; i++) { const x = (LXm[i] + LXm[i + 1]) / 2, zb = pos((BERMS[i][0] + BERMS[i][1]) / 2, 0).z, far = pos(LANES[i][0] + 6, 0).z, dir = Math.sign(far - zb), n = Math.floor((Math.abs(far - zb) - 17) / 5); for (let j = 0; j <= n; j += 6) flags.push([x + .5, zb + dir * (17 + j * 5), rr(.92, 1.08), (i + j / 6) % 4, rr(0, 6.28)]); flags.push([x - .5, zb + dir * (17 + n * 5), 1, (i + 2) % 4, rr(0, 6.28)]); }
    BERMS.forEach(([a, e, sg], i) => { const c = pos((a + e) / 2, sg * 20.05); for (let j = 0; j < 3; j++) { const an2 = j * 2.094 + i; flags.push([c.x + Math.cos(an2) * 2.6, c.z + Math.sin(an2) * 2.6, 1.12, (i + j) % 4, an2]); } });
    for (const [x, z, kk, i, a] of flags) { const c = Math.cos(a), sn = Math.sin(a), P = (d, y) => v(x + c * d, y * kk, z + sn * d), u0 = i / 4 + .012, u1 = (i + 1) / 4 - .012; fp.tube(P(0, -.1), P(0, 4.5), .022, .016, [.82, .82, .85], 4); { const nR = 5, nC = 3, W2 = (d, y) => { const b = Math.sin(d * 4.2 + y * 1.1 + a) * .07 * d + Math.sin(y * 2.3 + a * 3) * .03 * d; return P(d, y).add(v(-sn * b, 0, c * b)); }; for (let r = 0; r < nR; r++) for (let q = 0; q < nC; q++) { const y0 = mix(.85, 4.5, r / nR), y1 = mix(.85, 4.5, (r + 1) / nR), d0 = mix(.02, .8, q / nC), d1 = mix(.02, .8, (q + 1) / nC), a0 = mix(u0, u1, q / nC), a1 = mix(u0, u1, (q + 1) / nC); fq.quad(W2(d0, y0), W2(d1, y0), W2(d1, y1), W2(d0, y1), [1, 1, 1], [a0, r / nR, a1, r / nR, a1, (r + 1) / nR, a0, (r + 1) / nR]); } } } // 바람에 휜 천
    add(g, fq.geo(), fm, { cast: 1, rec: false }); add(g, fp.geo(), plainM, { rec: false }); }
  // ── 길가: 바퀴가 튕겨 놓은 흙덩이 ──
  { const clod = k.tri({ c: k.T.sand_c, n: k.T.sand_n, k: .9, bump: 1.4, hue: .6 }); k.verge(g, 8, LEN - 6, { mat: clod, c: s => [0, 1, 2].map(i => mix([.75, .95, 1.2][i], [1.15, .72, .7][i], clay(s))), n: 5, kx: .13, g: 0, w: 1.1, y: (s, u) => skin(s, u) - .01, L: s => -right(s) - .05, R: s => right(s) + .05 }); }
  // ── 출발선: 흰 석회 줄 ──
  { const P = [], N = [], I = [], line = (s0, wd) => { const b = P.length / 3, n = 14; for (let j = 0; j <= n; j++) { const u = mix(-right(s0), right(s0), j / n) * .97; for (const d of [0, wd]) { const q = pos(s0 + d, u); P.push(q.x, ground(s0 + d, u) + seen(s0 + d) - prof(s0 + d) + .035, q.z); N.push(0, 1, 0); } if (j < n) { const a = b + j * 2; I.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); } } };
    line(13.4, .22); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setIndex(I);
    add(g, q, new THREE.MeshLambertMaterial({ color: C(.86, .85, .8), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide })); }
  // ── 출발문과 결승 아치, 줄 어귀의 바람 아치 ──
  { const [bc, bx] = cv(1024, 256); word(bx, 'START 출발', 0, 0, 1024, 128, '#10131a', '#fff', { k: .7 }); bx.fillStyle = '#fff'; bx.fillRect(0, 128, 1024, 128); for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { bx.fillStyle = '#111'; bx.fillRect(i * 32, 128 + j * 32, 32, 32); }
    const bm = new THREE.MeshLambertMaterial({ map: ctex(bc), side: THREE.DoubleSide }), tr = new k.Pile(), bn = new k.Pile(), steel = [.22, .23, .26];
    const gate = (s, hw, H, v0) => { const F = k.frameAt(s, 0, 0, 1), y = ground(s, 0); for (const e of [-1, 1]) { for (const dx of [-.3, .3]) for (const dz of [-.3, .3]) tr.tube(F.P(dx, y - .3, e * hw + dz), F.P(dx, y + H + 1.6, e * hw + dz), .05, .05, steel, 4); for (let h = .4; h < H + 1.6; h += .8) tr.box(F, -.3, .3, y + h, y + h + .05, e * hw - .3, e * hw + .3, steel); } for (const dy of [0, 1.5]) for (const dx of [-.3, .3]) tr.tube(F.P(dx, y + H + dy, -hw), F.P(dx, y + H + dy, hw), .05, .05, steel, 4); for (let z = -hw; z < hw; z += 1.2) tr.tube(F.P(.3, y + H, z), F.P(.3, y + H + 1.5, z + 1.2), .035, .035, steel, 4);
      for (const sd of [1, -1]) bn.quad(F.P(sd * .36, y + H + .05, sd * (hw - .5)), F.P(sd * .36, y + H + .05, -sd * (hw - .5)), F.P(sd * .36, y + H + 1.45, -sd * (hw - .5)), F.P(sd * .36, y + H + 1.45, sd * (hw - .5)), [1, 1, 1], [0, v0, 1, v0, 1, v0 + .5, 0, v0 + .5]); };
    gate(25, 10.2, 5.6, .5); add(g, tr.geo(), plainM, { cast: 1 }); add(g, bn.geo(), bm, { cast: 1 });
    // 바람 넣은 아치: 반타원 관
    const arch = (s, hw, H, r, col, txt, bg, fg) => { const F = k.frameAt(s, 0, 0, 1), y = ground(s, 0) - seen(s) - .1, pts = []; for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20; pts.push(F.P(0, y + Math.sin(a) ** .8 * H, -Math.cos(a) * hw)); }
      const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 56, r, 20), c = new Float32Array(t.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) c.set(col, i); t.setAttribute('color', new THREE.BufferAttribute(c, 3)); add(g, t, plainM, { cast: 1 });
      const [c2, x2] = cv(1024, 128); word(x2, txt, 0, 0, 1024, 128, bg, fg, { k: .72 }); const m = new THREE.MeshLambertMaterial({ map: ctex(c2), side: THREE.DoubleSide }), q = new k.Pile(), w = hw * .62, h0 = y + H - r - 1.7; for (const sd of [1, -1]) q.quad(F.P(sd * .05, h0, sd * w), F.P(sd * .05, h0, -sd * w), F.P(sd * .05, h0 + 1.6, -sd * w), F.P(sd * .05, h0 + 1.6, sd * w), [1, 1, 1]); add(g, q.geo(), m, { cast: 1 }); };
    arch(FIN, 9.6, 11.5, .95, [.33, .055, .045], 'FINISH 결승', '#fff', '#111');
    [[1, [.045, .085, .17], '흙먼지 컵', '#c99f45', '#1c1e22'], [3, [.44, .3, .09], 'NAERIMAK', '#1c1e22', '#c99f45'], [5, [.06, .13, .095], '달려라', '#dcd7cb', '#2c4238']].forEach(([i, c, t, bg, fg]) => arch(LANES[i][0] + 9, 8.6, 8.2, .8, c, t, bg, fg)); }
  tick();
  return { vis: [[g, -1e9, 1e9]] };
}
