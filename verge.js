// 길가: 가장자리를 따라 풀포기·돌·눈덩이를 심고, 하늘에는 새 떼를 띄운다. 겉모습만 바꾸고 부딪히지는 않는다
import * as THREE from 'three';
import * as K from './track.js';
const { mix, clamp, ns, left, right, ground, pos, rnd } = K, STEP = 60, SEE = 82;
// v 가장자리 흙 색과 진하기
// 맵(이어 붙인 맵은 원래 맵)마다: g 풀 빽빽함, h 풀 키, c 풀 끝 색, st 돌 빽빽함, sc 돌 색, snow 눈덩이
const DRY = [.62, .5, .24], GREEN = [.3, .42, .12], SNOW = { snow: 1, g: .1, h: .34, c: [.5, .42, .26], st: .3, sc: [.4, .4, .43] };
const KIND = {
  classic: s => s < 960 ? SNOW : { g: .5, h: .34, c: [.42, .46, .16], st: .8, sc: [.52, .33, .23], v: [.27, .13, .075, .62] },
  jungle: () => ({ g: 1, h: .62, c: [.2, .36, .08], st: .45, sc: [.3, .31, .25], v: [.13, .16, .06, 1] }),
  castle: s => s < 884 ? { g: .28, h: .26, c: [.3, .38, .14], st: .25, sc: [.36, .35, .32], v: [.085, .1, .05, .6] } : { g: .7, h: .42, c: GREEN, st: .5, sc: [.42, .4, .36], v: [.12, .14, .06, .85] },
  redcliff: () => ({ g: .32, h: .36, c: [.52, .46, .25], st: 1, sc: [.6, .33, .2], v: [.33, .13, .06, .6] }),
  fjord: () => ({ g: .95, h: .46, c: [.34, .46, .14], st: .5, sc: [.42, .42, .42], v: [.15, .17, .07, .95] }),
  coast: s => s < 740 ? { g: .16, h: .24, c: [.42, .46, .18], st: .15, sc: [.62, .57, .48], v: [.24, .2, .12, .45] } : { g: .8, h: .5, c: [.58, .52, .24], st: .6, sc: [.62, .56, .46], v: [.3, .24, .13, .85] },
  desert: () => ({ g: .3, h: .4, c: DRY, st: 1, sc: [.62, .36, .22], v: [.42, .19, .085, .6] }),
  dusk: () => ({ g: .24, h: .4, c: [.56, .42, .2], st: 1, sc: [.56, .3, .2], v: [.27, .09, .045, .6] }),
  serpent: () => SNOW, ridge: () => ({ ...SNOW, g: 0 }),
  volcano: () => ({ g: 0, h: .3, c: DRY, st: 1.2, sc: [.13, .11, .11], v: [.075, .042, .032, .55] }),
  arena: () => ({ g: 0, h: .3, c: DRY, st: .35, sc: [.45, .34, .24], v: [.3, .2, .12, .35] }),
};
const kindAt = (def, s) => { const two = def.ids && s >= def.J, id = def.ids ? def.ids[+two] : def.id; return KIND[id]?.(two ? s - def.D : s); };

const blades = (() => { // 풀잎 스무 장: 밑동은 어둡고 끝은 밝다
  const r = rnd(77), P = [], C = [], N = [], I = [];
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * 3 * 6.283 + r() * .6, x = Math.cos(a), z = Math.sin(a), o = r() * .17, l = .38 + r() * .62, b = .12 + r() * .42, w = .0085 + r() * .008, sh = .7 + r() * .55, q = P.length / 3;
    for (const [t, k] of [[0, 1], [.55, .8], [1, 0]]) for (const e of k ? [-1, 1] : [0]) { const d = o + b * t * t * l; P.push(x * d - z * e * w * k, l * t * (1 - .18 * t * b), z * d + x * e * w * k); const m = mix(.2, 1.1, t) * sh; C.push(m, m, m); N.push(x * .35, .94, z * .35); }
    I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2, q + 2, q + 3, q + 4);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
})();
const chip = (() => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .34 * ns(x * 1.9 + 4, y * 1.9 + z * 2.3) + .14 * ns(x * 5, z * 5 + y * 4); p.setXYZ(i, x * k, y * k * .72, z * k); } g.computeVertexNormals(); return g; })();
const clod = (() => { const g = new THREE.SphereGeometry(1, 9, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .22 * ns(x * 1.6 + 9, y * 1.6 + z * 1.8); p.setXYZ(i, x * k, y * k * .55, z * k); } g.computeVertexNormals(); return g; })();

