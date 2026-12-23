// 자전거와 사람(자전거 경주). 총격전의 오토바이 선수는 rider.js. 자기 앞은 +z, 오른쪽은 -x, 바퀴가 닿는 땅이 y=0
// 모양은 a/rider.bin(달리는 자세 그대로 조각한 자전거·헬멧·옷·장갑·신발), 빛은 gear.js, 여기서는 뼈대를 움직인다
import * as THREE from 'three';
import { loadGear, gearMat, GRIME } from './gear.js';
export { GRIME };
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, v = (x, y, z) => new V3(x, y, z), UP = v(0, 1, 0), X = v(1, 0, 0), q1 = new Q4(), q2 = new Q4(), q3 = new Q4(), q4 = new Q4();
const clamp = (a, b, c) => Math.max(b, Math.min(c, a));
const WR = .355, AX = v(0, WR, .76), BX = v(0, WR, -.5), BB = v(0, .36, -.04), STEER = v(0, 1.06, .375), PARTS = ['frame', 'bars', 'wheel', 'helmet', 'suit'];
const TEAM = [0xc4121b, 0xf2b705, 0x1257b8, 0xe8e9ea, 0x15803f, 0x1b1d22]; // 윗옷 빛깔 → 등번호

// 한 덩어리에 자세한 판·가벼운 판·먼 판의 면 목록을 잇따라 담고, 그릴 때 어느 토막을 쓸지만 고른다
function join(...L) {
  const g = new THREE.BufferGeometry(), n = L.reduce((a, q) => a + q.attributes.position.count, 0), I = [], r = []; let o = 0;
  for (const k of ['position', 'normal', 'color', 'mr', 'as', 'duv', 'skinIndex', 'skinWeight']) { const A = L[0].attributes[k]; if (!A) continue; const s = A.itemSize, f = k === 'position' || k === 'normal' || k === 'color' || k === 'duv' || k === 'skinWeight', a = new (f ? Float32Array : Uint8Array)(n * s); let p = 0; for (const q of L) { const B = q.attributes[k]; for (let i = 0; i < B.count; i++) for (let c = 0; c < s; c++) a[p++] = B.getComponent(i, c); } g.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  const add = (ix, d) => { r.push([I.length, ix.length]); for (const i of ix) I.push(i + d); };
  L.forEach((q, i) => { add(q.index.array, o); if (i === L.length - 1) add(q.userData.far || q.index.array, o); o += q.attributes.position.count; });
  g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1)); g.computeBoundingSphere(); g.userData.r = r; return g; // r: 자세한 판, (가벼운 판,) 먼 판
}
export async function loadCyclist(dec) {
  const G = await loadGear('a/rider.bin', dec), top = {}, low = {}; for (const k of PARTS) { top[k] = join(G.geo[k], G.geo[k + '_l']); low[k] = join(G.geo[k + '_l']); }
  const inv = G.bones.map(() => new THREE.Matrix4()), ride = {}; G.ibm.forEach((m, i) => { inv[i].fromArray(m); ride[G.bones[i]] = inv[i].clone().invert(); });
  return { top, low, inv, ride, bones: G.bones, skel: G.skel, hat: new THREE.Matrix4().compose(v(...G.hat.p), new Q4(...G.hat.q), v(1, 1, 1)) };
}
// 바퀴 두 짝이 땅에 닿는 짙은 자국과, 몸이 하늘빛을 가리는 옅은 그늘. 뜨면 자국부터 사라진다 (game.js가 높이만큼 크기를 키워 준다)
let under; const underG = () => { const P = [], U = [], W = [], I = []; for (const [z, w, l, k] of [[.76, .075, .20, 1], [-.5, .08, .21, 1], [.10, .40, 1.02, 0]]) { const o = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(a * w, k ? .004 : 0, z + b * l); U.push(a, b); W.push(k); } I.push(o, o + 2, o + 1, o, o + 3, o + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('w', new THREE.Float32BufferAttribute(W, 1)); g.setIndex(I); g.computeBoundingSphere(); return g; };
const underM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'attribute float w;varying vec2 u;varying float a;void main(){u=uv;float h=(length(modelMatrix[0].xyz)-1.)/.12;vec4 p=modelViewMatrix*vec4(position,1.);a=(w>.5?.86*smoothstep(.28,.02,h):.40*smoothstep(3.,.1,h))*smoothstep(90.,45.,-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;varying float a;void main(){float k=max(1.-dot(u,u),0.);gl_FragColor=vec4(0.,0.,0.,a*k*sqrt(k));}' });

