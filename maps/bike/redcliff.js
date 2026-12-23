// 붉은 절벽: 해 뜰 녘, 붉은 사암 절벽 허리에 난 바위 턱 길. 왼쪽은 솟은 벽(곳곳에 머리 위로 튀어나온 처마 바위), 오른쪽은 안개 낀 골짜기로 뚝 떨어진다. 벽에서 흘러내린 물이 길을 가로질러 낭떠러지로 쏟아진다
import * as THREE from 'three';
import * as K from '../../track.js';
import { v, gorge } from '../../kit.js';
import { sunAt } from '../../look.js';
const { mix, ss, clamp, ns, fbm, pos, left, right, ground, base } = K;
const C = (r, g, b) => new THREE.Color(r, g, b);
const VY = -720; // 골짜기 바닥
const OPEN = [[150, 2290]]; // 오른쪽 낭떠러지
const OVH = [[250, 335], [600, 700], [1000, 1070], [1410, 1520], [1890, 1965], [2190, 2235]]; // 머리 위 처마 바위
export const WATER = [[410, 445], [820, 858], [1225, 1262], [1630, 1668], [2105, 2142]]; // 길을 건너는 물
const win = (L, s, e = 7) => { let k = 0; for (const [a, b] of L) k = Math.max(k, ss(a - e, a + e, s) * (1 - ss(b - e, b + e, s))); return k; };
const oR = s => win(OPEN, s), ovk = s => win(OVH, s, 9), wk = s => win(WATER, s, 3);
export const def = {
  id: 'redcliff', L: 2500, finish: 2380, sun: sunAt(50, 25), Z: {}, rocks: false,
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
    { dust: [.7, .53, .41], da: .4, rate: 40, bob: 1, snd: 1,
      look: { top: C(.16, .27, .47), mid: C(.47, .53, .62), hor: C(1.05, .8, .58), fog: C(.7, .65, .61), fd: .00042, fh: .0016, fs: .75, glow: .7, hs: C(.7, .76, .9), hg: C(.52, .36, .26), hi: 1.1, sun: C(1, .79, .56), si: 4.4, cloud: .55, star: 0, ex: .88, env: .8 } }],
  tunnels: [],
  dn: s => oR(s) * .8,
  warm: [20, 300, 430, 650, 840, 1030, 1240, 1460, 1650, 1920, 2120, 2370],
};

