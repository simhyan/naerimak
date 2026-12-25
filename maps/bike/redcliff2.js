// 아침 절벽: 붉은 절벽과 같은 길을 해 뜰 녘 사진 하늘과 노란 사암으로 꾸민 판. 해 뜰 녘, 붉은 사암 절벽 허리에 난 바위 턱 길. 왼쪽은 솟은 벽(곳곳에 머리 위로 튀어나온 처마 바위), 오른쪽은 안개 낀 골짜기로 뚝 떨어진다. 벽에서 흘러내린 물이 길을 가로질러 낭떠러지로 쏟아진다
import * as THREE from 'three';
import * as K from '../../track.js';
import { v } from '../../kit.js';
import { impostor } from '../../imp.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const VY = -720; // 골짜기 바닥
const OPEN = [[150, 2290]]; // 오른쪽 낭떠러지
const OVH = [[250, 335], [600, 700], [1000, 1070], [1410, 1520], [1890, 1965], [2190, 2235]]; // 머리 위 처마 바위
export const WATER = [[410, 445], [820, 858], [1225, 1262], [1630, 1668], [2105, 2142]]; // 길을 건너는 물
const win = (L, s, e = 7) => { let k = 0; for (const [a, b] of L) k = Math.max(k, ss(a - e, a + e, s) * (1 - ss(b - e, b + e, s))); return k; };
const oR = s => win(OPEN, s), oF = s => win(OPEN, s, 45), ovk = s => win(OVH, s, 9), wk = s => win(WATER, s, 3);
export const def = {
  id: 'redcliff2', L: 2500, finish: 2380, Z: {}, rocks: false,
  turn: [[40, 0], [120, .59], [200, -.71], [290, .51], [380, -.61], [470, .68], [560, -.51], [660, .65], [760, -.71], [860, .51], [950, -.58], [1050, .71], [1150, -.61], [1240, .51], [1330, -.68], [1430, .58], [1530, -.51], [1620, .68], [1720, -.71], [1820, .51], [1920, -.58], [2010, .65], [2110, -.51], [2200, .54], [2290, 0], [9999, 0]],
  grade: [[25, -.03], [60, -.16], [2280, -.15], [2340, -.07], [9999, -.015]],
  wl: [[60, 8], [130, 2.2], [2290, 2.2], [2340, 4], [9999, 5]],
  wr: [[60, 8], [130, 2.2], [2290, 2.2], [2340, 4], [9999, 5]],
  ramps: [{ s: 540, len: 22, h: 4, w: 2, u: 0 }, { s: 960, len: 22, h: 4.4, w: 2, u: 0 }, { s: 1350, len: 22, h: 4.4, w: 2, u: 0 }, { s: 1790, len: 22, h: 4.6, w: 2, u: 0 }, { s: 2270, len: 24, h: 5, w: 2.2, u: 0 }],
  humps: [[370, 8, .7], [1160, 8, .8], [1580, 8, .7], [2030, 8, .8]],
  bump(s, u) { const w = wk(s); return fbm(s * .07, u * .15, 2) * .2 * (1 - w * .6) + fbm(s * .25 + 4, u * .5, 2) * .07 + ss(.8, 2.2, u) * .05 * (1 - w); }, // 오른쪽 가장자리로 갈수록 살짝 높은 바위 턱
  open: s => OPEN.some(([a, b]) => s > a + 3 && s < b - 3),
  wet: s => wk(s) > .5,
  parts: [
    { dust: [.74, .46, .3], da: .4, rate: 40, bob: 1, snd: 1,
      look: { top: C(.3, .38, .5), mid: C(.6, .58, .55), hor: C(1, .82, .56), fog: C(.62, .53, .36), fd: .00036, fh: .0012, fs: .8, glow: .6, hs: C(.7, .64, .6), hg: C(.52, .35, .18), hi: 1.25, sun: C(1, .74, .4), si: 5.4, dir: v(.42, .2, -1), cloud: 0, star: 0, ex: 1.02, env: .7 } }],
  tunnels: [],
  dn: s => oR(s) * .8,
  warm: [20, 300, 430, 650, 840, 1030, 1240, 1460, 1650, 1920, 2120, 2370],
};

