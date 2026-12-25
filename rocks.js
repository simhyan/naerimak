import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as K from './track.js';
import { ST } from './stones.js';

// 이음매를 먼저 용접해야 면 경계에서도 법선이 이어진다.
function core(detail) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  return mergeVertices(g);
}

function stone(base, s, u, r, h, rand, tint, small) {
  const g = base.clone(), p = g.attributes.position;
  const color = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
  g.setAttribute('color', color);
  const o = K.pos(s, u), right = K.dirR(s), f = K.dirF(s);
  const ground = K.ground(s, u), sink = small ? h * .38 : .17 + rand() * .11;
  const phase = rand() * 900, light = .87 + rand() * .25, warm = rand() * .12 - .06;
  const angle = rand() * 6.283, c = Math.cos(angle), d = Math.sin(angle);
  const width = (small ? .55 : .83) + rand() * (small ? .42 : .17);
  // 각 방향에서 가장 먼저 만나는 평면이 외곽을 결정한다.
  const cuts = [new THREE.Vector3(0, -1.45, 0),
    new THREE.Vector3(rand() * .68 - .34, 1.12, rand() * .68 - .34)];
  const count = 4 + Math.floor(rand() * 3);
  for (let i = 0; i < count; i++) {
    const a = (i + rand() * .32) * 2 * Math.PI / count;
    cuts.push(new THREE.Vector3(Math.cos(a), rand() * .36 - .04, Math.sin(a))
      .multiplyScalar(1 / (.73 + rand() * .29)));
  }
  for (let i = 0; i < 3; i++) {
    const a = angle + i * 2.1 + rand() * .7;
    cuts.push(new THREE.Vector3(.84 * Math.cos(a), .59 + rand() * .45, .84 * Math.sin(a)));
  }
  const split = !small && rand() < .48;
  const offset = rand() * .94 - .47, tilt = rand() * .6 - .3;

  // 큰 굴곡과 절리면을 만든 뒤 잘린 면에도 잔결을 남긴다.
  const v = new THREE.Vector3();
  let lo = Infinity, hi = -Infinity, radius = 0;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    v.set(x, y, z);
    let edge = 0;
    for (const n of cuts) {
      const face = v.dot(n);
      const blend = Math.max(0, .065 - Math.abs(edge - face));
      edge = Math.max(edge, face) + blend * blend / .26;
    }
    v.divideScalar(edge);
    const patch = K.fbm(phase + 2.6 * x + y, 3 * z - 2 * y, 3);
    const grain = K.ns(phase + 11 * x - 6 * z, 12 * y + 5 * z);
    const gap = Math.abs(v.x + tilt * v.y + .22 * v.z - offset + .085 * patch);
    const crack = Math.max(0, 1 - gap / (split ? .25 : .16)) *
      K.ss(-.35, .55, v.y + .72 * v.z);
    const relief = 1 + K.ss(-.67, -.18, v.y) *
      (.055 * patch + .023 * grain - (split ? .37 : .105) * crack);
    v.multiplyScalar(relief);
    v.z *= width;
    lo = Math.min(lo, v.y);
    hi = Math.max(hi, v.y);
    radius = Math.max(radius, Math.hypot(v.x, v.z));
    p.setXYZ(i, v.x, v.y, v.z);
    const streak = K.ns(phase + 2 * x + z, 9 * y + 3 * x - 2 * z + patch);
    color.setXYZ(i, .21 * streak + .16 * grain + .19 * patch, crack,
      K.ss(.16, .46, patch + .14 * grain));
  }

  // 하단만 지형을 따라 묻고 꼭대기는 중심 지면 기준으로 맞춘다.
  const scale = r / radius;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), t = (p.getY(i) - lo) / (hi - lo);
    const du = (c * x - d * z) * scale, ds = -(d * x + c * z) * scale;
    const y = t * (h + sink) - sink;
    const foot = 1 - K.ss(0, h * .85, y);
    const dy = foot ? (K.ground(s + ds, u + du) - ground) * foot : 0;
    p.setXYZ(i, o.x + right.x * du + f.x * ds, ground + y + dy,
      o.z + right.z * du + f.z * ds);
  }
  g.computeVertexNormals();
  for (let i = 0; i < p.count; i++) {
    const dirt = 1 - K.ss(-.08, .46, (p.getY(i) - ground) / h);
    const top = Math.max(0, g.attributes.normal.getY(i));
    const lichen = color.getZ(i);
    const shade = light * (.98 + .25 * top - .37 * dirt + color.getX(i)) *
      (1 - .64 * color.getY(i));
    color.setXYZ(i, tint[0] * shade * (1 + warm + .05 * lichen),
      tint[1] * shade * (1 + .14 * lichen),
      tint[2] * shade * (1 - warm - .13 * dirt - .18 * lichen));
  }
  return g;
}