export async function build(k, scene, tick) {
  await k.need('cliff_c cliff_n wood_c wood_n');
  const { T, add, tri, flat, ribbon, big, people, bushes, boulders, trees, verge, card, bill, time } = k;
  const G = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); scene.add(g); return g; }); // 3: 늘 보임
  const R = K.rnd(6113), rr = (a, b) => a + (b - a) * R(), L = def.L, F = def.finish, grp = s => s < 850 ? 0 : s < 1700 ? 1 : 2;
  const kav = new Float32Array(L + 2); { const c = []; for (let s = 0; s <= L + 1; s++) c.push(K.curv(s)); for (let s = 0; s <= L + 1; s++) { let a = 0, n = 0; for (let q = -60; q <= 60; q += 4) { a += c[clamp(s + q, 0, L + 1)]; n++; } kav[s] = a / n; } }
  const ext = (s, sd) => { const q = kav[clamp(Math.round(s), 0, L + 1)] * sd; return q > 0 ? clamp(.6 / q, 25, 700) : 700; }, far = (s, sd, A) => { const e = ext(s, sd); return e * Math.tanh(A / e); };
  // 색: 주황 사암에 가로 줄무늬, 물 흐른 자리는 검게 젖는다
  const SAND = [.84, .52, .39], PALE = [1.04, .82, .68], DARK = [.36, .24, .19];
  const strata = (s, h) => ss(.3, .75, ns(h * .55 + fbm(s * .015, h * .05, 2) * 1.4, 3) * .5 + .5);
  const rockC = (s, h, sh = 1) => { const b = strata(s, h), n = fbm(s * .05 + 2, h * .08, 3), wet = wk(s) * ss(-1, 3, h) * .6 + ss(.55, .8, fbm(s * .09 + 7, 1, 2)) * .35; return [0, 1, 2].map(i => mix(mix(SAND[i], PALE[i], b * .7) * (.88 + n * .3), DARK[i], wet) * sh); };
  const forest = { c: T.wood_c, n: T.wood_n, k: 1 / 60, tint: [1, 1.02, .8] }, rock = tri({ c: T.cliff_c, n: T.cliff_n, k: .115, bump: 1.5, hue: .8, side: THREE.DoubleSide });
  // 길 오른쪽 끝: 바위가 떨어져 나간 자리처럼 들쭉날쭉하다
  const er = s => right(s) + .7 + (ns(s * .45, 3) * .3 + ns(s * 1.6, 8) * .14) * oR(s) * (1 - wk(s)), el = s => left(s) - .7 - (ns(s * .6, 5) * .5 + .5) * .35;
  const Ht = s => 16 + 34 * (fbm(s * .004 + 3, .5, 3) * .5 + .5) + 18 * ovk(s);
  // 왼쪽 벽: 먼 위쪽 → 벽 꼭대기 → 처마 끝 → 처마 밑 → 길가 벽 밑동
  const wallK = (s, j) => {
    const l = left(s) - .7, g0 = ground(s, l) - base(s), H = Ht(s), o = ovk(s), ov = 2.4 + .5 * fbm(s * .05, 2, 2), n = (q, a = .45) => -Math.abs(fbm(s * .14 + j * 3.1, q, 2)) * a;
    const P = [[l - 380, H + 90], [l - 150, H + 34], [l - 50, H + 10], [l - 14, H + 2.5], [l - 4.5, H], [l - 2.6 + n(1, 1), H * .62], [l - 1.5 + n(2), mix(H * .32, 7.6, o)],
      [mix(l - .9 + n(3), l + ov - .35, o), mix(5.4, 5.9, o)], [mix(l - .75, l + ov, o), mix(4.5, 4.7, o)], [mix(l - .55 + n(4), l + ov * .45, o), mix(3.5, 4.05, o)],
      [mix(l - .32 + n(5, .25), l - 1.1, o), mix(1.9, 3.3, o)], [mix(l - .18, l - 1.15, o), mix(.6, 1.3, o)], [l, -.06]][j];
    const u = j < 5 ? l - far(s, -1, l - P[0]) : P[0], y = j < 4 ? g0 + P[1] + fbm(s * .008, j, 3) * 24 * ss(2, 0, j) : g0 + P[1], sh = j >= 8 && j <= 11 ? mix(1, .55, o) : j === 12 ? .8 : 1;
    return [u, y, P[1], sh, H];
  };
  const SUB = 4, NW = 5 + 8 * SUB, wallP = (s, i) => {
    const j = i < 5 ? i : 4 + (i - 4) / SUB, a = wallK(s, Math.floor(j)), b = wallK(s, Math.min(12, Math.floor(j) + 1)), t = j % 1, h = mix(a[2], b[2], t), H = a[4], sh = mix(a[3], b[3], t);
    const lay = ns(h * .62 + fbm(s * .02, h * .06, 2) * 1.6, 11) * .5 + .5, cr = Math.pow(1 - Math.abs(ns(s * .11 + h * .015, 6)), 7), d = i < 5 ? 0 : ss(.15, 1.4, h) * (1 - ss(H - 3, H, h)) * ((1 - ss(.35, .6, lay)) * .75 + Math.abs(fbm(s * .19, h * .24, 3)) * 1.5 + cr * 1.6), e = i > 4 + SUB * 7 ? (ns(s * .6, 5) * .5 + .5) * .35 * ss(1.2, 0, h) : 0;
    return [mix(a[0], b[0], t) - d - e, mix(a[1], b[1], t), ...rockC(s, h, sh * (1 - Math.min(.45, d * .26)) * (.9 + .2 * lay))];
  };
  ribbon(G[3], rock, 0, L, 1.5, NW, wallP, { rel: 1, cast: 1 }); tick();
  // 길: 붉은 흙과 바위 턱
  const dirtM = flat({ c: T.sand_c, n: T.sand_n, rep: new THREE.Vector2(1 / 2.8, 1 / 2.8), bump: 1.5 });
  const NM = 9, road = (s, j) => { const q = j / (NM - 1), u = mix(left(s) - 1.15, er(s), q), m = Math.abs(q - .5) * 2, n = fbm(s * .05, u * .3, 2), w = wk(s), lane = ss(.4, 0, Math.abs(Math.abs(u) - .55)) * .07, e = (1 + lane - m * .1) * mix(1, .62, w); return [u, ground(s, u) - (m > .95 ? .06 : 0), ...[.98, .88, .98].map(x => x * (1 + n * .16) * e)]; };
  ribbon(G[3], dirtM, 0, L, 1.5, NM, road); tick();
  // 오른쪽: 길 끝 바위 턱에서 골짜기로 떨어지는 절벽
  const NR = 22, sideR = (s, j) => {
    const t = j / (NR - 1), Ab = 300 * t * t + ss(.85, 1, t) * 250, o = mix(oR(s), gorge(OPEN, s, Ab), ss(.02, .35, t)), r = er(s) - .7, g0 = ground(s, r + .7), Dc = Math.max(60, base(s) - VY);
    const h = -Dc * Math.pow(t, 1.35), Ac = -h * .2 + (j ? fbm(s * .05 + 9, h * .03, 4) * Math.min(18, -h * .25) + Math.abs(ns(h * .22, s * .02)) * Math.min(4, -h * .2) : 0) + ss(.8, 1, t) * 420, yc = g0 + h - (j ? .1 : 0);
    const yb = mix(g0 + .4 * ss(0, 2, Ab) - Ab * .1 + fbm(s * .01, Ab * .01, 3) * 8 * ss(4, 50, Ab), VY + 3, ss(.85, 1, t)), A = mix(Ab, Ac, o), y = mix(yb, yc, o);
    return [r + .7 + (j ? far(s, 1, A) : -.5), j ? y : y - .16, ...rockC(s, y - g0, 1 - .3 * ss(0, 300, -h))]; // 첫 줄은 길 밑으로 밀어 넣어 틈으로 하늘이 비치지 않게 한다
  };
  // 길 가까운 비탈은 붉은 모래흙, 멀리는 숲 무늬
  const NS = 10, hN = big(G[3], tri({ c: T.cliff_c, n: T.cliff_n, k: .055, bump: 1.7, hue: .9, top: { c: T.sand_c, n: T.sand_n, k: .3, tint: [.95, .9, .92] } }), 0, L, 2, NS, sideR), hF = big(G[3], tri({ c: T.cliff_c, n: T.cliff_n, k: .055, bump: 1.7, hue: .9, top: forest }), 0, L, 2, NR - NS + 1, (s, j) => sideR(s, j + NS - 1)), onR = (s, a) => { const u = right(s) + .7 + a; return (u < sideR(s, NS - 1)[0] ? hN : hF)(s, u); }; tick(); // 그물눈 위의 높이
  // 점프대: 흙을 다져 쌓은 둔덕
  const toes = [];
  for (const r of K.RAMPS) {
    toes.push(...k.mound(G[grp(r.s)], dirtM, r, (s, u) => k.shade(s > r.s - 1.3 ? [1.25, 1.12, 1.2] : [1.02, .92, 1.02], 1 + fbm(s * .1, u * .5 + 7, 3) * .16), (s, u, e) => [.98 * e, .87 * e, .95 * e]));
  }
  tick();

  // ── 물: 벽에서 흘러내려 길을 건너 낭떠러지로 쏟아진다. 흰 거품 줄이 물 따라 흐른다 ──
  const waterM = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: .16, metalness: 0, envMapIntensity: 1.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  waterM.customProgramCacheKey = () => 'water2'; waterM.onBeforeCompile = s => {
    s.uniforms.t = time; s.vertexShader = 'varying vec2 vQ;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvQ=uv;');
    s.fragmentShader = 'uniform float t;varying vec2 vQ;float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 p=vec2(vQ.x*.8-t*3.2,vQ.y*3.4);float f=n1(p*vec2(1.,1.3))*.6+n1(p*vec2(2.6,3.7)+7.)*.4,r=n1(p*vec2(3.,8.)+3.);f=smoothstep(.62,.92,f)*.6+smoothstep(.72,1.,r)*.16;float ed=vColor.r+(n1(vQ*vec2(.7,.5))-.5)*.75+(n1(vQ*vec2(2.1,2.6)+5.)-.5)*.28,e=smoothstep(.3,.5,ed);
      diffuseColor.rgb=mix(vec3(.2,.15,.12),vec3(.86,.83,.79),max(f,(1.-e)*.6));diffuseColor.a=mix(.34,.85,max(f,(1.-e)*.35))*smoothstep(.26,.36,ed);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec2 w=vec2(vQ.x*1.5-t*2.8,vQ.y*2.2);float hW=(n1(w*vec2(1.1,2.3))*.02+n1(w*vec2(3.1,5.7)+3.)*.008)*exp(-length(vViewPosition)*.02);vec3 sX=dFdx(-vViewPosition),sY=dFdy(-vViewPosition),r1=cross(sY,normal),r2=cross(normal,sX);float fD=dot(sX,r1);normal=normalize(abs(fD)*normal-sign(fD)*(dFdx(hW)*r1+dFdy(hW)*r2));}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(.9,.84,.74));'); // 잔물결이 해를 잘게 부순다
  };
  const spray = [];
  for (const [a, b] of WATER) {
    const g = G[grp(a)], s0 = a - 2, s1 = b + 2, M = 10, edge = s => Math.min(1, ss(s0, s0 + 4, s) * ss(s1, s1 - 4, s));
    // 길 위 얇은 물막: 왼쪽 벽 밑에서 오른쪽 끝까지. 색 r에 가장자리 거품 정도를 담는다
    ribbon(g, waterM, s0, s1, .8, M, (s, j) => { const q = j / (M - 1), u = mix(left(s) - .9, right(s) + .95, q); return [u, ground(s, u) + .035 + (q > .9 ? -.08 : 0), edge(s), q, 0, u, s]; }, { rec: 1 });
    // 오른쪽 낭떠러지로 쏟아지는 물줄기
    ribbon(g, waterM, s0 + 3, s1 - 3, .8, M, (s, j) => { const q = j / (M - 1), r = right(s) + .95, d = q * q * 70, u = r + .4 * q + d * .08; return [u, ground(s, r) - d, edge(s) * (1 - q * .4), 1, 0, d * .5 + q * 3, s]; }, { rec: 0 });
    // 왼쪽 벽 위에서 길로 떨어지는 가는 물줄기
    const sm = (a + b) / 2, l = left(sm) - .7, gh = Ht(sm);
    ribbon(g, waterM, sm - 3.5, sm + 3.5, .7, 8, (s, j) => { const q = j / 7, y = mix(gh * .9, .1, q), u = l - 1.6 + q * 1.5 + ovk(s) * 0; return [u, ground(s, l) - base(s) + y + base(s), Math.min(1, ss(sm - 3.5, sm - 2, s) * ss(sm + 3.5, sm + 2, s)), 0, 0, q * gh * .5, s]; }, { rec: 0 });
    for (let i = 0; i < 9; i++) { const s = rr(a, b); spray.push([pos(s, right(s) + rr(1.5, 4)).setY(ground(s, right(s)) - rr(6, 40)), rr(3, 8), .25]); }
    for (let i = 0; i < 3; i++) spray.push([pos(sm, l - .5).setY(ground(sm, l) + rr(.2, .7)), rr(.7, 1.2), .3]);
  }
  bill(G[3], spray, 0, [1, .98, .95]);
  tick();

  // ── 풀과 나무: 벽 위 숲 가장자리, 바위 틈 풀, 길가 풀 ──
  const bu = [[], [], []], wood = [[], [], []];
  for (let i = 0; i < 2300; i++) {
    const s = rr(0, F + 60), kind = R();
    if (kind < .55) { // 벽 꼭대기 숲. 가장자리에는 덤불
      const l = left(s) - .7, H = Ht(s), d = rr(5, 50), y = ground(s, l) + H + (d < 14 ? (d - 4.5) / 9.5 * 2.5 : 2.5 + (d - 14) / 36 * 7.5) - .3, e = { s, p: pos(s, l - far(s, -1, d)).setY(y), c: k.shade([1.05, 1.05, .8], rr(.75, 1.15)) };
      if (d > 8 || R() < .4) wood[grp(s)].push({ ...e, h: rr(5, 12), row: R() < .35 ? 0 : 1 }); else bu[grp(s)].push({ ...e, ry: rr(0, 6), k: rr(1.4, 3), q: R() < .6 ? 0 : 2 });
    } else { // 벽의 층계참과 틈에 난 마른 덤불
      const w = wallP(s, 5 + (R() * (NW - 9) | 0)); const y = base(s) + w[1]; if (ovk(s) > .3 || y - ground(s, left(s)) < 1.2) continue;
      bu[grp(s)].push({ s, p: pos(s, w[0] + .12).setY(y - .1), ry: rr(0, 6), k: rr(.35, 1), q: R() < .5 ? 1 : 3, c: k.shade([1.25, 1.1, .8], rr(.75, 1.1)) });
    }
  }
  // 낭떠러지가 없는 출발·결승 옆 비탈: 덤불과 마른 풀, 드문드문 나무
  for (let i = 0; i < 1700; i++) {
    const s = R() < .5 ? rr(0, 170) : rr(2270, F + 80), a = far(s, 1, R() < .55 ? rr(.7, 14) : rr(14, 130)), t = R(), y = onR(s, a); if (fbm(s * .04 + 8, a * .05, 3) < -.12 || Math.abs(onR(s, a + 1.5) - onR(s, Math.max(0, a - 1.5))) > 3) continue;
    const e = { s, p: pos(s, right(s) + .7 + a).setY(y - .06), ry: rr(0, 6) };
    if (a > 16 && t < .2) wood[grp(s)].push({ ...e, h: rr(3, 7.5), row: R() < .4 ? 0 : 1, c: k.shade([1.1, 1.1, .8], rr(.75, 1.15)) }); else bu[grp(s)].push({ ...e, k: t < .5 ? rr(.7, 2) : rr(.4, 1), q: t < .35 ? 0 : t < .5 ? 2 : t < .65 ? 1 : 3, c: k.shade(t < .5 ? [1, 1, .75] : [1.25, 1.1, .8], rr(.75, 1.15)) });
  }
  bu.forEach((l, i) => l.length && bushes(G[i], l)); for (let i = 0; i < 3; i++) await trees(G[i], 'leaf', wood[i]);
  // 길가 돌: 왼쪽 벽 밑동에 떨어진 바위 조각
  const stM = tri({ c: T.cliff_c, n: T.cliff_n, k: .42, bump: 1.2, hue: .7 }), st = [[], [], []];
  for (let i = 0; i < 420; i++) { const s = rr(10, F + 40); if (wk(s) > .2) continue; const q = .12 + Math.pow(R(), 3) * .75, u = left(s) - rr(.25, .95); st[grp(s)].push({ s, p: pos(s, u).setY(ground(s, u) + q * .15), k: q, c: rockC(s, rr(0, 6), rr(.75, 1)) }); }
  toes.forEach((q, i) => st[grp(q.s)].push({ s: q.s, p: pos(q.s, q.u).setY(q.y + q.k * .12), k: q.k, c: rockC(q.s, i * 2 % 6, .88) })); // 점프대 밑자락에 굴러 내린 돌
  st.forEach((l, i) => boulders(G[i], l, stM));
  // 길가: 벽 밑에는 부스러진 돌, 낭떠러지 쪽에는 가장자리를 따라 난 풀과 돌
  [[4, 850], [850, 1700], [1700, L - 4]].forEach(([a, b], i) => verge(G[i], a, b, { mat: stM, c: [.8, .6, .49], gc: [1.2, 1.1, .8], q: [3, 3, 1], k: .42, L: s => left(s) - .3, R: s => er(s) - .1, '-1': { n: 5, kx: .24, g: 1.5, w: .55 }, 1: { n: 3.4, kx: .2, g: 1.9, w: .6, cut: 1 }, skip: s => wk(s) > .1 || K.rampAt(s, 0) > .05 }));
  tick();

  // ── 문과 관중 ──
  k.gate(G[0], 16, 8.8, 8.8, { txt: 'NAERIMAK 붉은 절벽', bg: '#7a1f12' }); k.gate(G[2], F, 5.6, 5.6, { txt: '결승', bg: '#7a1f12' });
  const crowd = [], fan = (s0, s1, n) => { for (let i = 0; i < n; i++) { const s = rr(s0, s1), e = (R(), 1), A = rr(.8, 6), u = right(s) + .7 + A, y = onR(s, A); crowd.push({ s, p: pos(s, u).setY(y), ry: -K.head(s) - e * 1.1, k: rr(.95, 1.1), i: R() * 16 | 0 }); } };
  fan(4, 40, 40); const c0 = crowd.splice(0); fan(F - 60, F + 30, 70); people(G[0], c0, card(T.people)); people(G[2], crowd, card(T.people));
  tick();

  // ── 멀리: 안개 낀 골짜기와 맞은편 붉은 절벽, 꼭대기 숲 ──
  farLand(k, G[3]); tick();
  const mist = []; for (let i = 0; i < 46; i++) { const s = rr(0, L), p = pos(s, right(s) + rr(60, 900)); mist.push([p.setY(base(s) - rr(60, 320)), rr(110, 260), .2]); } bill(G[3], mist, 0, [.86, .8, .76]);
  return { vis: [[G[0], -1e9, 1000], [G[1], 700, 1850], [G[2], 1550, 1e9], [G[3], -1e9, 1e9]] };
}