export function makeCyclist(G, look, mine) {
  under ||= [underG(), underM()]; const g = new THREE.Group(), body = new THREE.Group(), man = new THREE.Group(), b = {}; g.add(body); body.add(man); man.scale.setScalar(.98);
  { const N = G.skel.map(([n, p, t, q, s]) => { const o = new THREE.Bone(); o.name = n; o.position.fromArray(t); o.quaternion.fromArray(q); o.scale.fromArray(s); b[n.replace(/^Bip01_?/, '') || 'Root'] = o; return o; }); G.skel.forEach(([, p], i) => (p < 0 ? man : N[p]).add(N[i])); } g.updateMatrixWorld(true);
  const C = k => { const c = new THREE.Color(look[k]); if (!mine) { const l = c.r * .3 + c.g * .59 + c.b * .11; c.lerp(new THREE.Color(l, l, l), .22).multiplyScalar(.9); } return c; }; // 다른 선수는 한 톤 가라앉혀 내 선수가 먼저 보이게
  const cut = { value: 0 }, slots = ['bike', 'top', 'helmet', 'legs', 'glove'].map(C), no = Math.max(0, TEAM.indexOf(new THREE.Color(look.top).getHex())), mat = gearMat(slots, { no });
  // 내 옷은 눈높이에서 몸통을 비운다. 잘린 소매 안쪽은 어두운 안감으로 보인다
  const cloth = !mine ? mat : gearMat(slots, { no, cut, key: 'me', mat: { side: THREE.DoubleSide, shadowSide: THREE.BackSide }, cutc: 'if(uCut>.5&&gK==6.&&vLp.y>.88&&abs(vLp.x)<.205||!gl_FrontFacing&&uCut<.1)discard;', paint: 'if(!gl_FrontFacing)diffuseColor.rgb*=.16;' });
  const geo = mine ? G.top : G.low, all = []; let lite = false, hatOn = true;
  // 그리는 판 고르기: 내 선수는 자세한 판, 남은 가벼운 판, 28 m 밖은 먼 판. 그림자는 한 단계 가벼운 판으로
  const put = (k, o, skin) => {
    const q = geo[k], r = q.userData.r, d = q.drawRange, m = skin ? new THREE.SkinnedMesh(q, cloth) : new THREE.Mesh(q, mat), use = t => { d.start = t[0]; d.count = t[1]; }, far = r.at(-1), low = r.at(-2), P = m.matrixWorld.elements, dist = c => { const e = c.matrixWorld.elements; return Math.hypot(P[12] - e[12], P[13] - e[13], P[14] - e[14]); }; m.castShadow = m.receiveShadow = true; m.userData.part = true;
    m.onBeforeRender = (a, s, c) => { if (k === 'helmet' && !hatOn) d.count = 0; else use(mine ? lite ? low : r[0] : dist(c) > (lite ? 14 : 28) ? far : low); }; m.onBeforeShadow = (a, ob, c) => use(mine || dist(c) < 9 ? low : far); o.add(m); all.push(m); return m;
  };
  const suit = put('suit', body, true); suit.bind(new THREE.Skeleton(G.bones.map(n => b[n.slice(6)]), G.inv), new THREE.Matrix4()); suit.boundingSphere = new THREE.Sphere(v(0, 1, 0), 1.7);
  const RQ = n => new Q4().setFromRotationMatrix(new THREE.Matrix4().extractRotation(G.ride['Bip01_' + n])), HQ = { L: RQ('L_Hand'), R: RQ('R_Hand') }, FQ = { L: RQ('L_Foot'), R: RQ('R_Foot') };
  const bind = {}; for (const k in b) bind[k] = b[k].quaternion.clone(); const rest = man.position.clone();
  put('frame', g); const bar = new THREE.Group(); bar.position.copy(STEER); g.add(bar); const turner = new THREE.Group(); bar.add(turner); put('bars', turner);
  const fw = put('wheel', turner), bw = put('wheel', g); fw.position.copy(AX).sub(STEER); bw.position.copy(BX); bw.rotation.x = .7;
  const hat = put('helmet', b.Head); G.ride.Bip01_Head.clone().invert().multiply(G.hat).decompose(hat.position, hat.quaternion, hat.scale); // 헬멧은 머리뼈에 붙어 있다
  const blob = new THREE.Mesh(...under); blob.renderOrder = 1;
  // ── 관절 ──
  const loc = (n, o) => body.worldToLocal(b[n].getWorldPosition(o || v(0, 0, 0)));
  const turn = (n, ax, a) => { const o = b[n]; q1.setFromAxisAngle(ax, a); body.getWorldQuaternion(q3); q1.premultiply(q3).multiply(q4.copy(q3).invert()); o.parent.getWorldQuaternion(q2); o.quaternion.premultiply(q4.copy(q2).invert().multiply(q1).multiply(q2)); o.updateMatrixWorld(true); };
  const face = (n, q) => { const o = b[n]; body.getWorldQuaternion(q3); o.parent.getWorldQuaternion(q2); o.quaternion.copy(q2.invert().multiply(q3).multiply(q)); o.updateMatrixWorld(true); }; // 몸 기준으로 방향을 못 박는다(손은 손잡이에, 발은 발판에)
  const aim = (n, child, d) => { const a = loc(n), c = loc(child).sub(a).normalize(), q = q4.clone().setFromUnitVectors(c, d.clone().normalize()), ax = v(q.x, q.y, q.z), l = ax.length(); if (l > 1e-5) turn(n, ax.multiplyScalar(1 / l), 2 * Math.atan2(l, q.w)); };
  const len = (p, q) => loc(p).distanceTo(loc(q)), AL = [len('R_UpperArm', 'R_Forearm'), len('R_Forearm', 'R_Hand')], LL = [len('R_Thigh', 'R_Calf'), len('R_Calf', 'R_Foot')];
  const reach = (a, m, e, [l1, l2], to, hint) => { const r = to.clone().sub(loc(a)), d = clamp(r.length(), .1, (l1 + l2) * .998); r.normalize(); const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), pl = hint.clone().addScaledVector(r, -hint.dot(r)).normalize(); aim(a, m, r.clone().multiplyScalar(c).addScaledVector(pl, Math.sqrt(1 - c * c))); aim(m, e, to.clone().sub(loc(m))); };
  let last = [9, 9, 9]; const yq = new Q4(); // 조향, 웅크림, 몸 기울기
  function reset() { for (const k in bind) b[k].quaternion.copy(bind[k]); man.position.copy(rest); g.updateMatrixWorld(true); }
  function pose(st, cr, ln, force) {
    if (!force && Math.abs(st - last[0]) < .008 && Math.abs(cr - last[1]) < .012 && Math.abs(ln - last[2]) < .01) return; last = [st, cr, ln];
    turner.rotation.set(0, -st, 0); yq.setFromAxisAngle(UP, -st); reset();
    const hip = v(-ln * .12, 1.06 - cr * .17, -.4 - cr * .1); turn('Pelvis', X, .62 + cr * .16); man.position.add(hip.clone().sub(loc('Pelvis'))); g.updateMatrixWorld(true); turn('Spine', X, .22 + cr * .1); turn('Spine1', X, .14); turn('Spine2', X, .05); turn('Spine1', v(0, 0, 1), ln * .12); turn('Neck', X, -.35 - cr * .12); turn('Head', X, -.5 - cr * .15); turn('Head', UP, -st * .7);
    for (const [s, e] of [['L', 1], ['R', -1]]) {
      reach(s + '_UpperArm', s + '_Forearm', s + '_Hand', AL, body.worldToLocal(turner.localToWorld(v(e * .317, .130, -.056))), v(e * .74, -.66, -.30)); face(s + '_Hand', q1.copy(yq).multiply(HQ[s]).clone());
      reach(s + '_Thigh', s + '_Calf', s + '_Foot', LL, v(e * .145, BB.y + .115, BB.z + (e < 0 ? .17 : -.17) - .075), v(e * .55, .1, 1)); face(s + '_Foot', FQ[s]);
    }
    g.updateMatrixWorld(true);
  }
  // 충돌 자세는 골반을 고정하고, 누울 때만 몸 전체를 뒤로 눕힌다
  function crash(t, down) {
    last = [Infinity, Infinity, Infinity]; reset();
    const curl = down ? 0 : .12 + .34 * Math.sin(5 * t);
    turn('Spine', X, curl * .45); turn('Spine1', X, curl * .35); turn('Spine2', X, curl * .2);
    turn('Neck', X, down ? .04 : .21); turn('Head', X, down ? .03 : .16 + .09 * Math.cos(6 * t));
    turn('Head', UP, down ? .38 : .23 * Math.sin(4 * t));
    for (const e of [-1, 1]) {
      const s = e > 0 ? 'L_' : 'R_', a = 6 * t + e * 1.4, k = Math.sin(5 * t + e * 1.6);
      // 팔꿈치는 앞쪽으로 접고 무릎은 발보다 앞으로
      const y = down ? -.55 + e * .45 : .95 * Math.sin(a), z = down ? -.09 : .2 + .65 * Math.cos(a);
      aim(s + 'UpperArm', s + 'Forearm', v(e * .82, y, z));
      aim(s + 'Forearm', s + 'Hand', down ? v(e, y + .6, -.07) : v(e * (.66 - .35 * z), y + .22, z + .86));
      const spread = down ? .32 + e * .14 : .45 + .13 * k;
      const thigh = down ? .26 + e * .17 : .72 + .48 * k, calf = down ? -thigh - .13 : -.53 + .32 * k;
      aim(s + 'Thigh', s + 'Calf', v(e * spread, -Math.cos(thigh), Math.sin(thigh)));
      aim(s + 'Calf', s + 'Foot', v(e * spread, -Math.cos(calf), Math.sin(calf)));
      aim(s + 'Foot', s + 'Toe0', v(e * .42, Math.sin(calf - .55), Math.cos(calf - .55)));
    }
    if (down) turn('Pelvis', X, -Math.PI / 2);
    man.position.add(v(0, down ? .15 : 1, 0).sub(loc('Pelvis')));
    man.updateMatrixWorld(true);
  }
  function flail(t) { crash(t, false); }
  function lying(t = 0) { crash(t, true); }
  pose(0, 0, 0, true);
  return { g, hat, blob, pose, body, flail, lying, cut, spin(d) { const a = d / WR; fw.rotation.x += a; bw.rotation.x += a; }, head(on, roll) { hatOn = on; cut.value = on ? 0 : roll ? .3 : 1; }, lite(on) { lite = on; } }; // 눈높이로 볼 때도 그림자에는 머리와 몸이 남는다
}
