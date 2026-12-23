// 세상을 만드는 연장: 재질, 길을 따라 이어 붙인 띠, 상자 쌓기, 등불 굽기
import * as THREE from 'three';
import * as K from './track.js';
const { mix, ss, clamp, ns, fbm, pos, dirF, dirR, left, right } = K;
const V3 = THREE.Vector3; export const v = (x, y, z) => new V3(x, y, z), UP = v(0, 1, 0);
export const fogU = { c: { value: new THREE.Color() }, d: { value: .001 } };

export async function makeKit(renderer, tick) {
  const TL = new THREE.TextureLoader(), an = Math.min(16, renderer.capabilities.getMaxAnisotropy()), T = {}, time = { value: 0 };
  const names = 'snow_n cobble_c cobble_n rock_c rock_n sand_c sand_n stucco_n plaster_c jungle_c jungle_n fall alps_c alps_n puff bush crowd leaf0 leaf2'.split(' ');
  await Promise.all(names.map(async n => { const t = T[n] = await TL.loadAsync(`a/${n}.webp`); if (!/_n$/.test(n)) t.colorSpace = THREE.SRGBColorSpace; if (!/puff|bush|crowd|leaf/.test(n)) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; tick(); }));
  const add = (g, geo, mat, o = {}) => { const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.receiveShadow = o.rec ?? true; m.castShadow = !!o.cast; g.add(m); return m; };

  // 세 방향에서 입히는 재질. night면 등불 빛을 꼭짓점에 미리 구워 쓴다
  const tri = ({ c, n, k = .25, ky = k, bump = 1, night = 0, rough = .9, hue = 1, side }) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0, side: side || THREE.FrontSide, envMapIntensity: night ? .4 : .6 });
    m.customProgramCacheKey = () => 'tri' + night; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tC: { value: c }, tN: { value: n }, uK: { value: new THREE.Vector4(k, ky, bump, hue) } });
      s.vertexShader = (night ? 'attribute vec3 lm;varying vec3 vLm;' : '') + 'varying vec3 vW,vNW;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 w4=vec4(transformed,1.);vec3 n3=objectNormal;
        #ifdef USE_INSTANCING
        w4=instanceMatrix*w4;n3=mat3(instanceMatrix)*n3;
        #endif
        vW=(modelMatrix*w4).xyz;vNW=normalize(mat3(modelMatrix)*n3);${night ? 'vLm=lm;' : ''}`);
      s.fragmentShader = (night ? 'varying vec3 vLm;' : '') + 'uniform sampler2D tC,tN;uniform vec4 uK;varying vec3 vW,vNW;vec3 bw(){vec3 b=pow(abs(normalize(vNW)),vec3(5.));return b/(b.x+b.y+b.z);}\n' + s.fragmentShader.replace('#include <map_fragment>', `vec3 B=bw();vec2 pX=vW.zy*uK.xy,pY=vW.xz*uK.x,pZ=vW.xy*uK.xy;
        vec3 tc=texture2D(tC,pX).rgb*B.x+texture2D(tC,pY).rgb*B.y+texture2D(tC,pZ).rgb*B.z;
        vec2 pG=B.x>B.y&&B.x>B.z?pX:B.z>B.y?pZ:pY;vec3 tf=texture2D(tC,pG*.23+.37).rgb;
        diffuseColor.rgb*=mix(tc,tc*tf*2.6,.55*uK.w);
        vec3 gN=texture2D(tN,pG*.17+.61).xyz*2.-1.;float gL=dot(texture2D(tC,pG*.071+.13).rgb,vec3(.333));diffuseColor.rgb*=mix(1.,clamp(gL*1.55+gN.y*.45,.55,1.35),.55*step(.3,uK.w));`).replace('#include <normal_fragment_maps>', `vec3 nw=normalize(vNW);{vec2 a=texture2D(tN,pX).xy*2.-1.,b=texture2D(tN,pY).xy*2.-1.,c=texture2D(tN,pZ).xy*2.-1.;
        nw=normalize(nw+uK.z*(vec3(0.,a.y,a.x)*B.x+vec3(b.x,0.,b.y)*B.y+vec3(c.x,c.y,0.)*B.z));nw=normalize(nw+step(.3,uK.w)*.55*(B.x>B.y&&B.x>B.z?vec3(0.,gN.y,gN.x):B.z>B.y?vec3(gN.xy,0.):vec3(gN.x,0.,gN.y)));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (night ? 'reflectedLight.directDiffuse*=0.;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vLm*(.55+.45*dot(nw,normalize(vNW)));' : ''));
    }; return m;
  };
  // 넓게 늘려 바른 무늬 위에 촘촘한 잔무늬를 한 겹 더(가까이 봐도 뭉개지지 않게)
  const fine = (m, c, n, k, a = .45) => { m.customProgramCacheKey = () => 'fine' + k; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { fC: { value: c }, fN: { value: n }, fK: { value: k }, fA: { value: a } });
    s.fragmentShader = 'uniform sampler2D fC,fN;uniform float fK,fA;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 fc=texture2D(fC,vMapUv*fK).rgb;diffuseColor.rgb*=mix(vec3(1.),fc/max(dot(fc,vec3(.333)),.05)*(.55+.9*dot(fc,vec3(.333))),fA);`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 fn=texture2D(fN,vMapUv*fK).xyz*2.-1.;normal=normalize(normal+tbn*vec3(fn.xy*.8,0.));}`);
  }; return m; };
  // 바닥: 가로 u, 세로 s로 펴 바른다
  const flat = ({ c, n, rep, bump = 1, night = 0, rough = .9, wet = 0, env = .6 }) => {
    const m = new THREE.MeshStandardMaterial({ map: c || null, normalMap: n, roughness: rough, vertexColors: true, normalScale: new THREE.Vector2(bump, bump), envMapIntensity: env });
    m.customProgramCacheKey = () => 'flat' + night + wet; m.onBeforeCompile = s => {
      s.uniforms.uR = { value: rep }; s.vertexShader = 'uniform vec2 uR;' + (night ? 'attribute vec3 lm;varying vec3 vLm;' : '') + 'varying vec2 vF;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvF=uv;\n#ifdef USE_MAP\nvMapUv=uv*uR;\n#endif\nvNormalMapUv=uv*uR;').replace('#include <project_vertex>', '#include <project_vertex>\n' + (night ? 'vLm=lm;' : ''));
      s.fragmentShader = (night ? 'varying vec3 vLm;' : '') + 'varying vec2 vF;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', wet ? 'float pud=smoothstep(.45,.8,sin(vF.x*1.7+sin(vF.y*.31)*2.)*.5+.5+sin(vF.y*.47+vF.x)*.22);float roughnessFactor=mix(.46,.22,pud);' : 'float roughnessFactor=roughness;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (night ? 'reflectedLight.directDiffuse*=0.;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vLm;' : ''));
    }; return m;
  };
  const card = (map, o = {}) => new THREE.MeshLambertMaterial({ map, alphaTest: .45, side: THREE.DoubleSide, vertexColors: true, ...o });

  const lamps = [], moon = v(.35, .62, .7).normalize();
  const bake = g => {
    const P = g.attributes.position, N = g.attributes.normal, o = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), m = Math.max(0, nx * moon.x + ny * moon.y + nz * moon.z); let r = .010 + m * .018, e = .017 + m * .035, b = .03 + m * .085;
      for (const l of lamps) { const dx = l.p.x - x, dz = l.p.z - z, h2 = dx * dx + dz * dz; if (h2 > 900) continue; const dy = l.p.y - y, d2 = h2 + dy * dy; if (d2 > 900) continue; const c = Math.max(0, (nx * dx + ny * dy + nz * dz) / (Math.sqrt(d2) + .01) * .8 + .2), q = l.k * 1.15 * c / (1 + d2 * .17) * (1 - d2 / 900); r += q * l.c[0]; e += q * l.c[1]; b += q * l.c[2]; }
      o[i * 3] = r; o[i * 3 + 1] = e; o[i * 3 + 2] = b;
    }
    g.setAttribute('lm', new THREE.BufferAttribute(o, 3));
  };

  // 길을 따라가며 자른 단면을 이어 붙인다. f(s,j) → [u, 높이, r, g, b]. u가 커지는 쪽으로 j를 세면 앞면이 위를 본다
  function ribbon(g, mat, s0, s1, ds, M, f, o = {}) {
    const n = Math.ceil((s1 - s0) / ds) + 1, P = new Float32Array(n * M * 3), C = new Float32Array(n * M * 3), U = new Float32Array(n * M * 2), p = v(0, 0, 0);
    for (let i = 0; i < n; i++) { const s = Math.min(s1, s0 + i * ds); for (let j = 0; j < M; j++) { const r = f(s, j, i), q = i * M + j; pos(s, r[0], 0, p); P.set([p.x, o.rel ? p.y + r[1] : r[1], p.z], q * 3); C.set([r[2], r[3], r[4]], q * 3); U.set(r.length > 5 ? [r[5], r[6]] : [r[0], s], q * 2); } }
    const idx = (a, b) => { const x = []; for (let i = a; i < b; i++) for (let j = 0; j < M - 1; j++) { const q = i * M + j; if (o.flip) x.push(q, q + M, q + 1, q + 1, q + M, q + M + 1); else x.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); } return x; };
    const whole = new THREE.BufferGeometry(); whole.setAttribute('position', new THREE.BufferAttribute(P, 3)); whole.setAttribute('color', new THREE.BufferAttribute(C, 3)); whole.setAttribute('uv', new THREE.BufferAttribute(U, 2)); whole.setIndex(idx(0, n - 1)); whole.computeVertexNormals(); if (o.night) bake(whole);
    const step = Math.max(4, Math.round(90 / ds)); for (let a = 0; a < n - 1; a += step) { const b = Math.min(n - 1, a + step), q = new THREE.BufferGeometry(), bx = new THREE.Box3(); for (const k in whole.attributes) q.setAttribute(k, whole.attributes[k]); q.setIndex(idx(a, b)); for (let i = a * M; i < (b + 1) * M; i++) bx.expandByPoint(p.fromArray(P, i * 3)); q.boundingBox = bx; q.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); add(g, q, mat, o); }
  }
  class Pile {
    constructor() { this.p = []; this.n = []; this.c = []; this.t = []; }
    quad(a, b, c, d, col, uv = [0, 0, 1, 0, 1, 1, 0, 1]) { const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); for (const [q, i] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]]) { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.c.push(col[0], col[1], col[2]); this.t.push(uv[i * 2], uv[i * 2 + 1]); } }
    box(F, x0, x1, y0, y1, z0, z1, col) { const P = F.P, a = P(x0, y0, z1), b = P(x1, y0, z1), c = P(x1, y1, z1), d = P(x0, y1, z1), e = P(x0, y0, z0), f = P(x1, y0, z0), g = P(x1, y1, z0), h = P(x0, y1, z0); this.quad(a, b, c, d, col); this.quad(f, e, h, g, col); this.quad(b, f, g, c, col); this.quad(e, a, d, h, col); this.quad(d, c, g, h, col); this.quad(e, f, b, a, col); }
    tube(a, b, r, r2, col, k = 7) { const d = b.clone().sub(a).normalize(), x = v(1, 0, .3).cross(d).normalize(), y = d.clone().cross(x), P = (c, r, i) => c.clone().addScaledVector(x, Math.cos(i / k * 6.2832) * r).addScaledVector(y, Math.sin(i / k * 6.2832) * r); for (let i = 0; i < k; i++) this.quad(P(a, r, i), P(a, r, i + 1), P(b, r2, i + 1), P(b, r2, i), col); }
    geo(night) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); if (night) bake(g); return g; }
  }
  // 길을 바라보고 선 자리: x는 보는 사람의 오른쪽, z는 길 쪽
  const frameAt = (s, u, h, out) => { const O = pos(s, u, h), t = dirF(s).multiplyScalar(-out), r = dirR(s).multiplyScalar(out); return { O, P: (x, y, z) => O.clone().addScaledVector(t, x).addScaledVector(UP, y).addScaledVector(r, -z) }; };
  const inst = (g, geo, mat, n, f, o = {}) => { const m = new THREE.InstancedMesh(geo, mat, n), d = new THREE.Object3D(), c0 = new THREE.Color(); d.rotation.order = 'YXZ'; for (let i = 0; i < n; i++) { const c = f(d, i); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (c) m.setColorAt(i, c0.setRGB(c[0], c[1], c[2])); } m.castShadow = !!o.cast; m.receiveShadow = !!o.rec; m.frustumCulled = false; g.add(m); return m; };
  const along = (g, geo, mat, list, o = {}) => { const by = {}; for (const e of list) (by[e.s / 90 | 0] ||= []).push(e); for (const k in by) { const a = by[k], m = inst(g, geo, mat, a.length, (d, i) => { const e = a[i]; d.position.copy(e.p); d.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0); d.scale.set(e.sx || e.k || 1, e.sy || e.k || 1, e.sz || e.k || 1); return e.c; }, o); m.frustumCulled = true; m.computeBoundingSphere(); } };
  const sprites = (g, list, mat, f) => { const by = {}; for (const e of list) (by[e.s / 90 | 0] ||= []).push(e); for (const k in by) { const A = { position: [], uv: [], normal: [], color: [] }; for (const e of by[k]) f(e, (p, u, n, c) => { A.position.push(...p); A.uv.push(...u); A.normal.push(...n); A.color.push(...c); }); const q = new THREE.BufferGeometry(); for (const n in A) q.setAttribute(n, new THREE.Float32BufferAttribute(A[n], n === 'uv' ? 2 : 3)); add(g, q, mat, { rec: false }); } };
  const SIX = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
  const people = (g, l, mat) => sprites(g, l, mat, (e, put) => { const w = .44 * e.k, h = .7 * e.k, c = Math.cos(e.ry), s = Math.sin(e.ry), x = e.i % 8, y = e.i / 8 | 0; for (const [a, b] of SIX) put([e.p.x + a * w * c, e.p.y + b * h, e.p.z - a * w * s], [(x + .5 + a * .48) / 8, 1 - (y + .5 - b * .48) / 2], [0, .6, .8], e.c || [1, 1, 1]); });
  const bushes = (g, l, mat) => sprites(g, l, mat, (e, put) => { for (const t of [0, 1.57]) { const c = Math.cos(e.ry + t) * e.k * .5, s = Math.sin(e.ry + t) * e.k * .5; for (const [a, b] of SIX) put([e.p.x + a * c, e.p.y + b * e.k * .5, e.p.z + a * s], [(e.q + .5 + a * .48) / 4, .5 + b * .49], [a * c * .5, .9, a * s * .5], e.c); } });
  const blob = (d, amp, sd) => { const g = new THREE.IcosahedronGeometry(1, d), a = g.attributes.position, nn = g.attributes.normal, p = v(0, 0, 0), q = v(0, 0, 0), t = v(0, 0, 0); const f = p => { const k = 1 + amp * fbm(p.x * 1.3 + sd, p.y * 1.3 + p.z * 1.7, 3) * 1.6 - amp * .6 * Math.max(0, ns(p.x * 2.2 + sd * 3, p.z * 2.2 + p.y)); return p.clone().multiplyScalar(k); };
    for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).normalize(); const e = .06, x = (Math.abs(p.y) > .999 ? v(1, 0, 0) : v(p.z, p.x * .3, -p.x)).cross(p).normalize(), y = p.clone().cross(x), o = f(p); q.copy(f(p.clone().addScaledVector(x, e).normalize())).sub(o); t.copy(f(p.clone().addScaledVector(y, e).normalize())).sub(o); q.cross(t).normalize(); a.setXYZ(i, o.x, o.y, o.z); nn.setXYZ(i, q.x, q.y, q.z); } g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(a.count * 3).fill(1), 3)); return g; };
  // 물안개와 등불 번짐: 늘 나를 보는 네모
  const bill = (g, list, glow, col) => { const q = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); q.index = p.index; q.setAttribute('position', p.attributes.position); q.setAttribute('uv', p.attributes.uv); q.setAttribute('o', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(([p, k]) => [p.x, p.y, p.z, k])), 4)); q.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(list.map(e => e[2] ?? 1)), 1)); q.instanceCount = list.length;
    const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { m: { value: T.puff }, t: time, c: { value: new THREE.Color(...col) } },
      vertexShader: `attribute vec4 o;attribute float a;varying vec2 u;varying float al;uniform float t;void main(){u=uv-.5;vec4 p=modelViewMatrix*vec4(o.xyz${glow ? '' : '+vec3(sin(t*.3+o.x),sin(t*.21+o.z)*.6,cos(t*.27+o.y))*o.w*.18'},1.);float d=-p.z;float r=${glow ? '0.' : 't*.07*(fract(o.x)-.5)+o.y'};vec2 q=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy;p.xy+=q*o.w*${glow ? '2.6' : '2.'};al=a*${glow ? 'smoothstep(.5,3.,d)' : 'smoothstep(o.w*.25,o.w*1.1,d)'};gl_Position=projectionMatrix*p;${glow ? 'gl_Position.z-=.0004*gl_Position.w;' : ''}}`,
      fragmentShader: `uniform sampler2D m;uniform vec3 c;varying vec2 u;varying float al;void main(){${glow ? 'float f=max(0.,1.-length(u)*2.);gl_FragColor=vec4(c*(f*f*f*.85+pow(f,14.)*1.5)*al,1.);' : 'float f=texture2D(m,u+.5).a;gl_FragColor=vec4(c,f*al);'}}` })); m.frustumCulled = false; m.renderOrder = 8; g.add(m); };

  // 굴
  const rock2 = tri({ c: T.rock_c, n: T.rock_n, k: .075, bump: 1.2, side: THREE.DoubleSide }), rock = tri({ c: T.rock_c, n: T.rock_n, k: .16, bump: 1.15 }), dirt = flat({ c: T.sand_c, n: T.sand_n, rep: new THREE.Vector2(1 / 3, 1 / 3), bump: 1.3, rough: .95 });
  const arch = (s, j, M, e = 0) => { const a = Math.PI * (1 - j / (M - 1)), w = (right(s) - left(s)) / 2 + .75 + e, c = (right(s) + left(s)) / 2, q = 1 + .10 * fbm(s * .22 + e, j * .7, 3); return [c + Math.cos(a) * w * q, Math.pow(Math.sin(a), .72) * (4.5 + e) * q - .35]; };
  const portal = (g, s, col, rings) => { const M = 33, f = dirF(s), q = new THREE.BufferGeometry(), P = [], C = [], I = []; for (let k = 0; k <= rings; k++) for (let j = 0; j < M; j++) { const e = k === 0 ? 0 : Math.pow(k / rings, 1.6) * 52 + .6, [u, h] = arch(s, j, M, e), w = e ? fbm(u * .09 + 3, h * .09, 4) : 0, p = pos(s, u + w * e * .1, h - e * .16).addScaledVector(f, k ? w * (2 + e * .22) + e * .16 - 1 : 0); P.push(p.x, p.y, p.z); C.push(...col(clamp(h / 45, 0, 1), k)); if (k < rings && j < M - 1) { const i = k * M + j; I.push(i, i + 1, i + M, i + 1, i + M + 1, i + M); } } q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals(); add(g, q, rock2); };
  const floor = (g, s0, s1, cA, cB) => ribbon(g, dirt, s0, s1, 1.2, 9, (s, j) => { const u = mix(left(s) - .9, right(s) + .9, j / 8), a = ss(26, 0, s - s0), b = ss(34, 0, s1 - s); return [u, K.ground(s, u), ...[0, 1, 2].map(i => .05 + cA[i] * a * .7 + cB[i] * b * .9)]; });
  const bore = (g, s0, s1, cA, cB) => { const M = 20; ribbon(g, rock2, s0, s1, 1.2, M, (s, j) => { const a = ss(26, 0, s - s0), b = ss(34, 0, s1 - s); return [...arch(s, j, M), ...[0, 1, 2].map(i => .045 + cA[i] * a * .8 + cB[i] * b)]; }, { rel: 1, flip: 1 }); floor(g, s0, s1, cA, cB); };
  return { T, time, an, add, tri, fine, flat, card, lamps, bake, ribbon, Pile, frameAt, inst, along, people, bushes, blob, bill, rock, rock2, dirt, portal, bore };
}