// 맞은편: 층층이 깎인 붉은 절벽, 평평한 꼭대기는 초록 숲, 바닥은 안개
function farLand(k, g) {
  const { T, add, tri } = k, M = pos(1250, 0);
  const landM = tri({ c: T.cliff_c, n: T.cliff_n, k: .0085, bump: 1.8, hue: .9, top: { c: T.wood_c, n: T.wood_n, k: 1 / 110, tint: [1.05, 1, .8] } }), pts = []; for (let s = 0; s <= K.L; s += 40) pts.push(pos(s, 0));
  const S = 10000, n = 270, q = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), a = q.attributes.position, col = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i) + M.x, z = a.getZ(i) + M.z; let d = 1e9; for (const p of pts) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); d = Math.sqrt(d);
    const r = fbm(x * .0007, z * .0007, 4) * .5 + .5 + fbm(x * .003 + 5, z * .003, 2) * .1, t = clamp(r * 1.5 - .2, 0, 1) * 3, f = Math.floor(t), fr = t - f, step = (f + ss(.55, .75, fr)) / 3;
    const A = 900 * ss(700, 2000, d), y = VY + fbm(x * .004, z * .004, 3) * 14 + A * step; a.setY(i, y);
    const wall = ss(.5, .58, fr) * (1 - ss(.72, .8, fr)) * ss(.05, .2, A / 900), h = (y - VY) / 900, bn = ss(.3, .7, Math.sin(h * 44 + fbm(x * .002, z * .002, 2) * 2) * .5 + .5), e = .85 + fbm(x * .005 + 3, z * .005, 3) * .3;
    col.set([0, 1, 2].map(j => mix([.8, .5, .38][j], [1.02, .82, .68][j], bn * .7) * e * mix(.85, 1, wall)), i * 3);
  }
  a.needsUpdate = true; q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.computeVertexNormals(); const m = add(g, q, landM, { rec: false }); m.position.set(M.x, 0, M.z); m.updateMatrix();
}
