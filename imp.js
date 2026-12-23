// 나무 그림(impostor): Poly Haven 나무 모델(fir_tree_01, jacaranda_tree, tree_small_02)을 여덟 방향에서 찍어 둔 색과 면 방향 그림 (서킷과 같은 그림).
// 판은 늘 카메라를 보고, 카메라가 나무 둘레 어느 쪽에 있는지에 따라 가까운 두 그림을 섞는다. 빛은 장면의 해·하늘빛을 그리기 직전에 읽어 면 방향 그림으로 다시 비춘다
import * as THREE from 'three';
import { AIR, airU } from './look.js';
// trees: 줄마다 판의 너비, 높이, 밑(모델 단위). k: 줄마다 기본 크기 배율
export const IMP = { fir: { NV: 8, trees: [{ w: 7.239, h: 19.304, y0: -.269 }, { w: 6.59, h: 17.573, y0: -1.846 }, { w: 7.265, h: 19.373, y0: -2.52 }], k: [1.05, 1.25, 1.2] },
  leaf: { NV: 8, trees: [{ w: 26.362, h: 26.362, y0: -3.593 }, { w: 5.963, h: 5.963, y0: -.727 }], k: [.85, 2.6] } };
const cache = {};
// list: [{ p: 밑동 자리, ry: 돌림, k: 크기, row: 몇째 나무, c: [r,g,b] 빛깔 }]
export async function impostor(scene, list, kind, an = 8, o = {}) {
  const name = 'imp_' + kind, T = IMP[kind], TL = new THREE.TextureLoader();
  const ld = (n, srgb) => cache[n] ||= TL.loadAsync(`a/${n}.webp`).then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = an; return t; });
  const [cT, nT] = await Promise.all([ld(name, true), ld(name + '_n', false)]);
  const A = new Float32Array(list.length * 9); list.forEach((e, i) => { const row = e.row ?? (i % T.trees.length), c = e.c || [1, 1, 1]; A.set([e.p.x, e.p.y, e.p.z, e.ry || 0, (e.k || 1) * T.k[row], row, c[0], c[1], c[2]], i * 9); });
  const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); b.translate(0, .5, 0); g.index = b.index; g.setAttribute('position', b.attributes.position);
  const ib = new THREE.InstancedInterleavedBuffer(A, 9); g.setAttribute('iPos', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('iD', new THREE.InterleavedBufferAttribute(ib, 3, 3)); g.setAttribute('iT', new THREE.InterleavedBufferAttribute(ib, 3, 6)); g.instanceCount = list.length;
  const fr = T.trees.map(t => new THREE.Vector3(t.w, t.h, t.y0)); while (fr.length < 4) fr.push(new THREE.Vector3());
  const U = { map: { value: cT }, nmap: { value: nT }, fr: { value: fr }, rows: { value: T.trees.length }, NV: { value: T.NV }, leafy: { value: o.leafy ? 1 : 0 },
    sunD: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color() }, skyC: { value: new THREE.Color() }, gndC: { value: new THREE.Color() }, fogC: { value: new THREE.Color() }, fogD: { value: 0 }, airU };
  const m = new THREE.ShaderMaterial({ alphaToCoverage: true, uniforms: U,
    vertexShader: `attribute vec3 iPos,iD,iT;uniform vec3 fr[4];uniform float rows,NV;varying vec2 u0,u1;varying float bl,vZ,vY;varying vec3 vR,vF,vT,vA;
void main(){float row=iD.z,sc=iD.y;vec3 f=fr[int(row+.5)];vec3 tc=cameraPosition-iPos;tc.y=0.;tc=normalize(tc);vec3 r=vec3(tc.z,0.,-tc.x);
vec3 wp=iPos+r*(position.x*f.x*sc)+vec3(0.,(f.z+position.y*f.y)*sc,0.);
float a=atan(tc.x,tc.z)-iD.x;float k=mod(a*NV/6.2831853,NV),k0=floor(k);bl=k-k0;float k1=mod(k0+1.,NV);
vec2 q=vec2(position.x+.5,clamp(position.y,0.,1.));float vv=(rows-1.-row+q.y)/rows;u0=vec2((k0+q.x)/NV,vv);u1=vec2((k1+q.x)/NV,vv);
vA=wp-cameraPosition;vR=r;vF=tc;vT=iT;vY=position.y;vec4 mv=viewMatrix*vec4(wp,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${AIR}uniform sampler2D map,nmap;uniform vec3 sunD,sunC,skyC,gndC,fogC;uniform float fogD,leafy;varying vec2 u0,u1;varying float bl,vZ,vY;varying vec3 vR,vF,vT,vA;
void main(){vec4 c=mix(texture2D(map,u0),texture2D(map,u1),bl);float al=(c.a-.42)/max(fwidth(c.a),1e-4)+.5;if(al<.02)discard;
vec3 n=mix(texture2D(nmap,u0).xyz,texture2D(nmap,u1).xyz,bl)*2.-1.;vec3 N=normalize(vR*n.x+vec3(0.,1.,0.)*n.y+vF*n.z);
vec3 col=c.rgb*vT;float dn=dot(N,sunD);vec3 li=mix(gndC,skyC,N.y*.5+.5)*.9+sunC*(max(dn,0.)*.85+max(-dn,0.)*.12);li*=mix(.7,1.,smoothstep(0.,.35,vY));
col*=li;col=airMix(col,vA,fogC,fogD);gl_FragColor=vec4(col,clamp(al,0.,1.));}` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false;
  // 그리기 직전에 장면의 해·하늘빛·안개를 읽는다 (구간마다 빛이 바뀌어도 따라간다)
  let sun, hemi; mesh.onBeforeRender = () => {
    if (!sun) scene.traverse(q => { if (q.isDirectionalLight && !sun) sun = q; if (q.isHemisphereLight && !hemi) hemi = q; });
    if (sun) { U.sunD.value.copy(sun.position).sub(sun.target.position).normalize(); U.sunC.value.copy(sun.color).multiplyScalar(sun.intensity); }
    if (hemi) { U.skyC.value.copy(hemi.color).multiplyScalar(hemi.intensity); U.gndC.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity); }
    if (scene.fog) { U.fogC.value.copy(scene.fog.color); U.fogD.value = scene.fog.density ?? 0; }
  };
  return mesh;
}
