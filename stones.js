// 블렌더로 새긴 바위 열두 개: 0~4 무더기, 5~7 층진 바위, 8~11 벼랑 끝 턱 조각. 가벼운 모형(삼각형 1000개, 멀리는 260개)에 정밀 모형의 면 방향·그늘·모서리 닳음을 구워 입힌다
// 가로 반지름이 1이고 가운데가 원점이다. 만드는 글: 내리막-재료/블렌더/바위.py, 묶기.py
import * as THREE from 'three';
export const ST = { geo: [], lo: [], hi: [], n: null, a: null }; let job;
export const loadStones = an => job ||= (async () => {
  const TL = new THREE.TextureLoader(), tx = async n => { const t = await TL.loadAsync(`a/${n}.webp`); t.anisotropy = Math.min(an, 4); return t; };
  const [buf, n, a] = await Promise.all([fetch('a/stones.bin').then(r => { if (!r.ok) throw new Error('stones.bin ' + r.status); return r.arrayBuffer(); }), tx('stones'), tx('stones_a')]), H = new Uint32Array(buf, 0, 48); let o = 192; ST.n = n; ST.a = a;
  for (let k = 0; k < 24; k++) { const nv = H[k * 2], ni = H[k * 2 + 1], ib = new THREE.InterleavedBuffer(new Float32Array(buf, o, nv * 8), 8), g = new THREE.BufferGeometry(); o += nv * 32;
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('uv', new THREE.InterleavedBufferAttribute(ib, 2, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 5)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nv * 3).fill(1), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, o, ni), 1)); o += ni * 4;
    g.computeBoundingBox(); g.computeBoundingSphere(); (ST.geo[k >> 1] ||= [])[k & 1] = g; if (!(k & 1)) { ST.lo.push(g.boundingBox.min.y); ST.hi.push(g.boundingBox.max.y); } }
})().catch(e => { job = null; throw e; });
// 세 방향 재질(kit.js의 tri)에 구운 그림을 끼운다: 무늬를 입힐 방향도, 눈이 쌓일 자리도 새긴 면을 따른다
export function bakeInto(s) {
  s.uniforms.bN = { value: ST.n }; s.uniforms.bA = { value: ST.a };
  s.vertexShader = 'varying vec3 bX,bY,bZ,bL;varying vec2 bU;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
{mat3 q=mat3(modelMatrix);
#ifdef USE_INSTANCING
q=q*mat3(instanceMatrix);
#endif
bX=q[0]/dot(q[0],q[0]);bY=q[1]/dot(q[1],q[1]);bZ=q[2]/dot(q[2],q[2]);bU=uv;bL=vec3(position.y,0.,0.);}`);
  s.fragmentShader = 'uniform sampler2D bN,bA;varying vec3 bX,bY,bZ,bL;varying vec2 bU;vec3 gNW;\n' + s.fragmentShader.replace(/varying vec3 vW,vNW;/, 'varying vec3 vW,VNW;').replace(/\bvNW\b/g, 'gNW').replace('varying vec3 vW,VNW;', 'varying vec3 vW,vNW;')
    .replace('vec3 B=bw();', 'vec3 bn=texture2D(bN,bU).xyz*2.-1.;gNW=normalize(bX*bn.x+bY*bn.y+bZ*bn.z);vec3 ba=texture2D(bA,bU).rgb;vec3 B=bw();')
    .replace('#include <alphatest_fragment>', 'diffuseColor.rgb*=mix(.30,1.06,ba.r)*(1.+(ba.g-.5)*.85)*mix(.66,1.,smoothstep(-.55,.0,bL.x));\n#include <alphatest_fragment>');
}
