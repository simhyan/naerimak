// 두 맵을 한 코스로 잇는다: 앞 맵 끝(L)에 뒤 맵 출발을 붙이고, 이음매는 짧은 굴로 가린다
// 뒤 맵은 제 길 위에서 그대로 지은 뒤, 통째로 돌리고 옮겨 앞 맵 끝에 맞춘다
import * as THREE from 'three';
import * as K from './track.js';
const { mix, ss, clamp, fbm, ns } = K;

const cut = (list, end) => { const o = []; for (const [s, x] of list) { o.push([Math.min(s, end), x]); if (s >= end) break; } return o; };
const from = (list, b0) => list.filter(([s]) => s > b0);
const shift = (list, d) => list.map(([s, x]) => [s + d, x]);
const both = (fa, fb, J, D, z = 0) => fa || fb ? (s, ...r) => s < J ? (fa ? fa(s, ...r) : z) : (fb ? fb(s - D, ...r) : z) : undefined;

export function join(id, A, B, o = {}) {
  // 뒤 맵은 출발 자리(b0까지: 문, 관중, 평지)를 잘라 내고 b0부터 잇는다. 굴은 거의 앞 맵 끝 안에 둔다
  const a = A.def, b = B.def, J = a.L, b0 = o.b0 ?? 60, D = J - b0, T0 = J - 62, T1 = J + 8;
  const pa = a.parts.map(p => ({ ...p })), pb = b.parts.filter(p => !p.to || p.to > b0 + 30).map(p => ({ ...p, to: p.to && p.to + D, blend: p.blend && [p.blend[0] + D, p.blend[1] + D] }));
  pa[pa.length - 1].to = J; pa[pa.length - 1].blend = [J - 40, J + 4];
  const def = {
    id, L: D + b.L, finish: D + b.finish, sun: a.sun, Z: {},
    turn: [...cut(a.turn, J), ...shift(from(b.turn, b0), D)], grade: [...cut(a.grade, J), ...shift(from(b.grade, b0), D)],
    wl: [...cut(a.wl, J), ...shift(from(b.wl, b0), D)], wr: [...cut(a.wr || a.wl, J), ...shift(from(b.wr || b.wl, b0), D)],
    ramps: [...(a.ramps || []), ...(b.ramps || []).filter(r => r.s - r.len > b0 + 10).map(r => ({ ...r, s: r.s + D }))],
    humps: [...(a.humps || []), ...(b.humps || []).filter(([c, l]) => c - l > b0 + 10).map(([c, l, h]) => [c + D, l, h])],
    ledges: [...(a.ledges || []), ...(b.ledges || []).filter(([c, l]) => c - l > b0 + 10).map(([c, l, h]) => [c + D, l, h])],
    tunnels: [...(a.tunnels || []), [T0, T1], ...(b.tunnels || []).filter(([s0]) => s0 > b0 + 10).map(([s0, s1]) => [s0 + D, s1 + D])],
    parts: [...pa, ...pb],
    warm: [...(a.warm || []), J - 30, J + 20, ...(b.warm || []).filter(s => s > b0 + 20).map(s => s + D)],
    rocks: a.rocks === false && b.rocks === false ? false : undefined,
  };
  for (const k of ['bump', 'dn', 'dark', 'water', 'wet']) { const f = both(a[k], b[k], J, D); if (f) def[k] = f; }
  def.open = both(a.open, b.open, J, D, false);

  async function build(k, scene, tick) {
    // 앞 맵
    a.mid = 1; K.use(a); const wa = await A.build(k, scene, tick); delete a.mid;
    // 뒤 맵: 무리 하나에 지어 두었다가 옮긴다
    const gb = new THREE.Group(), l0 = k.lamps.length, sun = k.sun.clone(); b.cont = 1; { K.use(def); const h = K.head(D + b0 + 40); K.use(b); k.sun.applyAxisAngle(new THREE.Vector3(0, 1, 0), h - K.head(b0 + 40)); } // 돌려 놓을 것이므로 해도 그만큼 거꾸로 돌려 둔다
    const wb = await B.build(k, gb, tick); k.sun.copy(sun); delete b.cont;
    const sb = b0 + 40, pB = K.pos(sb, 0), hB = K.head(sb); const chk = [b0 + 5, b0 + 40, 300, 1000, b.finish].map(q => [q, K.pos(q, 2)]);
    K.use(def); const pC = K.pos(D + sb, 0), hC = K.head(D + sb);
    gb.rotation.y = hB - hC; gb.updateMatrix(); const R = new THREE.Matrix4().makeRotationY(gb.rotation.y); gb.position.copy(pC).sub(pB.clone().applyMatrix4(R)); gb.updateMatrixWorld(true); scene.add(gb);
    def.err = chk.map(([q, p]) => +p.clone().applyMatrix4(gb.matrixWorld).distanceTo(K.pos(D + q, 2)).toFixed(3)); // 맞춤 검사: 뒤 맵 길이 이은 길과 얼마나 어긋나나
    for (let i = l0; i < k.lamps.length; i++) k.lamps[i].p.applyMatrix4(gb.matrixWorld);
    // 굴 안에서 바꿔 보인다: 앞 맵은 굴 중간 지나 숨고, 뒤 맵은 굴 중간부터 보인다(길은 J에서 서로 맞닿는다)
    const vis = [];
    for (const [g, s0, s1] of wa.vis) vis.push([g, s0, Math.min(s1, J - 2)]);
    for (const [g, s0, s1] of wb.vis) vis.push([g, Math.max(s0 + D, J - 2), s1 + D]);
    vis.push([gb, J - 2, 1e9]);
    // 굴
    const tn = new THREE.Group(); scene.add(tn); vis.push([tn, T0 - 900, T1 + 60]);
    const col = o.rock || [.62, .58, .55], M = 22;
    const arch = (s, j) => { const an = Math.PI * (1 - j / (M - 1)), w = (K.right(s) - K.left(s)) / 2 + .75, c = (K.right(s) + K.left(s)) / 2, q = 1 + .1 * fbm(s * .22, j * .7, 3); return [c + Math.cos(an) * w * q, Math.pow(Math.sin(an), .72) * 4.6 * q - .35]; };
    k.ribbon(tn, k.rock2, T0 - 2, T1 + 2, 1.2, M, (s, j) => { const e = ss(T0 - 2, T0 + 24, s) * ss(T1 + 2, T1 - 24, s), d = .05 + .55 * (1 - e); return [...arch(s, j), col[0] * d, col[1] * d, col[2] * d]; }, { rel: 1, flip: 1 });
    // 굴 안 등불
    const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, .9) });
    for (let s = T0 + 10; s < T1 - 4; s += 14) { const p = K.pos(s, K.left(s) - .2, 3.2); const m = k.add(tn, new THREE.BoxGeometry(.25, .18, .6), lampM, { rec: false }); m.position.copy(p); m.rotation.y = -K.head(s); m.updateMatrix(); }
    // 산 얼굴: 들어가는 곳과 나오는 곳
    const face = (h, q) => { const t = .8 + .35 * ns(h * 7, q * 3); return [col[0] * t * 1.6, col[1] * t * 1.6, col[2] * t * 1.6]; };
    k.portal(tn, T0, face, 9);
    return { vis };
  }
  return { def, build };
}