// 실사풍: 사암은 세상 높이를 따라 수평으로 겹친 층(층마다 턱이 나오고 들어감), 세로 금과 검은 물때 줄, 턱 위 흙과 이끼.
// 길은 사진 흙에 바퀴 자국과 드러난 바위판, 물은 비치는 얇은 물막, 나무는 실제 나무 모델을 찍은 그림, 하늘은 사진
const NZ = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
`;
// 사암: 꼭짓점 색 r = 그늘(1 밝음), g = 젖음
const sandstone = (T, o = {}) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, envMapIntensity: .45 });
  m.customProgramCacheKey = () => 'sandstone' + (o.far ? 1 : 0);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tC: { value: T.rock_c }, tN: { value: T.rock_n }, uK: { value: o.k || .085 }, uF: { value: o.far ? 1 : 0 } });
    s.vertexShader = 'varying vec3 vW,vNW;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 w4=vec4(transformed,1.);vec3 n3=objectNormal;
      #ifdef USE_INSTANCING
      w4=instanceMatrix*w4;n3=mat3(instanceMatrix)*n3;
      #endif
      vW=(modelMatrix*w4).xyz;vNW=normalize(mat3(modelMatrix)*n3);`);
    s.fragmentShader = 'uniform sampler2D tC,tN;uniform float uK,uF;varying vec3 vW,vNW;\n' + NZ + s.fragmentShader
      .replace('#include <color_fragment>', '')
      .replace('#include <map_fragment>', `vec3 Nw=normalize(vNW);vec3 B=pow(abs(Nw),vec3(4.));B/=B.x+B.y+B.z;
        vec2 pX=vW.zy*uK,pY=vW.xz*uK,pZ=vW.xy*uK;
        float d1=dot(texture2D(tC,pX).rgb*B.x+texture2D(tC,pY).rgb*B.y+texture2D(tC,pZ).rgb*B.z,vec3(.333));
        float d2=dot(texture2D(tC,pX*3.7+.3).rgb*B.x+texture2D(tC,pY*3.7+.3).rgb*B.y+texture2D(tC,pZ*3.7+.3).rgb*B.z,vec3(.333));
        float hw=vW.y+(fb(vW.xz*.011)-.5)*9.+(fb(vW.xz*.045+7.)-.5)*2.2;
        float b1=fb(vec2(hw*.15,1.7)),b2=fb(vec2(hw*.62,5.3)),b3=vn(vec2(hw*2.9,9.1)+vW.xz*.02);
        vec3 col=mix(vec3(.74,.36,.18),vec3(.93,.66,.44),smoothstep(.4,.7,b1));
        col=mix(col,vec3(.5,.22,.12),smoothstep(.5,.74,b2)*.6);
        col=mix(col,vec3(.82,.74,.62),smoothstep(.72,.9,b1)*.35);
        col*=.9+.16*b3;
        float vh=vW.x*.62-vW.z*.78;float st=fb(vec2(vh*.55,vW.y*.022)+3.);
        col*=1.-.48*smoothstep(.5,.8,st)*(1.-B.y)*(1.-uF*.5);
        col*=clamp(1.+(d1-.45)*1.1+(d2-.45)*.6,.45,1.6);
        vec3 wp3=vW*vec3(1.,1.6,1.);float pt=fb(wp3.xy*.35+wp3.zy*.35);float tf=smoothstep(.62,.78,fb(wp3.xz*.9+wp3.y*.7))*(1.-B.y);
        col*=(.82+.36*pt)*(1.-.45*tf);col=mix(col,col*vec3(.78,.8,.9),smoothstep(.55,.75,fb(vW.xz*.05+vW.y*.08))*.5);
        float ln=smoothstep(.06,.0,abs(fract(hw*.9+fb(vW.xz*.09)*.6)-.5)-.44);col*=1.-.22*ln*(1.-B.y);
        float tp=smoothstep(.55,.88,Nw.y);float gv=fb(vW.xz*(uF>.5?.012:.22));
        vec3 veg=mix(vec3(.34,.22,.13),vec3(.1,.15,.055),clamp(smoothstep(.35,.62,gv)+uF*.6,0.,1.));
        col=mix(col,veg*(.75+.5*d2),tp*(uF>.5?.97:.75));
        col*=vColor.r*vec3(1.04,1.,.72);col=mix(col,col*vec3(.4,.36,.34),vColor.g);
        diffuseColor.rgb*=col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.93,.28,vColor.g);')
      .replace('#include <normal_fragment_maps>', `{vec2 a=texture2D(tN,pX).xy*2.-1.,b=texture2D(tN,pY).xy*2.-1.,c=texture2D(tN,pZ).xy*2.-1.;
        a+=(texture2D(tN,pX*3.7+.3).xy*2.-1.)*.7;b+=(texture2D(tN,pY*3.7+.3).xy*2.-1.)*.7;c+=(texture2D(tN,pZ*3.7+.3).xy*2.-1.)*.7;
        vec3 nw=normalize(Nw+(uF>.5?.6:.8)*(vec3(0.,a.y,a.x)*B.x+vec3(b.x,0.,b.y)*B.y+vec3(c.x,c.y,0.)*B.z));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}`);
  }; return m;
};

export async function build(k, scene, tick) {
  await k.need('bush people'); const { T, add, ribbon, Pile, frameAt, people, bushes, card, blob, bill, time, an } = k;
  const G = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); scene.add(g); return g; }); // 3: 늘 보임
  const R = K.rnd(6113), rr = (a, b) => a + (b - a) * R(), L = def.L, F = def.finish, grp = s => s < 850 ? 0 : s < 1700 ? 1 : 2;
  const kav = new Float32Array(L + 2); { const c = []; for (let s = 0; s <= L + 1; s++) c.push(K.curv(s)); for (let s = 0; s <= L + 1; s++) { let a = 0, n = 0; for (let q = -60; q <= 60; q += 4) { a += c[clamp(s + q, 0, L + 1)]; n++; } kav[s] = a / n; } }
  const ext = (s, sd) => { const q = kav[clamp(Math.round(s), 0, L + 1)] * sd; return q > 0 ? clamp(.6 / q, 25, 700) : 700; }, far = (s, sd, A) => { const e = ext(s, sd); return e * Math.tanh(A / e); };
  const TL = new THREE.TextureLoader(), own = [];
  const tex = async (n, lin) => { const t = await TL.loadAsync(`a/${n}.webp`); if (!lin) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; own.push(t); return t; };
  const [dC, dN, rN, tN, skyT] = await Promise.all([tex('dirt2_c'), tex('dirt2_n', 1), tex('ruts_n', 1), tex('tread_n', 1), TL.loadAsync('a/sky_dq.webp')]); own.push(skyT); tick();
  const rockM = sandstone(T), farM = sandstone(T, { far: 1, k: .018 }); rockM.addEventListener('dispose', () => own.forEach(t => t.dispose()));
  // 물 흐르는 자리: 물줄기 가운데에서 얼마나 가까운가
  const wetAt = s => { let w = 0; for (const [a, b] of WATER) { const m = (a + b) / 2; w = Math.max(w, ss(9, 2.5, Math.abs(s - m)) * .9 + ss(a - 6, a, s) * (1 - ss(b, b + 6, s)) * .35); } return w; };

  // ── 왼쪽 벽: 먼 꼭대기 → 벽 꼭대기 → 층층이 턱진 벽 → 처마 → 길가 밑동 ──
  const Ht = s => 16 + 34 * (fbm(s * .004 + 3, .5, 3) * .5 + .5) + 18 * ovk(s);
  const topY = (s, d) => (d >= 150 ? mix(34, 90, (d - 150) / 230) : d >= 50 ? mix(10, 34, (d - 50) / 100) : d >= 14 ? mix(2.5, 10, (d - 14) / 36) : mix(0, 2.5, clamp((d - 4.5) / 9.5, 0, 1))) + Ht(s) + fbm(s * .008, d * .01, 3) * 24 * ss(50, 380, d);
  const crack = s => ss(.62, .86, ns(s * .11, 3.3) * .5 + .5) * 1.1 + ss(.7, .9, ns(s * .37, 8.1) * .5 + .5) * .5;
  const ledge = (s, yw) => { const w = fbm(s * .03, 1.3, 2) * 1.8, a = .5 + .5 * Math.sin(yw / 4.3 * 6.2832 + w), b = .5 + .5 * Math.sin(yw / 10.7 * 6.2832 + 1.3 + w * .7); return -(1.3 * a * a * a + .9 * b * b) - crack(s); };
  const TOPD = [380, 150, 50, 14], NF = 46, NW = 4 + 1 + NF + 5 + 1;
  const wallP = (s, j) => {
    const l = left(s) - .7, g0 = ground(s, l) - base(s), H = Ht(s), o = ovk(s), ov = 2.4 + .5 * fbm(s * .05, 2, 2), wt = wetAt(s);
    if (j < 4) { const d = TOPD[j]; return [l - far(s, -1, d), g0 + topY(s, d), 1, 0, 0]; }
    if (j === 4) return [l - 4.5 - crack(s) * .6, g0 + H, 1, 0, 0];
    if (j < 5 + NF) { const t = (j - 4) / (NF + 1), ye = mix(5.6, 7.6, o), y = mix(H, ye, t), ub = mix(l - 4.5, l - .95, Math.pow(t, .8)), yw = base(s) + g0 + y, e = ledge(s, yw) * ss(H, H - 3, y) * ss(ye - .5, ye + 2.5, y); return [ub + e, g0 + y, clamp(1 + e * .28, .55, 1), wt * ss(H, H * .5, y) * .8 + wt * .2, 0]; }
    const P = [[mix(l - .9, l + ov - .35, o), mix(5.4, 5.9, o)], [mix(l - .75, l + ov, o), mix(4.5, 4.7, o)], [mix(l - .55, l + ov * .45, o), mix(3.5, 4.05, o)], [mix(l - .32, l - 1.1, o), mix(1.9, 3.3, o)], [mix(l - .18, l - 1.15, o), mix(.6, 1.3, o)], [l, -.06]][j - 5 - NF];
    const sh = j - 5 - NF >= 1 && j - 5 - NF <= 4 ? mix(1, .5, o) : j === NW - 1 ? .75 : 1; return [P[0], g0 + P[1], sh, wt, 0];
  };
  ribbon(G[3], rockM, 0, L, 1.5, NW, wallP, { rel: 1, cast: 1 }); tick();

  // ── 길: 사진 흙 + 바퀴 골과 자국, 군데군데 드러난 사암 판. 물 건너는 자리는 젖어 번들거린다 ──
  const trailM = wet => {
    const m = new THREE.MeshStandardMaterial({ map: dC, normalMap: dN, vertexColors: true, roughness: wet ? .3 : .92, metalness: 0, envMapIntensity: wet ? 1.2 : .4 });
    m.customProgramCacheKey = () => 'rctrail' + wet; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tR: { value: rN }, tT: { value: tN }, tK: { value: T.rock_c }, tKN: { value: T.rock_n } });
      s.vertexShader = 'varying vec2 vF;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvF=uv;\n#ifdef USE_MAP\nvMapUv=uv*.33;\n#endif\nvNormalMapUv=uv*.33;');
      s.fragmentShader = 'uniform sampler2D tR,tT,tK,tKN;varying vec2 vF;\n' + NZ + s.fragmentShader.replace('#include <map_fragment>', `vec4 dc=texture2D(map,vMapUv);float dl=dot(texture2D(map,vMapUv*.217+.37).rgb,vec3(.3,.59,.11));
        vec3 rn=texture2D(tR,vF*vec2(.42,.36)).xyz*2.-1.;float rut=clamp(length(rn.xy)*1.6-.12,0.,1.),trk=0.,grv=0.;vec2 trn=vec2(0.);
        for(int i=0;i<3;i++){float fi=float(i);float c=(fi-1.)*.95+sin(vF.y*.041*(1.+fi*.31)+fi*2.4)*.55+sin(vF.y*.13+fi*5.1)*.15;float x=(vF.x-c)/.16;float e=smoothstep(.5,.34,abs(x));vec3 t=texture2D(tT,vec2(x+.5,vF.y*1.32+fi*.37)).xyz*2.-1.;trn+=t.xy*e;trk=max(trk,e*clamp(length(t.xy)*2.2+.35,0.,1.));grv=max(grv,exp(-x*x*.12));}
        float rk=smoothstep(.56,.74,fb(vF*vec2(.33,.09)+3.))*(1.-.75*grv);vec3 kc=texture2D(tK,vF*.21).rgb;float kl=dot(kc,vec3(.333));
        vec3 dirt=dc.rgb*mix(1.,dl/.3,.5)*(1.-.18*rut)*(1.-.16*trk)*(1.-.05*grv);
        vec3 slab=vec3(.86,.5,.3)*(.55+kl*.9);
        diffuseColor.rgb*=mix(dirt,slab,rk);`)
        .replace('#include <normal_fragment_maps>', `vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;vec3 mn2=texture2D(normalMap,vNormalMapUv*.217+.37).xyz*2.-1.;vec3 kn=texture2D(tKN,vF*.21).xyz*2.-1.;
        mapN.xy=mix(mapN.xy*normalScale+mn2.xy*.5+rn.xy*.7+trn*1.2,kn.xy*.9,rk);normal=normalize(tbn*normalize(mapN));`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness-${wet ? '.1*rk' : '.22*trk-.08*rut+.0*rk-.12*rk'};`);
    }; return m;
  };
  const dryM = trailM(0), wetM = trailM(1), NM = 11;
  const CLAY = [1.14, .84, .5];
  const road = wet => (s, j) => { const q = j / (NM - 1), u = mix(left(s) - .7, right(s) + .7, q), m = Math.abs(q - .5) * 2, n = 1 + .1 * fbm(s * .05, u * .3, 2), w = wet ? mix(.55, .8, ss(2, 8, Math.min(...WATER.map(([a, b]) => Math.max(a - s, s - b, 0))))) : 1, e = n * (1 - m * .1) * w; return [u, ground(s, u) - (m > .95 ? .06 : 0) + (wet ? .002 : 0), ...CLAY.map(x => x * e)]; };
  { let a0 = 0; for (const [a, b] of WATER) { ribbon(G[3], dryM, a0, a - 8, .7, NM, road(0)); ribbon(G[3], wetM, a - 8, b + 8, .7, NM, road(1)); a0 = b + 8; } ribbon(G[3], dryM, a0, L, .7, NM, road(0)); }
  tick();

  // ── 오른쪽: 길 끝 바위 턱에서 골짜기로 떨어지는 절벽 ──
  const NR = 26, sideR = (s, j) => {
    const t = j / (NR - 1), o = mix(oR(s), oF(s), ss(.02, .35, t)), r = right(s), g0 = ground(s, r + .7), Dc = Math.max(60, base(s) - VY);
    const h = -Dc * Math.pow(t, 1.35), Ac = -h * .2 + (j ? fbm(s * .05 + 9, h * .03, 4) * Math.min(18, -h * .25) + Math.abs(ns(h * .22, s * .02)) * Math.min(4, -h * .2) : 0) + ss(.8, 1, t) * 420, yc = g0 + h - (j ? .1 : 0);
    const Ab = 300 * t * t + ss(.85, 1, t) * 250, yb = mix(g0 + .4 * ss(0, 2, Ab) - Ab * .1 + fbm(s * .01, Ab * .01, 3) * 8 * ss(4, 50, Ab), VY + 3, ss(.85, 1, t)), A = mix(Ab, Ac, o), y = mix(yb, yc, o);
    return [r + .7 + far(s, 1, A), y, 1 - .35 * ss(0, 300, -h), wetAt(s) * ss(-60, 0, h), 0];
  };
  const big = (g, mat, s0, s1, ds, M, f, len = 240) => {
    const n = Math.ceil((s1 - s0) / ds) + 1, P = new Float32Array(n * M * 3), Cc = new Float32Array(n * M * 3), p = v(0, 0, 0);
    for (let i = 0; i < n; i++) { const s = Math.min(s1, s0 + i * ds); for (let j = 0; j < M; j++) { const r = f(s, j), q = i * M + j; pos(s, r[0], 0, p); P.set([p.x, r[1], p.z], q * 3); Cc.set([r[2], r[3], r[4]], q * 3); } }
    const idx = (a, b) => { const x = []; for (let i = a; i < b; i++) for (let j = 0; j < M - 1; j++) { const q = i * M + j; x.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); } return x; };
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(P, 3)); w.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); w.setIndex(idx(0, n - 1)); w.computeVertexNormals();
    const step = Math.round(len / ds); for (let a = 0; a < n - 1; a += step) { const b = Math.min(n - 1, a + step), q = new THREE.BufferGeometry(), bx = new THREE.Box3(); for (const kk in w.attributes) q.setAttribute(kk, w.attributes[kk]); q.setIndex(idx(a, b)); for (let i = a * M; i < (b + 1) * M; i++) bx.expandByPoint(p.fromArray(P, i * 3)); q.boundingBox = bx; q.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); add(g, q, mat); }
  };
  big(G[3], rockM, 0, L, 2, NR, sideR); tick();
  // 점프대: 흙을 다져 쌓은 둔덕
  for (const r of K.RAMPS) {
    const g = G[grp(r.s)], m = 10; ribbon(g, dryM, r.s - r.len, r.s, .5, m, (s, j) => { const q = j / (m - 1) * 2 - 1, u = r.u + q * r.w, lip = s > r.s - 1.3; return [u * .998, ground(s, u * .996) + .03, ...(lip ? [1.25, 1, .85] : CLAY.map(x => x * 1.05))]; }, { cast: 1 });
    for (const sd of [-1, 1]) ribbon(g, dryM, r.s - r.len, r.s, .5, 5, (s, j) => { const t = K.rampAt(s, r.u); return [r.u + sd * (r.w + (4 - j) / 4 * .5), ground(s, r.u + r.w * sd * 1.3) - .3 + (t + .3) * j / 4, ...CLAY.map(x => x * .85), j * 1.4 * t / 5, s]; }, { cast: 1, flip: sd > 0 });
  }
  tick();

  // ── 물: 비치는 얇은 물막에 흐르는 잔물결. 가장자리와 낭떠러지 끝에만 흰 거품 ──
  const film = new THREE.MeshStandardMaterial({ color: C(.16, .09, .055), transparent: true, depthWrite: false, roughness: .04, metalness: 0, envMapIntensity: 1.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexColors: true });
  film.customProgramCacheKey = () => 'rcfilm'; film.onBeforeCompile = s => {
    s.uniforms.t = time; s.vertexShader = 'varying vec2 vQ;varying vec3 vWp;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvQ=uv;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = 'uniform float t;varying vec2 vQ;varying vec3 vWp;\n' + NZ + 'float wv(vec2 p){return fb(p*vec2(1.3,2.4)-vec2(t*2.2,0.))*.65+vn(p*vec2(4.,7.)-vec2(t*3.6,0.))*.35;}\n' + s.fragmentShader
      .replace('#include <color_fragment>', `float e=vColor.r,sp=vColor.g;float h0=wv(vQ),hx=wv(vQ+vec2(.03,0.)),hy=wv(vQ+vec2(0.,.03));
        float fm=smoothstep(.7,.85,wv(vQ*vec2(.6,3.)+5.))*sp*.8+(1.-e)*.35;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.84,.78),fm*.8);diffuseColor.a=mix(.55,.95,fm)*min(1.,e*4.);`)
      .replace('#include <normal_fragment_maps>', `{vec3 dpx=dFdx(vWp),dpy=dFdy(vWp);vec2 dqx=dFdx(vQ),dqy=dFdy(vQ);float det=dqx.x*dqy.y-dqx.y*dqy.x;vec3 Tu=normalize((dpx*dqy.y-dpy*dqx.y)*sign(det)),Tv=normalize((dpy*dqx.x-dpx*dqy.x)*sign(det));
        vec3 gw=(Tu*(hx-h0)+Tv*(hy-h0))/.03*.05;normal=normalize(normal-(viewMatrix*vec4(gw,0.)).xyz);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.5,fm);');
  };
  const fall = new THREE.MeshStandardMaterial({ color: C(.9, .88, .84), transparent: true, depthWrite: false, roughness: .35, metalness: 0, side: THREE.DoubleSide, vertexColors: true });
  fall.customProgramCacheKey = () => 'rcfall'; fall.onBeforeCompile = s => {
    s.uniforms.t = time; s.vertexShader = 'varying vec2 vQ;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvQ=uv;');
    s.fragmentShader = 'uniform float t;varying vec2 vQ;\n' + NZ + s.fragmentShader.replace('#include <color_fragment>', `float f=fb(vec2(vQ.x*.35-t*1.9,vQ.y*6.))*.7+vn(vec2(vQ.x*1.2-t*3.,vQ.y*19.))*.3;f=smoothstep(.38,.75,f);
        diffuseColor.rgb*=mix(.72,1.,f);diffuseColor.a=f*.85*vColor.r;`);
  };
  const spray = [];
  for (const [a, b] of WATER) {
    const g = G[grp(a)], s0 = a - 2, s1 = b + 2, M = 12, edge = s => Math.min(1, ss(s0, s0 + 5, s) * ss(s1, s1 - 5, s));
    ribbon(g, film, s0, s1, .6, M, (s, j) => { const q = j / (M - 1), u = mix(left(s) - .9, right(s) + .95, q); return [u, ground(s, u) + .03 + (q > .92 ? -.06 : 0), edge(s), ss(.75, 1, q), 0, u, s]; }, { rec: 1 });
    ribbon(g, fall, s0 + 3, s1 - 3, .7, M, (s, j) => { const q = j / (M - 1), r = right(s) + .95, d = q * q * 80, u = r + .5 * q + d * .09; return [u, ground(s, r) - d, edge(s) * (1 - q * .5), 0, 0, d * .5 + q * 3, s]; }, { rec: 0 });
    const sm = (a + b) / 2, l = left(sm) - .7, gh = Ht(sm);
    ribbon(g, fall, sm - 3, sm + 3, .5, 10, (s, j) => { const q = j / 9, y = mix(gh * .95, .05, q), u = l - 4.2 * (1 - q) - .5 * q + .25; return [u, ground(s, l) + y, Math.min(1, ss(sm - 3, sm - 1.6, s) * ss(sm + 3, sm + 1.6, s)) * .8, 0, 0, q * gh * .5, s]; }, { rec: 0 });
    for (let i = 0; i < 10; i++) { const s = rr(a, b); spray.push([pos(s, right(s) + rr(1.5, 5)).setY(ground(s, right(s)) - rr(6, 50)), rr(3, 9), .2]); }
    for (let i = 0; i < 3; i++) spray.push([pos(sm, l - .3).setY(ground(sm, l) + rr(.2, .8)), rr(.8, 1.4), .22]);
  }
  bill(G[3], spray, 0, [1, .98, .95]);
  tick();

  // ── 나무: 벽 위 숲(실제 나무 모델 그림). 벽 틈 풀포기 ──
  const fir = [], leaf = [], TR = [.82, .9, .78];
  for (let i = 0; i < 3400; i++) {
    const s = rr(-40, L + 40), d = R() < .55 ? rr(5, 22) : rr(22, 140), l = left(clamp(s, 0, L)) - .7, u = l - far(clamp(s, 0, L), -1, d), y = ground(clamp(s, 0, L), l) + topY(clamp(s, 0, L), d) - .3;
    const e = { p: pos(clamp(s, 0, L), u).setY(y), ry: rr(0, 6.28), k: rr(.75, 1.35) * (d < 8 ? .8 : 1), c: TR.map(x => x * rr(.8, 1.12)) };
    if (R() < .72) { e.row = R() * 3 | 0; fir.push(e); } else { e.row = R() < .5 ? 0 : 1; e.k *= e.row ? 1 : .55; leaf.push(e); }
  }
  const grass = [[], [], []], bushM = card(T.bush);
  for (let i = 0; i < 1400; i++) { const s = rr(0, F + 60), l = left(s) - .7, h = rr(1, Ht(s) * .8); if (ovk(s) > .3 && h < 8) continue; const yw = ground(s, l) + h, u = l - 1 - h * .06 + ledge(s, yw) * .5 - rr(.1, .6), q = rr(.5, 1.4); grass[grp(s)].push({ s, p: pos(s, u).setY(yw + q * .2), ry: rr(0, 6), k: q, q: 3, c: [.5, .52, .32].map(x => x * rr(.7, 1)) }); }
  grass.forEach((l, i) => l.length && bushes(G[i], l, bushM));
  // 길가 돌: 왼쪽 벽 밑동에 떨어진 사암 조각
  const stones = blob(3, .4, 13), st = [[], [], []];
  for (let i = 0; i < 420; i++) { const s = rr(10, F + 40); if (wetAt(s) > .3) continue; const q = R() < .85 ? rr(.12, .45) : rr(.5, 1.1), u = left(s) - rr(.3, 1.1); st[grp(s)].push({ s, p: pos(s, u).setY(ground(s, u) + q * .05), ry: rr(0, 6), rx: rr(-.4, .4), k: q, sy: q * rr(.45, .75) }); }
  st.forEach((l, i) => { if (!l.length) return; const m = k.inst(G[i], stones, rockM, l.length, (dd, j) => { const e = l[j]; dd.position.copy(e.p); dd.rotation.set(e.rx, e.ry, 0); dd.scale.set(e.k, e.sy, e.k); return [.85, 0, 0]; }, { cast: 1, rec: 1 }); m.frustumCulled = true; m.computeBoundingSphere(); });
  // 길 양쪽에 흩어진 잔돌과 마른 풀
  const ledgeM = k.tri({ c: k.T.rock_c, n: k.T.rock_n, k: .3, bump: 1.3, hue: .5 });
  [[4, 850], [850, 1700], [1700, L - 4]].forEach(([a, b], i) => k.verge(G[i], a, b, { mat: rockM, lm: ledgeM, lc: [1.25, .82, .5], c: [.95, 0, 0], gc: [1.35, 1.12, .7], q: [3, 3, 1], k: .4, L: s => left(s) - .35, R: s => right(s) + .3, '-1': { n: 4, kx: .24, g: 1.2, w: .6 }, 1: { n: 3, kx: .2, g: 1.6, w: .6, cut: s => oR(s) > .3 }, skip: s => wetAt(s) > .1 || K.rampAt(s, 0) > .05 }));
  tick();

  // ── 문과 관중 ──
  const gate = (s, wd) => { const p = new Pile(), Fr = frameAt(s, 0, 0, 1), y = ground(s, 0) - base(s), DD = [.06, .055, .055], BAND = [.05, .2, .42]; for (const e of [-1, 1]) p.box(Fr, -.35, .35, y - 1.5, y + 4.6, e * wd - .35, e * wd + .35, DD); p.box(Fr, -.4, .4, y + 4.1, y + 5.2, -wd - .4, wd + .4, BAND); const n = Math.round(wd * 3.6); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const z = -wd + .5 + i * (2 * wd - 1) / n, c = (i + j) % 2 ? [.78, .76, .72] : [.03, .03, .03]; p.box(Fr, -.43, .43, y + 4.15 + j * .5, y + 4.65 + j * .5, z, z + (2 * wd - 1) / n, c); } return p.geo(); };
  const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }); add(G[0], gate(16, 8.8), gm, { cast: 1 }); add(G[2], gate(F, 5.6), gm, { cast: 1 });
  const crowd = [], fan = (s0, s1, n) => { for (let i = 0; i < n; i++) { const s = rr(s0, s1), e = R() < .5 ? -1 : 1, A = rr(1.2, 5), u = e < 0 ? left(s) - .7 - A : right(s) + .7 + A, y = ground(s, e < 0 ? left(s) : right(s)) + (e < 0 ? .6 : -.2) * A * .3; crowd.push({ s, p: pos(s, u).setY(y + 1.2), ry: -K.head(s) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); } };
  fan(4, 40, 40); const c0 = crowd.splice(0); fan(F - 60, F + 30, 70); people(G[0], c0, card(T.people)); people(G[2], crowd, card(T.people));
  tick();

  // ── 멀리: 안개 낀 골짜기, 맞은편 층층 절벽과 꼭대기 숲 ──
  const fh = farLand(k, G[3], farM);
  { const M = pos(1250, 0); for (let i = 0; i < 9000; i++) { const x = M.x + rr(-4200, 4200), z = M.z + rr(-4200, 4200), q = fh(x, z); if (!q || q.wall > .15 || q.A < 120) continue; const e = { p: v(x, q.y - .5, z), ry: rr(0, 6.28), k: rr(1.4, 2.4), c: [.7, .78, .66].map(x => x * rr(.85, 1.1)) }; if (R() < .8) { e.row = R() * 3 | 0; fir.push(e); } else { e.row = 0; e.k *= .6; leaf.push(e); } } }
  const [fM, lM] = await Promise.all([impostor(scene, fir, 'fir', an), impostor(scene, leaf, 'leaf', an)]); G[3].add(fM, lM); tick();
  const mist = []; for (let i = 0; i < 60; i++) { const s = rr(0, L), p = pos(s, right(s) + rr(60, 1100)); mist.push([p.setY(base(s) - rr(40, 300)), rr(130, 320), .17]); } bill(G[3], mist, 0, [1, .93, .86]);
  // ── 하늘: 해 뜰 녘 실제 하늘 사진(Poly Haven drackenstein_quarry). 해가 def의 해 방향에 오게 돌린다 ──
  { skyT.colorSpace = THREE.NoColorSpace; skyT.generateMipmaps = false; skyT.minFilter = THREE.LinearFilter; skyT.wrapS = THREE.RepeatWrapping; skyT.needsUpdate = true;
    const d = def.parts[0].look.dir, ry = (.599 - .5) * 6.2832 - Math.atan2(d.z, d.x), M = pos(1250, 0);
    const m = new THREE.Mesh(new THREE.SphereGeometry(4600, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { sky: { value: skyT }, ry: { value: ry }, sd: { value: d.clone().normalize() } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',
      fragmentShader: `uniform sampler2D sky;uniform float ry;uniform vec3 sd;varying vec3 p;vec3 lin(vec3 y){return mix(y/12.92,pow((y+.055)/1.055,vec3(2.4)),step(.04045,y));}
void main(){vec3 d=normalize(p);float u=(atan(d.z,d.x)+ry)*.1591549+.5,q=asin(clamp(d.y,-1.,1.))*.3183099+.5;vec3 c=lin(texture2D(sky,vec2(u,max(q,.505))).rgb)*1.25;float g=max(dot(d,sd),0.);c+=vec3(1.,.78,.5)*(pow(g,1400.)*9.+pow(g,60.)*.35);gl_FragColor=vec4(c,1.);}` }));
    m.position.set(M.x, 0, M.z); m.updateMatrix(); m.matrixAutoUpdate = false; m.renderOrder = 91; m.frustumCulled = false; G[3].add(m); }
  return { vis: [[G[0], -1e9, 1000], [G[1], 700, 1850], [G[2], 1550, 1e9], [G[3], -1e9, 1e9]] };
}

// 맞은편: 층층이 깎인 사암 절벽, 평평한 꼭대기는 숲, 바닥은 안개. 높이 함수를 돌려줘 나무를 심는다
function farLand(k, g, mat) {
  const { add } = k, M = pos(1250, 0), pts = []; for (let s = 0; s <= K.L; s += 40) pts.push(pos(s, 0));
  const fh = (x, z) => { let d = 1e9; for (const p of pts) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); d = Math.sqrt(d); if (d < 650) return null;
    const r = fbm(x * .0007, z * .0007, 4) * .5 + .5 + fbm(x * .003 + 5, z * .003, 2) * .1, t = clamp(r * 1.5 - .2, 0, 1) * 3, f = Math.floor(t), fr = t - f, step = (f + ss(.55, .75, fr)) / 3;
    const A = 900 * ss(700, 2000, d); return { y: VY + fbm(x * .004, z * .004, 3) * 14 + A * step + fbm(x * .02, z * .02, 2) * 6 * ss(.2, .5, A / 900), A: A * step, wall: ss(.5, .58, fr) * (1 - ss(.72, .8, fr)) * ss(.05, .2, A / 900) }; };
  const S = 10000, n = 300, q = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), a = q.attributes.position, col = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) { const x = a.getX(i) + M.x, z = a.getZ(i) + M.z, h = fh(x, z); a.setY(i, h ? h.y : VY - 20); col.set([.9 + fbm(x * .005 + 3, z * .005, 3) * .3, 0, 0], i * 3); }
  a.needsUpdate = true; q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.computeVertexNormals(); const m = add(g, q, mat, { rec: false }); m.position.set(M.x, 0, M.z); m.updateMatrix();
  return fh;
}