export function makeRocks(W0, list, tint) {
  const group = new THREE.Group(), chunks = new Map(), big = new Map(); group.matrixAutoUpdate = false;
  if (!list.length) return group;
  // tint: [빨강, 초록, 파랑, 1이면 눈이 얹힘] 또는 코스 위치마다 달라지는 함수
  const chipMat = {}, matOf = snow => chipMat[snow] ||= W0.tri({ c: W0.T.rock_c, n: W0.T.rock_n, k: .35, bump: 1.4, hue: .8, cap: snow ? [.84, .88, .95, .74] : undefined });
  const chip = core(1), d = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), nm = new THREE.Vector3(), q0 = new THREE.Quaternion(), col = new THREE.Color();
  for (const { s, u, r, h, k } of list) {
    const tone = typeof tint === 'function' ? tint(s) : tint, snow = tone[3] ? 'n' : '', key = Math.floor(s / 200) + snow, rand = K.rnd(1 + ((k >>> 0) % 2147483646));
    // 큰 바위: 블렌더로 새긴 여덟 가지 가운데 하나를 땅 기울기에 맞춰 묻는다. 가로 반지름과 높이는 부딪히는 크기와 같다
    const q = rand() * 8 | 0, sink = .16 + r * .16, o = K.pos(s, u), e = .5, R = K.dirR(s), F = K.dirF(s), gx = (K.ground(s, u + e) - K.ground(s, u - e)) / (2 * e), gz = (K.ground(s + e, u) - K.ground(s - e, u)) / (2 * e), sy = (h + sink) / (ST.hi[q] - ST.lo[q]), t = .9 + rand() * .3;
    nm.set(-gx * R.x - gz * F.x, 1, -gx * R.z - gz * F.z).normalize(); d.quaternion.setFromUnitVectors(up, nm).multiply(q0.setFromAxisAngle(up, rand() * 6.283)); d.scale.set(r, sy, r); d.position.set(o.x, K.ground(s, u), o.z).addScaledVector(nm, -sink - ST.lo[q] * sy); d.updateMatrix();
    const bk = key + '|' + q; if (!big.has(bk)) big.set(bk, []); big.get(bk).push([d.matrix.clone(), [tone[0] * t, tone[1] * t, tone[2] * t]]);
    if (!chunks.has(key)) chunks.set(key, []);
    const parts = chunks.get(key), count = 6 + Math.floor(rand() * 9), side = rand() * 2 * Math.PI;
    for (let i = 0; i < count; i++) { // 자갈은 한쪽에 조금 더 모이도록 흩뿌린다
      const a = side + (rand() - .5) * (i < 4 ? 1.7 : 2 * Math.PI), size = .05 + .2 * rand() ** 2, dist = r * .94 + size * .5 + .4 * rand() ** 2;
      parts.push(stone(chip, s + Math.sin(a) * dist, u + Math.cos(a) * dist, size * .5, size * (.32 + .43 * rand()), rand, tone, true));
    }
  }
  const put = m => { m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; group.add(m); };
  for (const [key, l] of big) { const [a, q] = key.split('|'), m = new THREE.InstancedMesh(ST.geo[q][0], W0.stony(matOf(a.endsWith('n') ? 1 : 0)), l.length); l.forEach(([x, c], i) => { m.setMatrixAt(i, x); m.setColorAt(i, col.setRGB(...c)); }); m.computeBoundingSphere(); put(m); }
  for (const [key, parts] of chunks) put(new THREE.Mesh(mergeGeometries(parts), matOf(key.endsWith('n') ? 1 : 0)));
  return group;
}
