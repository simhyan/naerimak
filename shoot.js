// 총격전: 길에 나타나는 괴물을 쏘아 점수를 얻는다. 사람과 컴퓨터 선수는 쏠 수 없다(조준에 잡히지 않고 총알이 지나간다)
// 괴물은 폰마다 따로 나온다(같이 하기에서도 남에게 빼앗기지 않는다). 나누는 것은 점수와 총 쏘는 모습뿐
import * as THREE from 'three';
import * as K from './track.js';
import * as snd from './snd.js';
import { makeShells } from './gun.js';
import { loadMonsters, makeMonster, tickGlow } from './monsters.js';
const { clamp, mix, ss, pos, dirF, dirR, left, right, ground } = K;
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), UP = v(0, 1, 0), $ = q => document.querySelector(q), TAU = Math.PI * 2;
const ease = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
const PTS = { hound: 60, wing: 90, giant: 250, dragon: 1200 }, LAST = 300, PLACE = [2500, 1800, 1200, 700, 400, 200];
const HP = { hound: [2, 4, 5], wing: [2, 4, 5], giant: [8, 12, 16], dragon: [40, 55, 75] }, POOL = { hound: 4, wing: 3, giant: 2, dragon: 1 };
const AIMY = { hound: .95, wing: .05, giant: 2.5, dragon: .6 }, SIZE = { hound: .75, wing: .8, giant: 1.5, dragon: 1.7 }, FAR = { hound: 92, wing: 100, giant: 130 };
const SCALE = { hound: 1.4, wing: 1.35, giant: 1.2, dragon: 1.2 };
const RATE = .115, MAG = 30, RELOAD = 1;
// 몬스터는 나와, 이 폰이 굴리는 컴퓨터 선수를 노린다. 다른 폰의 사람은 그 폰의 몬스터가 노린다
// H: { scene, cam, dust, me(), riders(), knock(r), shake(x), kick(x), freeze(x), diff(), W0 }
export function makeShoot(H) {
  let ready = false, on = false, waves = [], wi = 0, live = [], shots = [], boss = null, tt = 0, placeG = 0, score = 0, dist0 = 0, kills = 0, mult = 1, combo = 0, streak = 0;
  let bites = 0, falls = 0; let ammo = MAG, rel = 0, cool = 0, trig = 0, rec = 0, flashT = 0, lock = null, lockT = 0, red = 0, hurtT = -9, best = 0, shotSide = 0;
  const free = {}, root = new THREE.Group(), shells = makeShells(); root.visible = false; root.add(shells.m);
  const ptr = { x: 0, y: 0, t: -9, down: 0, kind: '' }, aimW = v(), t1 = v(), t2 = v(), t3 = v(), t4 = v(), q1 = new THREE.Quaternion(), m4 = new THREE.Matrix4();
  // ── 불빛: 총구 불꽃, 터짐, 총알 줄 ──
  const FN = 14, fl = (() => { const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position); const o = new THREE.InstancedBufferAttribute(new Float32Array(FN * 4), 4), c = new THREE.InstancedBufferAttribute(new Float32Array(FN * 4), 4); g.setAttribute('o', o); g.setAttribute('c', c); g.instanceCount = FN;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 o,c;varying vec4 k;varying vec2 u;void main(){k=c;u=position.xy*2.;vec4 p=modelViewMatrix*vec4(o.xyz,1.);p.xy+=position.xy*o.w;p.z+=min(o.w*.3,-p.z*.3);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec4 k;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x)+k.a*40.,s=.72+.28*sin(a*5.)*sin(a*3.+1.);float f=pow(max(0.,1.-r/s),2.2);gl_FragColor=vec4(k.rgb*(f+pow(max(0.,1.-r),9.)*1.6),1.);}' })); m.frustumCulled = false; m.renderOrder = 11; root.add(m); return { o, c, L: Array.from({ length: FN }, () => ({ l: 0, L: 1, p: v(), s: 1, c: [1, 1, 1], r: 0 })), i: 0 }; })();
  const flash = (p, s, l, c) => { const q = fl.L[fl.i = (fl.i + 1) % FN]; q.p.copy(p); q.s = s; q.l = q.L = l; q.c = c; q.r = Math.random(); q.mz = null; return q; };
  const muzzle = (o, a) => o.piece.localToWorld(a.copy(o.MUZZLE)); // 총구 불꽃과 총알 줄은 달리는 총구를 따라간다
  const TN = 10, tr = (() => { const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position); const a = new THREE.InstancedBufferAttribute(new Float32Array(TN * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(TN * 4), 4); g.setAttribute('a', a); g.setAttribute('b', b); g.instanceCount = TN;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'attribute vec4 a,b;varying float k;varying vec2 u;void main(){float t=position.y+.5;vec4 p=viewMatrix*vec4(mix(a.xyz,b.xyz,t),1.),q=viewMatrix*vec4(b.xyz,1.),r=viewMatrix*vec4(a.xyz,1.);vec2 d=q.xy/max(-q.z,.1)-r.xy/max(-r.z,.1);d=normalize(d+1e-5);p.xy+=vec2(-d.y,d.x)*position.x*(.012+.0032*-p.z);k=a.w*mix(.25,1.,t);u=position.xy;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float k;varying vec2 u;void main(){float f=1.-abs(u.x)*2.;gl_FragColor=vec4(vec3(5.,2.2,.6)*f*f*k,1.);}' })); m.frustumCulled = false; m.renderOrder = 11; root.add(m); return { a, b, L: Array.from({ length: TN }, () => ({ l: 0, a: v(), b: v() })), i: 0 }; })();
  const tracer = (a, b, o) => { const q = tr.L[tr.i = (tr.i + 1) % TN]; q.a.copy(a); q.b.copy(b); q.o = o; q.l = 1; };
  const FIRE = [7, 2.1, .35], EMB = [4.5, 1.1, .15], SMK = [.05, .045, .045], spark = (p, n, sp, sz, l, c, a = 1) => { for (let i = 0; i < n; i++) { t4.set(Math.random() - .5, Math.random() - .25, Math.random() - .5).multiplyScalar(sp); H.dust.add(p, t4, sz * (.5 + Math.random()), l * (.5 + Math.random() * .7), c, a); } };
  // ── 날아오는 것: 바위와 불덩이. 떨어질 자리는 길에 붉은 고리로 보인다 ──
  const rockG = (() => { const g = new THREE.IcosahedronGeometry(.5, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { t1.fromBufferAttribute(p, i); const k = 1 + .22 * K.fbm(t1.x * 3 + 5, t1.y * 3 + t1.z * 4, 3); p.setXYZ(i, t1.x * k, t1.y * k, t1.z * k); } g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(.8), 3)); return g; })();
  const ringM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=(uv-.5)*2.4;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t;varying vec2 u;void main(){float r=length(u),a=smoothstep(.12,.0,abs(r-.86))+smoothstep(.1,.0,abs(r-(1.-t)*.86))*.8+.22*step(r,.86);gl_FragColor=vec4(vec3(2.6,.32,.08),a*.9);}' });
  const orbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 3.2, .6) }), balls = Array.from({ length: 8 }, () => { const g = new THREE.Group(), r = new THREE.Mesh(rockG, H.W0().rock), o = new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 2), orbM), ring = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4, 8, 8), ringM.clone()); ring.frustumCulled = false; r.castShadow = true; g.add(r, o); root.add(g, ring); g.visible = ring.visible = false; return { g, r, o, ring, on: 0, a: v(), b: v() }; });
  const can = o => !o.net && !o.off && !o.down && !o.done && !(o.ghost > 0), all = () => H.riders().filter(can);
  const prey = (lo, hi, k = .5) => { // 노릴 선수: 앞뒤 lo~hi m 안의 컴퓨터 선수 가운데 하나, 아니면 나
    const m = H.me(), l = all().filter(o => o !== m && o.s - m.s > lo && o.s - m.s < hi && tt - (o.bitT ?? -9) > 5); return l.length && Math.random() < k ? l[Math.random() * l.length | 0] : m; };
  const mark1 = e => { if (e.tg && e.tg !== H.me() && !can(e.tg)) e.tg = H.me(); return e.tg || H.me(); };
  function lob(from, kind, tf, spread = 0, r = H.me()) {
    const q = balls.find(b => !b.on); if (!q) return; q.dg = null; const s = Math.min(K.L - 9, r.s + r.v * .96 * tf), u = clamp(r.u + r.vu * .25 + spread, left(s) + .5, right(s) - .5); q.on = 1; q.t = 0; q.tf = tf; q.kind = kind; q.s = s; q.u = u; q.a.copy(from); pos(s, u, 0, q.b); q.b.y = ground(s, u) + .3; q.arc = kind === 'rock' ? 5 : 1.6;
    q.r.visible = kind === 'rock'; q.o.visible = kind !== 'rock'; q.g.visible = q.ring.visible = true; { const A = q.ring.geometry.attributes, P = A.position; for (let i = 0; i < P.count; i++) { const a = s + (A.uv.getY(i) - .5) * 3, b = u + (A.uv.getX(i) - .5) * 3; pos(a, b, 0, t1); P.setXYZ(i, t1.x, ground(a, b) + .09, t1.z); } P.needsUpdate = true; } snd.whoosh(kind === 'rock' ? .5 : .8);
  }
  function stepBalls(dt) {
    const r = H.me(); for (const q of balls) { if (!q.on) continue; q.t += dt; const k = Math.min(1, q.t / q.tf); q.g.position.lerpVectors(q.a, q.b, k); q.g.position.y += q.arc * 4 * k * (1 - k); q.r.rotation.x += dt * 7; q.r.rotation.z += dt * 4; q.ring.material.uniforms.t.value = k;
      if (q.kind !== 'rock' && Math.random() < dt * 90) { t4.set((Math.random() - .5) * 2, Math.random() * 1.5, (Math.random() - .5) * 2); H.dust.add(q.g.position, t4, .5 + Math.random() * .5, .35, FIRE, .9); if (Math.random() < .3) H.dust.add(q.g.position, t4, .9, .8, SMK, .5); }
      if (k >= 1) { q.on = 0; q.g.visible = q.ring.visible = false; const near = Math.abs(r.s - q.s) < 26; if (q.kind === 'rock') { spark(q.b, 16, 9, .8, .7, K.P(q.s).dust, .8); if (near) { snd.play('body', .7, .7); snd.thump(.7); H.shake(.5); } } else { flash(q.b, 5, .22, [5, 1.7, .3]); spark(q.b, 14, 10, .6, .5, FIRE); spark(q.b, 8, 5, 1.5, 1, SMK, .6); if (near) { snd.play('boom', .55, 1.3); H.shake(.6); } }
        for (const o of all()) if (Math.abs(o.s - q.s) < 2.7 && Math.abs(o.u - q.u) < 1.25 && o.y - ground(o.s, o.u) < 1.6) harm(o, .62, .3); } }
  }
  function hurt(k) { const r = H.me(); if (tt - hurtT < .8 || r.down || r.ghost > 0 || r.done) return; hurtT = tt; r.v *= k; red = 1; mult = 1; streak = 0; combo = 0; H.shake(1.5); H.kick(1); H.freeze(.05); snd.play('body', 1, .85); snd.thump(1); navigator.vibrate?.([60, 30, 60]); }
  function harm(o, k, fall) { // 누구든 맞는다. 컴퓨터 선수는 비틀거리며 느려지고, 세게 맞으면 넘어진다
    if (o === H.me()) return hurt(k); if (tt - (o.bitT ?? -9) < 2.5 || !can(o)) return; o.bitT = tt; bites++; const d = Math.abs(o.s - H.me().s), g = clamp(1.1 - d / 70, 0, 1); pos(o.s, o.u, 0, t1); t1.y = o.y + 1; flash(t1, 2.6, .16, [5, 1.4, .3]); spark(t1, 12, 7, .35, .5, FIRE); spark(t1, 6, 4, .9, .8, K.P(o.s).dust, .7);
    if (g) { snd.play('body', .7 * g, 1); snd.thump(.6 * g); } if (Math.random() < fall) { falls++; H.knock(o); } else { o.v *= mix(k, 1, .6); o.vu += (Math.random() < .5 ? -1 : 1) * 2.4; } }
  // ── 괴물 나오는 자리: 맵마다 늘 같다 ──
  const shut = s => (K.MAP.tunnels || []).some(([a, b]) => s > a - 12 && s < b + 12) || !!K.MAP.dark && K.MAP.dark(s) > .25, clear = (a, b) => { for (let s = a; s <= b; s += 6) if (shut(s)) return false; return true; }, ramp = s => K.RAMPS.some(q => s > q.s - q.len - 16 && s < q.s + 26);
  function build(id) {
    waves = []; const rn = K.rnd([...id].reduce((a, c) => a * 33 + c.charCodeAt(0) & 0xfffff, 11) + 5), F = K.FINISH; boss = null;
    { let bA = 0, bB = 0, a = F * .45; for (let s = a; s <= F - 50; s += 6) { if (shut(s)) a = s + 6; else if (s - a >= bB - bA) { bA = a; bB = s; } } if (bB - bA > 330) boss = { a: Math.max(bA, bB - 620), b: bB }; } // 굴이 없는 마지막 긴 길
    const F2 = boss ? boss.a - 40 : F - 90; let n = 0, s = 175; while (s < F2) {
      const k = s / F, x = rn(), sky = clear(s - 60, s + 175), side = rn() < .5 ? -1 : 1, add = (kind, o = {}) => waves.push({ s: s + (o.ds || 0), kind, side: o.side || side, run: o.run ?? rn() < .6, r: rn() });
      const big = sky && clear(s - 6, s + 6) && !ramp(s) && right(s) - left(s) > 4.2; if (n < 2) add('hound', { run: true }); else if (n === 2 && sky) add('wing'); else if (big && (x < .2 + k * .12 || n === 5)) { add('giant'); if (k > .5 && rn() < .5) add('wing', { ds: 30 }); }
      else if (sky && x < .58) { add('wing'); if (k > .3 && rn() < .55) add('wing', { side: -side, ds: 14 }); if (k > .6 && rn() < .4) add('hound', { ds: 24, run: true }); }
      else { add('hound'); if (rn() < .35 + k * .5) add('hound', { side: -side, ds: 12 }); if (k > .55 && rn() < .5) add('hound', { ds: 28 }); }
      n++; s += n % 4 === 0 ? 165 : 84 + rn() * 34;
    }
    waves.sort((a, b) => a.s - b.s);
  }
  function reset() { shells.clear(); bites = falls = 0; for (const o of H.riders()) o.bitT = -9; for (const e of live) drop(e); live = []; for (const b of balls) { b.on = 0; b.g.visible = b.ring.visible = false; } wi = 0; if (boss) boss.e = null, boss.done = 0; score = kills = combo = streak = 0; mult = 1; ammo = MAG; rel = cool = rec = red = 0; lock = null; hurtT = -9; dist0 = 0; placeG = 0; trig = 0; ptr.down = 0; ptr.t = -9; tt = 0; for (const q of [...fl.L, ...tr.L]) q.l = 0; for (const p of pops) p.l = 0, p.e.style.opacity = 0; hud(true); }
  function drop(e) { e.m.g.visible = false; e.gone = 1; free[e.kind].push(e.m); }
  function spawn(w) {
    const m = free[w.kind].pop(); if (!m) return null; const e = { m, kind: w.kind, w, hp: HP[w.kind][H.diff()], t: 0, st: 0, sd: w.r * 10, s: w.s, u: 0, y: 0, yaw: 0, hit: 0, look: 0, dead: 0, p: v(), full: HP[w.kind][H.diff()] }; m.g.visible = true; m.g.scale.setScalar(SCALE[w.kind]); m.u.burn.value = 0; m.u.hitK.value = 0; m.mesh.castShadow = true; const r = H.me();
    if (w.kind === 'hound') { e.run = w.run; e.u = clamp(w.side * 9, left(e.s) + .5, right(e.s) - .5); e.s = Math.max(w.s, r.s + 70); e.y = ground(e.s, e.u); e.yaw = e.run ? 0 : Math.PI; }
    if (w.kind === 'wing') { e.d = 100; e.h = 14; e.u = w.side * 12; e.yaw = Math.PI; }
    if (w.kind === 'giant') { e.u = w.side < 0 && !0 ? left(e.s) + 1 : K.open(e.s) ? left(e.s) + 1 : right(e.s) - 1; e.y = ground(e.s, e.u); e.yaw = Math.PI; e.next = 1.1; }
    if (w.kind === 'dragon') { e.d = -34; e.h = 9; e.u = 3; e.yaw = 0; e.next = 3.4; }
    if (w.kind !== 'wing') snd.roar(w.kind, w.kind === 'dragon' ? 1 : w.kind === 'giant' ? .8 : .45); else snd.roar('wing', .5); live.push(e); return e;
  }
  const DUST = [.35, .3, .25];
  function act(e, dt) {
    const r = H.me(), m = e.m, D = H.diff(); e.t += dt; e.hit = Math.max(0, e.hit - dt * 9); m.u.hitK.value = e.hit * (e.kind === 'dragon' ? .22 : .5); let po = {}, ds;
    if (e.dead) { // 쓰러짐: 힘을 잃고 구르거나 떨어지며 타 없어진다
      e.dead += dt; const k = e.dead, L = e.kind === 'dragon' ? 2.6 : e.kind === 'giant' ? 1.5 : .85; e.vs *= Math.exp(-2.4 * dt); e.s = Math.min(K.L - 3, e.s + e.vs * dt); e.vy -= 15 * dt; e.y += e.vy * dt; const g = ground(e.s, clamp(e.u, left(e.s), right(e.s))) + (e.kind === 'dragon' ? 1.3 : e.kind === 'wing' ? .3 : 0); if (e.y < g) { e.y = g; if (e.vy < -5 && !e.th) { e.th = 1; snd.thump(e.kind === 'hound' ? .5 : 1); H.shake(e.kind === 'dragon' ? 1.6 : e.kind === 'giant' ? .8 : .2); } e.vy *= -.25; }
      m.u.burn.value = ss(L * .3, L, k); if (Math.random() < dt * 40) { m.at('chest', t1); spark(t1, 1, 3, .3, .6, EMB); } if (e.kind === 'dragon' && Math.random() < dt * 7) { m.at('chest', t1).add(t4.set((Math.random() - .5) * 5, (Math.random() - .5) * 3, (Math.random() - .5) * 5)); flash(t1, 5 + Math.random() * 4, .25, [5, 1.6, .3]); spark(t1, 10, 12, .6, .7, FIRE); snd.play('boom', .5, .8 + Math.random() * .6); H.shake(.6); }
      if (e.kind === 'hound') { e.roll = (e.roll || 0) + dt * 9 * Math.max(0, 1 - k); po = { run: .2, hurt: 1 }; } else if (e.kind === 'wing') { e.roll = (e.roll || 0) + dt * 8 * Math.max(0, 1 - k); po = { flap: .2, hurt: 1 }; } else if (e.kind === 'giant') { e.pitch = -1.5 * Math.min(1, k * k * 1.7); po = { roar: 1 - k * .5, hurt: 1 }; if (k > .72 && !e.th) { e.th = 1; m.at('chest', t1); spark(t1, 18, 9, 1.4, .8, DUST, .7); snd.play('boom', .6, .6); snd.thump(1); if (Math.abs(e.s - r.s) < 60) H.shake(.9); } } else po = { fall: Math.min(1, k), roar: 1, hurt: 1 };
      put(e); m.pose(e.t, po); if (k > L) return false; return true;
    }
    if (e.kind === 'hound') {
      e.tg ??= prey(-22, 70, .8); const m0 = r; { const r = mark1(e); ds = e.s - r.s; const l = left(e.s) + .5, h = right(e.s) - .5;
      if (e.run && !e.st) { const npc = r !== m0, want = npc ? Math.max(4, 13 - e.t * 5) : Math.max(6, 18 - e.t * 2.2 * (1 + D * .15)), sp = clamp(r.v * .96 + (want - ds) * .9, 4, 40); e.sp = ease(e.sp ?? 14, sp, 3, dt); e.s += e.sp * dt; e.u = ease(e.u, clamp((l + h) / 2 + Math.sin(e.t * 1.5 + e.sd) * (h - l) * .4, l, h), 2.2, dt); e.yaw = ease(e.yaw, 0, 6, dt); if (ds < 9 && e.t > (npc ? .7 : 1.5)) { e.st = 1; snd.roar('hound', .5); } }
      else if (e.st) { e.sp = ease(e.sp, r.v * .96 - 9, 5, dt); e.s += e.sp * dt; e.u += clamp(r.u - e.u, -1, 1) * (2 + D * .7) * dt; e.yaw = ease(e.yaw, Math.PI, 9, dt); }
      else { e.sp = ease(e.sp ?? 0, 9 + D * 2, 2, dt); e.s -= e.sp * dt; e.u = clamp(e.u + clamp(r.u - e.u, -1, 1) * (1.6 + D * .7) * dt, l, h); }
      e.y = ease(e.y, ground(e.s, e.u), 25, dt); const bite = ss(14, 4, Math.abs(ds)) * (ds > -2 ? 1 : 0); po = { run: Math.min(1, .4 + Math.abs(e.sp) / 14), bite, leap: ds < 5 && ds > -1 && (e.st || !e.run) ? .6 : 0, look: e.run && !e.st ? .9 * Math.sin(e.t * 1.7) : 0, hurt: e.hit * .6 }; if (Math.random() < dt * 14) { pos(e.s, e.u, 0, t1); t1.y = e.y + .1; t4.set((Math.random() - .5) * 2, 1, (Math.random() - .5) * 2); H.dust.add(t1, t4, .5, .5, K.P(e.s).dust, .4); }
      }
      for (const o of all()) { const d = e.s - o.s; if (d < 1.7 && d > -1 && Math.abs(e.u - o.u) < .95 && o.y - e.y < 1.3 && tt - (o.bitT ?? -9) > 2.5) { harm(o, .7, .1); if (o === m0) { kill(e, true); return true; } e.tg = m0; e.st = e.run = 1; e.sp = o.v; break; } } ds = e.s - m0.s; if (ds < -9) return false; // 남을 문 짐승은 다음에 나를 노린다
    } else if (e.kind === 'wing') {
      const mid = (left(r.s + 25) + right(r.s + 25)) / 2; if (e.st === 0) { const k = ss(0, 1.7, e.t); e.d = mix(100, 20, k); e.h = mix(12, 3.4, k); e.u = mix(e.w.side * 12, mid + e.w.side * 1.6, k); if (e.t > 1.7) { e.st = 1; e.t0 = e.t; } }
      else if (e.st === 1) { const q = e.t - e.t0; e.yaw = ease(e.yaw, Math.PI, 5, dt); e.d = ease(e.d, 17 + 2.5 * Math.sin(q * 1.3 + e.sd), 2, dt); e.h = 3.2 + .6 * Math.sin(q * 2.1 + e.sd); e.u = ease(e.u, mid + Math.sin(q * 1.6 + e.sd) * 2.6, 2.4, dt); e.tn ??= prey(2, 55, .8); if (q > (!e.n && e.tn !== r ? .7 : 3.1 - D * .6)) { e.tg = e.n ? r : e.tn; e.st = 2; e.t0 = e.t; e.u0 = e.u; e.uT = e.tg.u + e.tg.vu * .3; e.h0 = e.h; e.d0 = e.d; snd.roar('wing', .8); } }
      else if (e.st === 2) { const q = mark1(e), of = q.s - r.s, k = (e.t - e.t0) / (1.15 - D * .12); e.uT = ease(e.uT, q.u, .9, dt); e.d = mix(e.d0, of + (of > e.d0 ? 1 : -1), k * k * .55 + k * .45); e.yaw = ease(e.yaw, of > e.d0 ? 0 : Math.PI, 7, dt); e.h = mix(e.h0, 1.35, ss(0, .8, k)); e.u = mix(e.u0, e.uT, ss(0, .75, k)); if (Math.abs(e.d - of) < 1.6 || k > 1) { const ok = Math.abs(e.u - q.u) < 1.05 && q.y - ground(q.s, q.u) < 2; if (q === r) { if (ok) { hurt(.66); kill(e, true); return true; } e.st = 3; snd.whoosh(.8); } else { if (ok) harm(q, .7, .18); e.st = 1; e.n = 1; e.t0 = e.t - .8; } } }
      else { e.d -= 16 * dt; e.h += 7 * dt; if (e.d < -14) return false; }
      e.s = clamp(r.s + e.d, 1, K.L - 3); e.y = K.base(e.s) + mix(ground(e.s, clamp(e.u, left(e.s), right(e.s))) - K.base(e.s), 0, .3) + e.h; ds = e.d; po = { dive: e.st === 2 ? ss(0, .3, e.t - e.t0) : 0, bite: e.st === 2 ? 1 : 0, hurt: e.hit * .6 };
    } else if (e.kind === 'giant') {
      ds = e.s - r.s; e.next -= dt; if (e.t < .5 && !e.tg) { e.tg = prey(-20, ds - 15, .8); if (e.tg !== r) e.next = .45; } if (e.thr) { const a = e.thr; e.thr += dt / 1.05; if (a < .58 && e.thr >= .58) { e.m.at('ahR', t1); const q = mark1(e); lob(t1, 'rock', clamp((e.s - q.s) / 60, .75, 1.25), 0, q); if (q !== r) e.next *= .55; } if (e.thr >= 1) e.thr = 0; } else if (e.next < 0 && ds > 22 && ds < 108) { e.thr = .001; e.tg = e.n && e.tg !== r ? prey(-20, ds - 15, .3) : e.n ? prey(-20, ds - 15, .85) : mark1(e); e.n = 1; e.next = 1.9 - D * .25; snd.roar('giant', .4); }
      e.look = ease(e.look, clamp((r.u - e.u) * .1, -.5, .5), 3, dt); const slam = ds < 16 && ds > -3 ? Math.sin(clamp((16 - ds) / 16, 0, 1) * Math.PI) : 0; po = { thr: e.thr || 0, roar: e.t < 1 ? Math.sin(e.t * Math.PI) : 0, look: e.look, hurt: e.hit * .7, slam: e.thr ? 0 : slam }; for (const o of all()) if (Math.abs(e.s - o.s) < 1.6 && Math.abs(e.u - o.u) < 1.35) harm(o, .5, .5); if (ds < -9) return false;
    } else { // 두목: 뒤에서 머리 위로 날아와 앞을 막고 불덩이를 던진다
      const q = e.t, lead = 23; if (e.st === 0) { e.d = mix(-34, lead + 9, ss(0, 2.1, q)); e.h = mix(9, 5.2, ss(.8, 2.4, q)); e.u = 3 * (1 - ss(.4, 2, q)); if (q > 1.7) e.yaw = ease(e.yaw, Math.PI, 3.2, dt); if (q > 3) { e.st = 1; snd.roar('dragon', 1); } } else if (e.st === 1) { e.d = ease(e.d, lead + 3 * Math.sin(q * .7), 1.5, dt); e.h = 5 + .9 * Math.sin(q * .9); e.u = 3.4 * Math.sin(q * .62); e.yaw = ease(e.yaw, Math.PI, 5, dt); if (r.s > boss.b - 45 || r.done) { e.st = 2; e.t0 = q; } }
      else { e.h += (4 + (q - e.t0) * 14) * dt; e.d += 12 * dt; e.yaw = ease(e.yaw, 0, 3, dt); if (e.h > 55) return false; }
      e.next -= dt; if (e.sp0) { const a = e.sp0; e.sp0 += dt / .95; if (a < .7 && e.sp0 >= .7) { e.m.at('jaw', t1); const q = mark1(e); lob(t1, 'fire', 1.15 - D * .08, 0, q); if (q !== r) e.next *= .5; if (e.hp < e.full * .5) { lob(t1, 'fire', 1.3 - D * .08, 2.4); if (D) lob(t1, 'fire', 1.3 - D * .08, -2.4); } } if (e.sp0 >= 1) e.sp0 = 0; } else if (e.st === 1 && e.next < 0 && !r.down) { e.sp0 = .001; e.tg = prey(-14, 40, e.tg && e.tg !== r ? .25 : .85); e.next = (e.hp < e.full * .5 ? 1.9 : 2.5) - D * .2; }
      e.s = clamp(r.s + e.d, 1, K.L - 3); e.y = K.base(e.s) + e.h; ds = e.d; po = { spit: e.sp0 || 0, roar: e.st === 0 && q > 2.4 ? 1 : 0, hurt: e.hit, look: clamp((r.u - e.u) * -.03, -.2, .2) };
    }
    m.mesh.castShadow = ds < 42; put(e); m.pose(e.t + e.sd, po); return true;
  }
  function put(e) { const g = e.m.g; pos(e.s, e.u, 0, g.position); g.position.y = e.y; const pit = e.kind === 'hound' && !e.dead ? Math.atan2(ground(e.s + .8, e.u) - ground(e.s - .8, e.u), 1.6) * Math.cos(e.yaw) : 0; g.rotation.set(-pit + (e.pitch || 0), Math.PI - K.head(e.s) + e.yaw, e.roll || 0, 'YXZ'); if (e.roll) g.position.y += e.kind === 'hound' ? .5 * Math.abs(Math.sin(e.roll / 2)) : 0; g.updateMatrixWorld(true); aimOf(e, e.p); }
  const aimOf = (e, o) => e.kind === 'dragon' ? e.m.at('chest', o) : e.kind === 'giant' ? e.m.at('chest', o) : o.copy(e.m.g.position).setY(e.m.g.position.y + AIMY[e.kind]);
  // ── 점수 ──
  const pops = Array.from({ length: 6 }, () => { const e = document.createElement('i'); e.className = 'pop'; $('#shootUi').append(e); return { e, l: 0, p: v() }; }); let pi = 0;
  const pop = (p, t, c) => { const q = pops[pi = (pi + 1) % pops.length]; q.p.copy(p); q.l = q.L = .85; q.e.textContent = t; q.e.dataset.c = c; };
  function gain(n, p) { const g = Math.round(n * mult / 5) * 5; score += g; if (p) pop(p, '+' + g, mult >= 3 ? 3 : mult >= 2 ? 2 : 1); }
  function kill(e, crash) {
    const r = H.me(); e.dead = .001; e.vs = e.kind === 'giant' ? 0 : r.v * (e.kind === 'hound' ? .75 : .55); e.vy = e.kind === 'giant' ? 0 : e.kind === 'hound' ? 4.5 : 2; if (lock === e) lock = null; const p = e.p, big = e.kind === 'giant' || e.kind === 'dragon';
    flash(p, big ? 11 : 4.5, big ? .34 : .2, [6, 2, .4]); spark(p, big ? 34 : 14, big ? 15 : 9, big ? .7 : .42, .7, FIRE); spark(p, big ? 12 : 5, 5, big ? 2 : 1.1, 1, SMK, .5); snd.play('boom', big ? 1 : .42, big ? .75 : 1.5); snd.roar(e.kind, big ? 1 : .6, true); if (crash) return;
    kills++; streak++; gain(e.kind === 'dragon' ? LAST : PTS[e.kind], p); mult = Math.min(3, 1 + streak * .5); combo = 5; r.boost = Math.min(1, r.boost + (big ? .4 : .1)); if (!r.down) r.v += big ? 2.5 : .7; H.shake(big ? 1 : .28); H.kick(big ? .8 : .22); H.freeze(e.kind === 'dragon' ? .35 : big ? .1 : .025); navigator.vibrate?.(big ? [40, 30, 90] : 18); if (e.kind === 'dragon') { snd.crowd('roar', 1.1); for (const b of balls) { b.on = 0; b.g.visible = b.ring.visible = false; } }
  }
  function damage(e, at) { e.hp--; e.hit = 1; spark(at, 5, 6, .22, .3, FIRE); flash(at, .9, .07, [5, 3, 1]); snd.tick(Math.min(12, streak * 2 + (e.full - e.hp))); mark = 1; if (e.kind === 'dragon') { const g = Math.round(PTS.dragon * mult / e.full); score += g; } if (e.hp <= 0) kill(e); }
  // ── 조준과 쏘기 ──
  let mark = 0; const nd = v(), CX = () => H.cam;
  const seen = e => { // 화면 안, 앞쪽, 굽이 뒤 벽에 가리지 않은 것
    if (e.dead || e.st === 3 || e.kind === 'dragon' && e.st !== 1) return null; const c = H.cam, d = t1.copy(e.p).sub(c.position), L = d.length(); if (L > 135 || L < 1.5) return null; nd.copy(e.p).project(c); if (nd.z > 1 || Math.abs(nd.x) > .97 || Math.abs(nd.y) > .97) return null;
    if (L > 40 && e.kind !== 'wing' && e.kind !== 'dragon') { const r = H.me(), s = (r.s + e.s) / 2; t2.copy(c.position).add(e.p).multiplyScalar(.5); pos(s, 0, 0, t3); const u = t2.sub(t3).dot(dirR(s, t3)); if (u < left(s) - 7 || u > right(s) + 7) return null; } return { x: nd.x, y: nd.y, L }; };
  function choose(px, py, wide) { // 손가락·마우스 자리에서 가장 가까운 괴물, 자리가 없으면 급한 괴물부터
    let b = null, bs = 1e9; const asp = H.cam.aspect, tf = Math.tan(H.cam.fov * Math.PI / 360); for (const e of live) { const q = seen(e); if (!q) continue; const rad = SIZE[e.kind] / q.L / tf; let c; if (px !== null) { const d = Math.hypot((q.x - px) * asp, q.y - py); if (d > rad + wide) continue; c = d - rad * .3; } else c = Math.hypot(q.x * Math.min(asp, 1.2), q.y) * .55 + q.L / 95 - (e === lock ? .22 : 0) - (q.L < 22 ? .4 : 0); if (c < bs) { bs = c; b = e; } } return b; }
  function aim(dt, playing) {
    const c = H.cam, hand = ptr.down || ptr.kind === 'mouse' && tt - ptr.t < 6, px = hand ? ptr.x : null, py = ptr.y, was = lock; lock = playing ? choose(px, py, ptr.kind === 'mouse' ? .07 : .17) : null; lockT = lock === was && lock ? lockT + dt : 0;
    if (lock) t2.copy(lock.p); else if (hand) t2.set(px, py, .5).unproject(c).sub(c.position).normalize().multiplyScalar(70).add(c.position); else { const r = H.me(), s = Math.min(K.L - 2, r.s + 42); pos(s, (left(s) + right(s)) / 2, 0, t2); t2.y = ground(s, 0) + 1.5; }
    if (lock) aimW.copy(t2); else aimW.lerp(t2, 1 - Math.exp(-14 * dt)); return hand; }
  function fire() {
    const r = H.me(), o = r.o; if (!o.piece) return; o.piece.updateWorldMatrix(true, false); const mz = o.piece.localToWorld(t3.copy(o.MUZZLE)).clone(); ammo--; cool = RATE; rec = 1; flashT = 1; flash(mz, .3 + Math.random() * .16, .055, [6, 3, .9]).mz = o; snd.shot(); H.kick(.05); { const p = o.piece.localToWorld(t1.copy(o.PORT)).clone(); dirR(r.s, t4).multiplyScalar(1.6 + Math.random() * .8); dirF(r.s, t2).multiplyScalar(r.v - .6 - Math.random()); t4.add(t2); t4.y += 2.1 + Math.random() * .8 + K.slope(r.s) * r.v; shells.add(p, t4); } if (ammo % 3 === 0) navigator.vibrate?.(8); let hitE = null;
    if (lock) { const L = lock.p.distanceTo(mz), ok = lockT > .07 && Math.random() < clamp((ptr.down || ptr.kind === 'mouse' && tt - ptr.t < 6 ? 1.35 : 1.12) - L / (lock.kind === 'giant' || lock.kind === 'dragon' ? 130 : 78), .16, 1); // 멀수록 빗나간다. 직접 겨누면 더 잘 맞는다
      t2.copy(lock.p); const j = SIZE[lock.kind] * (ok ? .45 : 1.9); t2.add(t4.set((Math.random() - .5) * j, (Math.random() - .5) * j * (ok ? 1 : 1.4), (Math.random() - .5) * j)); if (ok) hitE = lock; else t2.sub(mz).multiplyScalar(1.6).add(mz); } else t2.copy(aimW).add(t4.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(1.2)).sub(mz).multiplyScalar(1.3).add(mz);
    tracer(mz, t2, o); if (hitE) damage(hitE, t2.clone()); if (ammo <= 0) { rel = RELOAD; snd.reload(); }
  }
  // ── 한 걸음 ──
  function step(dt, playing) { // dt: 느린 장면이 곱해진 시간
    tt += dt; const r = H.me(); if (playing && !r.done) { dist0 = Math.max(dist0, r.s - 11.5);
        while (wi < waves.length && r.s > waves[wi].s - FAR[waves[wi].kind]) { const w = waves[wi]; if (live.filter(e => !e.dead).length < 4 && r.s < w.s - 20 && !r.down) spawn(w); wi++; }
        if (boss && !boss.done && r.s > boss.a && !r.down) { boss.done = 1; boss.e = spawn({ kind: 'dragon', s: r.s, side: 1, r: .3 }); snd.crowd('cheer', .4); } }
    for (let i = live.length - 1; i >= 0; i--) if (!act(live[i], dt)) { if (lock === live[i]) lock = null; drop(live[i]); live.splice(i, 1); } stepBalls(dt);
    if (combo > 0 && !(boss?.e && !boss.e.dead && !boss.e.gone)) { combo -= dt; if (combo <= 0) { mult = 1; streak = 0; } }
    const can = playing && !r.down && !r.done; aim(dt, can); cool -= dt; if (rel > 0) { rel -= dt; if (rel <= 0) { ammo = MAG; snd.reload(1); } } else if (can && (trig || ptr.down) && cool <= 0) fire();
  }
  function frame(dt, playing) { // 화면에 그리기 직전
    rec = ease(rec, 0, 16, dt); mark = Math.max(0, mark - dt * 7); red = ease(red, 0, 3.2, dt); tickGlow(tt); const r = H.me(), o = r.o;
    if (o.piece) { const A = o.aimS; A.on = playing || H.state() === 'menu'; o.g.updateMatrixWorld(); t1.copy(aimW); if (!playing) t1.set(0, 1.5, 30).applyMatrix4(o.g.matrixWorld); o.piece.getWorldPosition(t2); t1.sub(t2).normalize().applyQuaternion(q1.copy(o.g.quaternion).invert()); if (t1.z < .35) { t1.z = .35; t1.normalize(); } A.d.lerp(t1, 1 - Math.exp(-22 * dt)).normalize(); A.rec = rec; A.lk = rel > 0 && rel > RELOAD * .12 ? 1 : 0; shells.step(dt); A.low = rel > 0 ? Math.sin(clamp(1 - rel / RELOAD, 0, 1) * Math.PI) : 0; }
    fl.L.forEach((q, i) => { if (q.mz && q.l > 0) muzzle(q.mz, q.p); q.l -= dt; const k = clamp(q.l / q.L, 0, 1); fl.o.setXYZW(i, q.p.x, q.p.y, q.p.z, k > 0 ? q.s * (1.25 - k * .45) : 0); fl.c.setXYZW(i, q.c[0] * k, q.c[1] * k, q.c[2] * k, q.r); }); fl.o.needsUpdate = fl.c.needsUpdate = true;
    tr.L.forEach((q, i) => { if (q.l && q.o) muzzle(q.o, q.a); q.l = Math.max(0, q.l - dt * 15); tr.a.setXYZW(i, q.a.x, q.a.y, q.a.z, q.l); tr.b.setXYZW(i, q.l ? q.b.x : q.a.x, q.l ? q.b.y : q.a.y, q.l ? q.b.z : q.a.z, 0); }); tr.a.needsUpdate = tr.b.needsUpdate = true; hud();
  }
  // ── 화면 글자 ──
  const el = { sc: $('#score b'), mu: $('#score i'), x: $('#cross'), f: $('#fire'), red: $('#red'), bb: $('#boss'), bi: $('#boss i') }; let last = {};
  const set = (k, x, f) => { if (last[k] !== x) { last[k] = x; f(x); } };
  const total = () => Math.floor(score + dist0);
  function hud(force) { if (force) last = {}; set('s', total(), x => el.sc.textContent = x.toLocaleString()); set('m', mult, x => { el.mu.textContent = x > 1 ? '×' + x : ''; el.mu.dataset.c = x >= 3 ? 3 : x >= 2 ? 2 : 1; el.mu.classList.remove('b'); void el.mu.offsetWidth; el.mu.classList.add('b'); }); set('a', rel > 0 ? Math.round((1 - rel / RELOAD) * 30) / 30 : ammo / MAG, x => el.f.style.setProperty('--b', x)); set('r', rel > 0, x => el.f.classList.toggle('rel', x)); set('red', Math.round(red * 25) / 25, x => el.red.style.opacity = x);
    const b = boss?.e, bo = !!b && !b.gone && !b.dead && b.st === 1; set('bo', bo, x => el.bb.classList.toggle('on', x)); if (bo) set('bh', b.hp / b.full, x => el.bi.style.width = x * 100 + '%');
    const W = innerWidth, Hh = innerHeight; let X = 0, Y = 0, sz = 34; nd.copy(aimW).project(H.cam); X = (nd.x * .5 + .5) * W; Y = (-nd.y * .5 + .5) * Hh; if (lock) { const q = lock.p.distanceTo(H.cam.position); sz = clamp(SIZE[lock.kind] / q / Math.tan(H.cam.fov * Math.PI / 360) * Hh * 1.25, 34, 170); } el.sz = ease(el.sz || 34, sz, 14, .016); el.x.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; el.x.style.setProperty('--z', el.sz.toFixed(1) + 'px'); set('lk', !!lock, x => el.x.classList.toggle('lock', x)); set('mk', Math.round(mark * 8) / 8, x => el.x.style.setProperty('--m', x));
    for (const p of pops) { if (p.l <= 0) continue; p.l -= .016; const k = clamp(p.l / p.L, 0, 1); nd.copy(p.p).project(H.cam); if (nd.z > 1) { p.l = 0; p.e.style.opacity = 0; continue; } const x = clamp((nd.x * .5 + .5) * W, 40, W - 40), y = clamp((-nd.y * .5 + .5) * Hh, 90, Hh - 60) - (1 - k) * 46; p.e.style.transform = `translate(${x | 0}px,${y | 0}px) translate(-50%,-50%) scale(${(k > .85 ? 1 + (k - .85) * 5 : 1).toFixed(2)})`; p.e.style.opacity = p.l <= 0 ? 0 : Math.min(1, k * 2.5); } }
  // ── 누르기 ──
  const spot = e => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = 1 - e.clientY / innerHeight * 2; ptr.t = tt; ptr.kind = e.pointerType; }; let pid = null;
  const cv = $('#c'); cv.addEventListener('pointerdown', e => { if (!on || pid !== null || e.button > 0) return; pid = e.pointerId; spot(e); ptr.down = 1; }); addEventListener('pointermove', e => { if (on && (e.pointerId === pid || e.pointerType === 'mouse')) spot(e); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === pid) { pid = null; ptr.down = 0; } });
  const hold = x => { trig = x; if (x && ptr.kind === 'mouse') ptr.t = -9; el.f.classList.toggle('on', !!x); }; el.f.addEventListener('pointerdown', e => { e.preventDefault(); try { el.f.setPointerCapture(e.pointerId); } catch { } hold(1); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.f.addEventListener(n, () => hold(0));
  addEventListener('keydown', e => { if (!on || e.repeat) return; if (e.code === 'KeyF' || e.code === 'KeyX' || e.code === 'ControlRight') hold(1); if (e.code === 'KeyR' && !rel && ammo < MAG) { rel = RELOAD; snd.reload(); } }); addEventListener('keyup', e => { if (e.code === 'KeyF' || e.code === 'KeyX' || e.code === 'ControlRight') hold(0); }); addEventListener('blur', () => { hold(0); pid = null; ptr.down = 0; });
  H.scene.add(root);
  return {
    root, get on() { return on; }, set on(x) { on = root.visible = x; if (!x) { for (const e of live) drop(e); live = []; } }, get total() { return total(); }, get kills() { return kills; }, get firing() { return cool > 0 && rec > .1 ? 1 : 0; }, get waves() { return waves; }, get live() { return live; }, get boss() { return boss; }, get lock() { return lock; }, balls, hold, ptr,
    async load() { if (ready) return; await loadMonsters(H.W0().T.rock_n); for (const k in POOL) { free[k] = []; for (let i = 0; i < POOL[k]; i++) { const m = makeMonster(k); m.g.visible = false; root.add(m.g); free[k].push(m); } } ready = true; },
    build, reset, step, frame, place(n) { const g = PLACE[n - 1] || 0; score += g - placeG; placeG = g; hud(); return g; },
    // 다른 폰의 선수가 쏘는 모습
    other(r) { const o = r.o; if (!o.piece) return; o.piece.updateWorldMatrix(true, false); const a = o.piece.localToWorld(t3.copy(o.MUZZLE)).clone(); flash(a, .4, .05, [6, 3, .9]).mz = o; dirF(r.s, t2).multiplyScalar(45).add(a); t2.y += K.slope(r.s) * 45 + 1; tracer(a, t2, o); },
    warm(x) { for (const k in free) free[k].forEach((m, i) => { m.g.visible = x; if (x) { const r = H.me(); pos(r.s + 18 + i * 3, 0, 0, m.g.position); m.g.position.y += 2; m.pose(0, {}); } }); balls.forEach((b, i) => { b.g.visible = b.ring.visible = x; if (x) { pos(H.me().s + 12, i - 2, 1, b.g.position); } }); }, // 미리 그려 둔다
    avoid(r, w) { for (const q of balls) if (q.on && q.s > r.s - 1 && q.s - r.s < 45) { q.dg ||= new Map(); if (!q.dg.has(r)) q.dg.set(r, Math.random() < [.25, .4, .55][H.diff()]); if (q.dg.get(r) && Math.abs(q.u - w) < 1.9) w = r.u >= q.u && q.u + 2 < right(q.s) - .6 || q.u - 2 < left(q.s) + .5 ? q.u + 2 : q.u - 2; } for (const e of live) if (e.kind === 'giant' && !e.dead && e.s > r.s && e.s - r.s < 40) return e.u < 0 ? Math.max(w, e.u + 2) : Math.min(w, e.u - 2); return w; },
    dev: { get bites() { return bites; }, get falls() { return falls; }, spawn, live: () => live, kill, set ammo(x) { ammo = x; }, state: () => ({ score, mult, kills, ammo, rel, lock: lock?.kind, live: live.map(e => [e.kind, e.st, e.hp, Math.round(e.s - H.me().s)]) }) },
  };
}