export function makeVerge(W0, def) {
  const vis = [], root = new THREE.Group(), r = rnd(4711), d = new THREE.Object3D(), c = new THREE.Color(), p = new THREE.Vector3(); root.matrixAutoUpdate = false;
  const grassM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), stoneM = new THREE.MeshStandardMaterial({ roughness: .95, envMapIntensity: .5 }), snowM = new THREE.MeshStandardMaterial({ roughness: .7, envMapIntensity: .55 });
  // 바람에 흔들리고, 멀어지면 땅속으로 줄어들어 갑자기 나타나지 않는다
  const grow = (m, wind) => { m.customProgramCacheKey = () => 'verge' + wind; m.onBeforeCompile = s => { s.uniforms.vT = W0.time; s.vertexShader = 'uniform float vT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    {vec3 o=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float far=1.-smoothstep(48.,78.,distance(o,cameraPosition));transformed*=far;${wind ? 'float w=sin(vT*2.3+o.x*.35+o.z*.28)*.6+sin(vT*5.1+o.x*1.7)*.25;transformed.xz+=vec2(.16,.1)*w*position.y*position.y;' : ''}}`);
    if (wind) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); }; return m; };
  grow(grassM, 1); grow(stoneM, 0); grow(snowM, 0);
  // 가장자리 덮개: 흙이나 눈이 길 금을 들쭉날쭉 덮는다. 다리·점프대·물길에는 놓지 않는다
  const skirt = (t, sn) => { const m = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); m.customProgramCacheKey = () => 'skirt' + sn; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `float br=texture2D(map,vMapUv*.31).g+texture2D(map,vMapUv*1.3+.4).g-.32;${sn ? 'diffuseColor.rgb=vec3(.9+.12*(br-.1));' : ''}diffuseColor.rgb*=vColor.rgb;diffuseColor.a*=smoothstep(.38,.62,vColor.a+br*.9);`); }; return m; };
  const dirtS = skirt(W0.T.sand_c, 0), snowS = skirt(W0.T.sand_c, 1), COL = [[.62, 0], [.3, .62], [0, .95], [-.22, .8], [-.5, 0]];
  const lay = (g, a, b) => { for (const e of [-1, 1]) for (const sn of [0, 1]) { const P = [], C = [], U = [], I = []; let last = -9; for (let i = 0; i <= (b - a) / .8; i++) { const s = a + i * .8, k = kindAt(def, s), z = K.P(s); if (!k || !!k.snow !== !!sn || z.night || (z.snd ?? 1) === 3 && !sn || RP(s) || tun(s) || def.wet?.(s) || (z.free && !sn)) { last = -9; continue; }
      const n = P.length / 3, w = ns(s * .5 + e * 31, e * 5) * .34 + ns(s * 1.6, e * 9) * .16, m = .92 + .3 * ns(s * .4, e * 3), q = sn ? [.95, .97, 1] : [0, 1, 2].map(j => k.v[j] / [.29, .155, .073][j] * m), va = sn ? 1 : k.v[3] * (.85 + .3 * ns(s * .23, e * 17)), edge = e < 0 ? left(s) : right(s);
      for (const [o, al] of COL) { const u = edge - e * (o + (o > 0 ? w : 0)); pos(s, u, 0, p); P.push(p.x, ground(s, u) + .02, p.z); C.push(q[0], q[1], q[2], al * va); U.push(u / 2.4, s / 2.4); }
      if (i === last + 1) for (let j = 0; j < 4; j++) { const x = n - 5 + j, y = n + j; e < 0 ? I.push(x, y, x + 1, x + 1, y, y + 1) : I.push(x, x + 1, y, x + 1, y + 1, y); } last = i; }
    if (!I.length) continue; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); const o = new THREE.Mesh(q, sn ? snowS : dirtS); o.matrixAutoUpdate = false; o.receiveShadow = true; o.renderOrder = 1; g.add(o); } };
  const TN = def.tunnels || [], tun = s => TN.some(([a, b]) => s > a - 3 && s < b + 3), RP = s => K.RAMPS.some(q => s > q.s - q.len - 2 && s < q.s + 3);
  for (let a = 14; a < K.L - 14; a += STEP) {
    const G = [], S = [], N = [];
    for (let s = a; s < Math.min(a + STEP, K.L - 12); s += .5) {
      const k = kindAt(def, s), z = K.P(s); if (!k || z.night || (z.snd ?? 1) === 3 && !k.snow || RP(s)) continue; const inT = tun(s), wet = def.wet?.(s) || 0, wide = z.free && right(s) - left(s) > 12;
      for (const e of [-1, 1]) {
        const edge = e < 0 ? left(s) : right(s), clump = clamp(.5 + 1.15 * ns(s * .16 + e * 40, e * 7), 0, 1.3), put = (L, lo, hi, w, h, col, tilt) => { const u = edge - e * (lo + r() * (hi - lo)), ss = s + r() * .5; pos(ss, u, 0, p); L.push({ x: p.x, y: ground(ss, u), z: p.z, w, h, col, a: r() * 6.283, t: (r() - .5) * tilt, t2: (r() - .5) * tilt }); };
        if (!inT && !wet && r() < k.g * (.35 + clump) * 1.5) for (let i = 0, n = 2 + (r() * 3.4 | 0); i < n; i++) { const h = k.h * (.6 + r() ** 2 * 1.1), m = .75 + r() * .5, y = r() * .22; put(G, -.4, .42, h * (1 + r() * .6), h, [k.c[0] * m * (1 + y), k.c[1] * m, k.c[2] * m * (1 - y)], .3); }
        if (!wet && r() < k.st * (.25 + .5 * clump)) { const w = .03 + .11 * r() ** 3, m = .4 + r() * .34; put(S, -.1, wide ? 1.4 : .32, w, w * (.8 + r() * .5), k.sc.map(q => q * m), .9); }
        if (k.snow && r() < .55 * clump) { const w = .08 + .3 * r() ** 2.2, m = .82 + r() * .12; put(N, -.15, wide ? 1.2 : .45, w, w * (.5 + r() * .5), [m * .95, m * .98, m], .3); }
      }
    }
    const put = (L, geo, mat, sink, cast) => { if (!L.length) return; const m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((q, i) => { d.position.set(q.x, q.y - q.h * sink, q.z); d.rotation.set(q.t, q.a, q.t2); d.scale.set(q.w, q.h, q.w); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.setRGB(...q.col)); }); m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = cast; m.computeBoundingSphere(); g.add(m); };
    const g = new THREE.Group(); g.matrixAutoUpdate = false; put(G, blades, grassM, .04, false); put(S, chip, stoneM, -.12, false); put(N, clod, snowM, .3, false); lay(g, a, Math.min(a + STEP, K.L - 12));
    if (g.children.length) { root.add(g); vis.push([g, a - SEE, a + STEP + 10]); }
  }
  // 새 떼: 앞쪽 하늘을 천천히 돈다. 날개는 셰이더에서 젓는다
  const BN = 13, bg = new THREE.InstancedBufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .34, 0, 0, -.3, 1, 0, -.12, 0, 0, .34, 0, 0, -.3, -1, 0, -.12], 3));
  bg.setAttribute('sd', new THREE.InstancedBufferAttribute(new Float32Array(BN * 4).map(() => r()), 4)); bg.instanceCount = BN;
  const birds = new THREE.Mesh(bg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: W0.time, c: { value: new THREE.Color(.03, .035, .045) }, fc: { value: new THREE.Color() } },
    vertexShader: `attribute vec4 sd;uniform float t;void main(){float a=t*.11+sd.x*.5,R=62.+sd.y*26.;vec3 o=vec3(cos(a)*R,sd.z*16.+sin(t*.5+sd.w*6.)*2.,sin(a)*R);vec2 f=vec2(-sin(a),cos(a)),q=vec2(f.y,-f.x);
      float gl=smoothstep(-.2,.5,sin(t*.7+sd.w*9.)),w=sin(t*(8.+sd.y*3.)+sd.x*20.)*(.25+.55*gl);vec3 p=position*(1.1+sd.w*.5);float wx=abs(p.x);p.y+=wx*w;p.x*=1.-.25*abs(w);gl_Position=projectionMatrix*modelViewMatrix*vec4(o+vec3(q.x*p.x+f.x*p.z,p.y,q.y*p.x+f.y*p.z),1.);}`,
    fragmentShader: 'uniform vec3 c,fc;void main(){gl_FragColor=vec4(mix(c,fc,.35),1.);}' })); birds.frustumCulled = false; root.add(birds);
  const hot = def.id === 'arena';
  return { root, vis, warm(on) { for (const [g] of vis) { g.visible = true; for (const m of g.children) m.frustumCulled = !on; } }, birds(s, night, dark, fog) { birds.visible = !night && !hot && dark < .3; if (!birds.visible) return; const q = 900 * Math.round((s + 260) / 900); pos(clamp(q, 0, K.L), 0, 34, birds.position); birds.updateMatrixWorld(); birds.material.uniforms.fc.value.copy(fog); } };
}
