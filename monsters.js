// 괴물 몸: a/mon_*.bin(내리막-재료/괴물/sculpt.py가 구움)을 읽어 뼈로 움직이는 몸을 만든다. 자기 앞은 +z, 왼쪽이 +x
import * as THREE from 'three';
const V3 = THREE.Vector3, Q = THREE.Quaternion, E = new THREE.Euler();
const glowT = { value: 0 };
export const tickGlow = t => { glowT.value = t; };
async function read(n) {
  const b = await (await fetch(`a/mon_${n}.bin`)).arrayBuffer(), hl = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))); let o = 4 + hl; const nv = h.v, g = new THREE.BufferGeometry();
  const u = new Uint16Array(b.slice(o, o += nv * 8)), P = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = h.lo[k] + u[i * 4 + k] / 65535 * (h.hi[k] - h.lo[k]);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b.slice(o, o += nv * 4)), 4, true)); g.setAttribute('mc', new THREE.BufferAttribute(new Uint8Array(b.slice(o, o += nv * 4)), 4, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b.slice(o, o += nv * 4)), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b.slice(o, o += nv * 4)), 4, true));
  g.setIndex(new THREE.BufferAttribute(h.w ? new Uint32Array(b.slice(o)) : new Uint16Array(b.slice(o)), 1)); g.computeBoundingSphere(); return { g, bones: h.b, r: g.boundingSphere.radius };
}
// 살갗: 꼭짓점 색 + 세 방향에서 비춘 바위 결, 빛나는 금, 뒤에서 비치는 날개막, 맞으면 하얗게, 죽으면 타들어 간다
function skin(det, rep) {
  const m = new THREE.MeshStandardMaterial({ roughness: .62, metalness: 0, envMapIntensity: .9, side: THREE.DoubleSide }), U = m.userData.u = { det: { value: det }, rep: { value: rep }, gt: glowT, hitK: { value: 0 }, burn: { value: 0 }, sunV: { value: new V3(0, 1, 0) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec4 mc;varying vec4 vC;varying vec3 vR,vRn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=vec4(mc.rgb*mc.rgb,mc.a*2.-1.);vR=position;vRn=normal;');
    s.fragmentShader = `uniform sampler2D det;uniform float rep,gt,hitK,burn;uniform vec3 sunV;varying vec4 vC;varying vec3 vR,vRn;float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float nn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
    ` + s.fragmentShader.replace('#include <map_fragment>', `float web=smoothstep(-.2,-.8,vC.a),glo=max(vC.a,0.);diffuseColor.rgb=vC.rgb*1.15;float bn=1.;if(burn>0.){bn=nn(vR*9./rep)*.65+nn(vR*23./rep)*.35;if(bn<burn*1.08-.04)discard;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 w=pow(abs(normalize(vRn)),vec3(4.));w/=w.x+w.y+w.z;vec3 q=vR*rep;vec2 a=texture2D(det,q.zy).xy-.5,b=texture2D(det,q.xz).xy-.5,c=texture2D(det,q.xy).xy-.5;vec3 d=vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z;normal=normalize(normal+(viewMatrix*vec4(d,0.)).xyz*mix(1.15,.35,web)*(1.-glo));diffuseColor.rgb*=1.+(d.x+d.y+d.z)*.9;}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {float pu=.78+.22*sin(gt*5.+vR.z*4.);totalEmissiveRadiance+=vC.rgb*glo*glo*6.5*pu;float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=vec3(1.,.28,.06)*rim*.16;float bk=max(dot(normalize(vViewPosition),-sunV),0.);totalEmissiveRadiance+=vC.rgb*web*(.25+.9*bk);totalEmissiveRadiance+=vec3(1.6,1.25,.9)*hitK*(.35+rim);if(burn>0.)totalEmissiveRadiance+=vec3(7.,1.7,.25)*smoothstep(.16,.0,bn-(burn*1.08-.04));}`); };
  m.customProgramCacheKey = () => 'mon'; return m;
}
const KIND = { hound: 1.3, wing: 1.6, giant: .62, dragon: .42 };
let LIB = null;
export const loadMonsters = async det => LIB ||= Object.fromEntries(await Promise.all(Object.keys(KIND).map(async k => { const m = await read(k); m.det = det; return [k, m]; })));
export function makeMonster(kind) {
  const L = LIB[kind], B = {}, list = L.bones.map(([n, p, at]) => { const b = new THREE.Bone(); b.name = n; B[n] = b; b.userData.at = new V3(...at); return b; }), g = new THREE.Group();
  L.bones.forEach(([, p], i) => { const b = list[i]; if (p < 0) { b.position.copy(b.userData.at); g.add(b); } else { b.position.copy(b.userData.at).sub(list[p].userData.at); list[p].add(b); } b.userData.rest = b.position.clone(); });
  const mat = skin(L.det, KIND[kind]), m = new THREE.SkinnedMesh(L.g, mat); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; g.add(m); g.updateMatrixWorld(true); m.bind(new THREE.Skeleton(list)); 
  const rot = (n, x = 0, y = 0, z = 0) => { const b = B[n]; if (b) b.quaternion.setFromEuler(E.set(x, y, z)); }, sh = (n, x, y, z) => { const b = B[n]; b.position.copy(b.userData.rest); b.position.x += x; b.position.y += y; b.position.z += z; };
  return { kind, g, B, mesh: m, u: mat.userData.u, rot, sh, r: L.r, pose: (t, o) => POSE[kind]({ rot, sh }, t, o), at: (n, o = new V3()) => B[n].getWorldPosition(o), dispose() { mat.dispose(); m.skeleton.dispose(); } };
}
const S = Math.sin, C = Math.cos, cl = (v, a, b) => v < a ? a : v > b ? b : v;
// 걸음 함수: 다리 하나의 앞뒤 흔들기와 들기
const POSE = {
  // o: run(달리는 세기 0~1), bite(물기 0~1), look(고개 돌리기), hurt(움찔 0~1), dead(쓰러짐 0~1)
  hound({ rot, sh }, t, { run = 1, bite = 0, look = 0, hurt = 0, leap = 0, up = 0 }) {
    const w = t * (run > .3 ? 13 : 2.2), a = run, g = S(w), idle = 1 - a; sh('root', 0, a * .07 * S(w * 1 + .6) - idle * .02 * S(w) - up * .1, 0); rot('root', a * .1 * S(w + 1.2) - leap * .35 + hurt * .2, 0, hurt * .25 * S(t * 40)); rot('hips', -a * .28 * g, 0, 0); rot('chest', a * .16 * g, 0, 0);
    rot('neck', -.1 + a * .1 * S(w + 2) - bite * .25 + idle * .04 * S(w), look * .4, 0); rot('head', .12 - a * .08 * g + bite * .3, look * .5, idle * .06 * S(t * 1.3)); rot('jaw', .16 + bite * .65 + idle * .06 * S(w * 1.4) + hurt * .4, 0, 0);
    for (const [e, k] of [['L', 0], ['R', .5]]) { const p = w + k, f = S(p); rot('fu' + e, a * (-.15 - .85 * f) - leap * 1.1, 0, 0); rot('fl' + e, a * (.55 + .65 * C(p)) * .9 + leap * .5, 0, 0); rot('ff' + e, a * (.2 + .5 * C(p + .8)), 0, 0); const q = w + 2.7 + k, h = S(q); rot('hu' + e, a * (.1 - .85 * h) + leap * .8, 0, 0); rot('hl' + e, a * (.25 - .5 * C(q)) + leap * .3, 0, 0); rot('hf' + e, a * (-.2 + .45 * C(q)), 0, 0); }
    rot('t1', -.15 - a * .25 * g, .3 * S(t * 3.1), 0); rot('t2', -.1 - a * .3 * S(w - .8), .5 * S(t * 3.1 - .8), 0);
  },
  wing({ rot, sh }, t, { flap = 1, dive = 0, bite = 0, look = 0, hurt = 0 }) {
    const w = t * 9.5, f = S(w) * flap * (1 - dive * .85); sh('root', 0, -.16 * f, 0); rot('root', -.25 + dive * .75 + hurt * .5, 0, hurt * .5 * S(t * 31)); rot('chest', .06 * S(w + .6), 0, 0); rot('neck', .15 - dive * .3, look * .4, 0); rot('head', .15 - dive * .35 + bite * -.2, look * .5, 0); rot('jaw', .12 + bite * .7 + hurt * .5, 0, 0);
    for (const [e, k] of [['L', 1], ['R', -1]]) { rot('w1' + e, 0, k * dive * .75, k * (.12 + .62 * f + dive * .25)); rot('w2' + e, 0, k * -dive * 1.0, k * (-.1 + .42 * S(w - .75) * flap * (1 - dive * .85))); rot('w3' + e, 0, k * -dive * .7, k * (.3 * S(w - 1.4) * flap * (1 - dive * .8))); rot('leg' + e, .5 - dive * 1.5 + .1 * S(w), 0, 0); rot('claw' + e, .3 - dive * .6, 0, 0); }
    rot('t1', .12 * S(w - 1) + .1, .25 * S(t * 2.4), 0); rot('t2', .18 * S(w - 1.9), .4 * S(t * 2.4 - .9), 0);
  },
  // thr(던지기 0~1), roar(포효 0~1), walk
  giant({ rot, sh }, t, { walk = 0, thr = 0, roar = 0, look = 0, hurt = 0, slam = 0 }) {
    const w = t * 5, i = S(t * 1.7), a = walk; sh('root', a * .06 * S(w), -.04 + .03 * i + a * .06 * Math.abs(C(w)), 0); rot('root', 0, a * .12 * S(w), a * .05 * S(w)); rot('spine', .06 + .02 * i - roar * .25 + slam * .5 + hurt * .12, look * .25 - thr * .5 * S(thr * 3.14 * 1.4), 0); rot('chest', .05 + .035 * i - roar * .3 + slam * .4, look * .2 - (thr < .55 ? thr * 1.1 : .6 - (thr - .55) * 3.2) * .7, hurt * .1 * S(t * 30)); rot('head', -.05 - roar * .3, look * .45, .05 * S(t * .9)); rot('jaw', .08 + roar * .7 + hurt * .35 + .05 * i, 0, 0);
    const up = thr < .55 ? cl(thr / .4, 0, 1) : 1 - cl((thr - .55) / .15, 0, 1), aft = thr >= .55 ? S(cl((thr - .55) / .45, 0, 1) * 3.14) : 0;
    rot('auR', -.1 - a * .4 * S(w) - up * 2.75 - aft * 1.0 - roar * .5 - slam * 2.2, 0, -.12 - .03 * i - roar * .75 + up * .2); rot('afR', -.35 - up * .85 + aft * .2 - roar * .5, 0, 0); rot('ahR', -.1 - up * .4, 0, 0);
    rot('auL', -.1 + a * .4 * S(w) - up * .5 - roar * .5 - slam * 2.2, 0, .12 + .03 * i + roar * .75 + up * .35); rot('afL', -.35 - up * .5 - roar * .5, 0, 0); rot('ahL', -.1, 0, 0);
    for (const [e, k] of [['L', 1], ['R', -1]]) { const f = S(w) * k * a; rot('tu' + e, -.12 + .5 * f, 0, k * .06); rot('tl' + e, .2 + a * .4 * Math.max(0, C(w) * k), 0, 0); rot('tf' + e, -.08 - .2 * f, 0, k * -.06); }
  },
  // 두목: spit(불덩이 0~1), roar
  dragon({ rot, sh }, t, { spit = 0, roar = 0, look = 0, nod = 0, hurt = 0, fall = 0 }) {
    const w = t * 4.1, f = S(w) * (1 - fall * .7); sh('root', 0, -.45 * f, 0); rot('root', -.38 - roar * .15 + fall * .5, 0, .05 * S(t * .8) + hurt * .05 * S(t * 33) + fall * t); rot('chest', .05 * S(w + .7), 0, 0);
    const back = spit < .5 ? S(spit * 3.14) : 0, fwd = spit >= .5 ? S((spit - .5) * 6.28) : 0; rot('n1', .12 + .06 * S(w - .6) - back * .3 + fwd * .3 - roar * .2 + nod * .3, look * .3, 0); rot('n2', .08 + .06 * S(w - 1.1) - back * .3 + fwd * .3, look * .3, 0); rot('n3', .12 + .05 * S(w - 1.6) + back * .2 + fwd * .1, look * .3, 0); rot('head', .2 + back * .35 - roar * .35 + nod * .3, look * .3, .05 * S(t * 1.1)); rot('jaw', .08 + Math.max(fwd, back * .4, roar) * .6 + hurt * .15, 0, 0);
    for (const [e, k] of [['L', 1], ['R', -1]]) { rot('w1' + e, 0, k * -.08, k * (.14 + .55 * f)); rot('w2' + e, 0, 0, k * (-.08 + .4 * S(w - .75))); rot('w3' + e, 0, 0, k * .32 * S(w - 1.45)); rot('fu' + e, .35 + .08 * S(w), 0, 0); rot('ff' + e, .2, 0, 0); rot('hu' + e, .5 + .08 * S(w - .5), 0, 0); rot('hf' + e, .35, 0, 0); }
    for (let i = 1; i < 5; i++) rot('t' + i, .1 + .1 * S(w - .7 * i), .14 * S(t * 1.5 - .7 * i), 0);
  },
};
