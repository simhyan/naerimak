// 자전거와 사람. 자기 앞은 +z, 오른쪽은 -x, 바퀴가 닿는 땅이 y=0
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone as cloneSkin } from 'three/addons/utils/SkeletonUtils.js';
import { makeGun, gunMat, glassMat, MUZZLE, PORT } from './gun.js';
import { makeMoto } from './moto.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, v = (x, y, z) => new V3(x, y, z), UP = v(0, 1, 0), X = v(1, 0, 0), q1 = new Q4(), q2 = new Q4(), q3 = new Q4(), q4 = new Q4();
const clamp = (a, b, c) => Math.max(b, Math.min(c, a));
// 색, 금속, 거칠기를 꼭짓점마다 담아 한 재질로 그린다
export const paint = (g, c, m = 0, r = .6) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, C = new THREE.Color(c), a = new Float32Array(n * 3), b = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a.set([C.r, C.g, C.b], i * 3); b.set([m, r], i * 2); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('mr', new THREE.BufferAttribute(b, 2)); g.deleteAttribute('uv'); return g; };
export const partMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, envMapIntensity: 1.1 });
partMat.onBeforeCompile = s => { s.vertexShader = 'attribute vec2 mr;varying vec2 vMr;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMr=mr;'); s.fragmentShader = 'varying vec2 vMr;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMr.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMr.x;'); };
const tube = (a, b, r, r2 = r, n = 12) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r, d.length(), n, 1); g.applyQuaternion(q1.setFromUnitVectors(UP, d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g; };
const curve = (pts, r, n = 24, k = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, k);
const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
const sph = (r, x, y, z, sx = 1, sy = 1, sz = 1, n = 12) => { const g = new THREE.SphereGeometry(r, n, n * .7 | 0); g.scale(sx, sy, sz); g.translate(x, y, z); return g; };
const WR = .355, AX = v(0, WR, .68), BX = v(0, WR, -.5), HEADT = v(0, .98, .385), HEADB = v(0, .84, .435), BB = v(0, .36, -.04), STEER = v(0, 1.06, .375);
function wheel() {
  const p = [paint(new THREE.TorusGeometry(WR - .035, .036, 10, 44).rotateY(Math.PI / 2), '#0c0c0d', 0, .9), paint(new THREE.TorusGeometry(WR - .068, .013, 6, 40).rotateY(Math.PI / 2), '#17181a', .6, .35), paint(new THREE.CylinderGeometry(.026, .026, .1, 12).rotateZ(Math.PI / 2), '#b9bec4', .9, .3), paint(new THREE.RingGeometry(.055, .095, 28).rotateY(Math.PI / 2).translate(.052, 0, 0), '#a9adb2', .9, .35), paint(new THREE.RingGeometry(.055, .095, 28).rotateY(-Math.PI / 2).translate(.051, 0, 0), '#a9adb2', .9, .35)];
  for(let i=0;i<6;i++) p.push(paint(box(.005,.049,.012,.051,.041,0,.35).rotateX(i*Math.PI/3),'#555c66',.85,.3));
  const kn = []; for (let i = 0; i < 46; i++) for (const x of [-.02, 0, .02]) { const a = (i + (x ? .5 : 0)) / 46 * 6.2832; const g = new THREE.BoxGeometry(.018, .012, .022); g.translate(x, WR - (x ? .004 : .0), 0); g.rotateX(a); kn.push(g); } p.push(paint(mergeGeometries(kn), '#111112', 0, .95));
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, s = i % 2 ? .04 : -.04, b = a + (i % 4 < 2 ? .5 : -.5); p.push(paint(tube(v(s, Math.sin(b) * .025, Math.cos(b) * .025), v(0, Math.sin(a) * (WR - .07), Math.cos(a) * (WR - .07)), .0012, .0012, 3), '#d0d4d8', .9, .3)); }
  return mergeGeometries(p);
}
function frame(col) {
  const p = [], F = (a, b, r, r2) => p.push(paint(tube(a, b, r, r2, 14), col, .35, .28)), seat = v(0, .74, -.2);
  F(HEADB, HEADT, .032); F(v(0, .93, .39), v(0, .72, -.14), .036, .025); F(v(0, .86, .42), BB, .046, .043); F(BB, v(0, .78, -.2), .022, .019);
  for (const s of [-1, 1]) { F(v(s * .035, .42, -.1), v(s * .062, WR, -.5), .014, .011); F(v(s * .03, .74, -.17), v(s * .062, WR + .01, -.5), .012, .009); }
  p.push(paint(tube(v(0, .78, -.2), v(0, .88, -.225), .015), '#15161a', .6, .3), paint(sph(.1, 0, .9, -.25, .62, .28, 1.35, 14), '#101113', 0, .7));
  const upper=v(0,.837,.22), lower=v(0,.49,-.085);
  for(const side of [-1,1]){
    const z=BB.z-side*.17;
    p.push(paint(tube(v(side*.072,BB.y,z),v(side*.2,BB.y,z),.009,.009,8),'#838994',.8,.32));
    for(const edge of [-.045,.045])
      p.push(paint(box(.112,.028,.009,side*.15,BB.y,z+edge),'#11151a',.55,.48));
  }
  p.push(paint(tube(lower,upper,.021),'#262932',.72,.26));
  const coil=[];
  for(let i=0;i<=72;i++){
    const a=i*Math.PI/6;
    coil.push(lower.clone().lerp(upper,.15+.64*i/72).add(v(.037*Math.cos(a),.024*Math.sin(a),-.028*Math.sin(a))));
  }
  p.push(paint(curve(coil,.0065,72,5),'#ef5621',.4,.27));
  for(const t of [.14,.8]){
    const a=lower.clone().lerp(upper,t);
    p.push(paint(tube(a,a.clone().lerp(upper,.014/a.distanceTo(upper)),.043),'#191b21',.7,.25));
  }
  p.push(paint(new THREE.CylinderGeometry(.085, .085, .008, 30).rotateZ(Math.PI / 2).translate(-.05, BB.y, BB.z), '#26282c', .8, .35), paint(tube(v(-.05, BB.y + .08, BB.z), v(-.05, WR + .068, -.5), .005, .005, 4), '#2c2d30', .8, .5), paint(tube(v(-.05, BB.y - .08, BB.z), v(-.05, WR - .068, -.5), .005, .005, 4), '#2c2d30', .8, .5), paint(new THREE.CylinderGeometry(.07, .03, .05, 20).rotateZ(Math.PI / 2).translate(-.045, WR, -.5), '#8d9298', .9, .35));
  p.push(paint(box(.02, .02, .19, .08, BB.y, BB.z - .09), '#1d1f22', .7, .35), paint(box(.02, .02, .19, -.08, BB.y, BB.z + .09), '#1d1f22', .7, .35), paint(box(.12, .022, .108, .15, BB.y, BB.z - .17), '#2a2c30', .6, .5), paint(box(.12, .022, .108, -.15, BB.y, BB.z + .17), '#2a2c30', .6, .5));
  return mergeGeometries(p);
}
// 핸들 뭉치: 원점이 조향관 꼭대기
const BW = .345; function bars(mine) {
  const p = [], m = (g, c, a, b) => p.push(paint(g, c, a, b)), k = mine ? 36 : 14, y = .055, z = .045;
  m(curve([v(-BW, y + .035, z - .05), v(-.2, y + .03, z - .012), v(-.09, y + .004, z), v(0, y, z), v(.09, y + .004, z), v(.2, y + .03, z - .012), v(BW, y + .035, z - .05)], .0125, k, 12), '#d4d8dc', .92, .24); m(tube(v(-.045, y, z), v(.045, y, z), .0165), '#d4d8dc', .9, .24);
  m(box(.052, .05, .07, 0, y - .004, z - .028), '#17181b', .6, .32); m(box(.056, .044, .018, 0, y, z + .019), '#202226', .7, .3); m(tube(v(0, .0, -.01), v(0, .088, -.034), .021), '#17181b', .6, .34); m(tube(v(0, .082, -.032), v(0, .091, -.035), .0215), '#2a2c30', .8, .35); m(sph(.008, 0, .092, -.0355), '#cfd3d7', 1, .2);
  for (const s of [-1, 1]) {
    for (const b of [-.014, .014]) m(new THREE.CylinderGeometry(.0042, .0042, .006, 8).rotateX(Math.PI / 2).translate(s * .02, y + b, z + .03), '#cfd3d7', 1, .25);
    const A = v(s * .235, y + .0335, z - .022), B = v(s * (BW + .004), y + .035, z - .0505); m(tube(A, B, .0165, .0165, 14), '#141517', 0, .85); for (let i = 1; i < 12; i++) { const c = A.clone().lerp(B, i / 12); m(tube(c, c.clone().lerp(B, .03), .0178, .0178, 12), '#0b0b0c', 0, .95); } m(tube(A, A.clone().lerp(B, .07), .0195), '#c9402f', .7, .3); m(tube(B.clone().lerp(A, .07), B.clone().lerp(A, -.02), .0195), '#c9402f', .7, .3);
    const C = v(s * .195, y + .03, z - .012); m(tube(C, C.clone().add(v(s * .022, .001, -.004)), .0185), '#1b1c1f', .5, .4); m(tube(C.clone().add(v(-s * .045, .004, .022)), C.clone().add(v(s * .03, 0, .03)), .0105, .0125), '#1b1c1f', .5, .35); // 브레이크 통
    m(curve([C.clone().add(v(s * .012, -.002, .03)), C.clone().add(v(s * .05, -.006, .062)), C.clone().add(v(s * .115, -.006, .05))], .0052, 10, 6), '#c3c8cd', .9, .25); m(sph(.0105, C.x + s * .05, C.y + .018, C.z + .012, 1.3, .5, 1), s > 0 ? '#1d7a5a' : '#1c5f96', .7, .25);
    m(curve([C.clone().add(v(-s * .045, .004, .022)), v(s * .1, y + .075, z + .07), v(s * .03, y + .06, z + .115), v(-s * .02, y - .03, z + .09), v(-s * .03, -.12, .05)], .0028, 22, 5), '#0f1011', .1, .5); m(curve([C.clone().add(v(-s * .02, -.008, .005)), v(s * .08, y + .03, z + .08), v(s * .015, y + .01, z + .09), v(0, -.1, .03)], .0022, 18, 5), '#131416', .1, .5);
  }
  if (mine) { m(box(.04, .004, .058, 0, y + .022, z - .024), '#24262b', .4, .4); }
  // 앞갈래
  m(box(.168,.032,.064,0,-.05,0,-.36),'#22252c',.65,.29);
  for(const side of [-1,1]){
    const x=.062*side;
    m(tube(v(x,-.026,-.009),v(x,-.26,.076),.02),'#282b33',.7,.25);
    m(tube(v(x,-.035,-.006),v(x,-.02,-.011),.021),'#34373d',.85,.3);
    m(tube(v(x,-.425,.145),v(x,-.454,.157),.026),'#282932',.55,.35);
  }
  const O = STEER; for (const s of [-1, 1]) { m(tube(v(s * .062, .82 - O.y, .442 - O.z), v(s * .062, .6 - O.y, .535 - O.z), .0175), '#c9a24a', .85, .2); m(tube(v(s * .062, .63 - O.y, .522 - O.z), v(s * .062, WR - O.y, AX.z - O.z), .024, .021), '#15161a', .5, .35); }
  m(box(.16, .05, .06, 0, .82 - O.y, .445 - O.z, -.36), '#15161a', .5, .35); m(curve([v(-.062, .66 - O.y, .52 - O.z), v(0, .76 - O.y, .51 - O.z), v(.062, .66 - O.y, .52 - O.z)], .014, 10, 6), '#15161a', .5, .35);
  return mergeGeometries(p);
}
function helmet(col, team) {
  const p = [], ink = '#10131a', trim = '#e5edf2';
  const add = (g,c,m=.08,r=.38) => p.push(paint(g,c,m,r));
  // Sweep shaped cross sections around the head. Each quad gets its own finish.
  function band(rows, count, start, end, finish) {
    const point = (j,i) => {
      const a = start + (end-start)*i/count, [x,y,z,d,lift=0] = rows[j];
      return [x*Math.sin(a), y+lift*Math.max(0,Math.cos(a)), d+z*Math.cos(a)];
    };
    const pos=[], colors=[], mr=[];
    for(let j=1;j<rows.length;j++) for(let i=0;i<count;i++) {
      const a=point(j-1,i), b=point(j-1,i+1), c=point(j,i+1), d=point(j,i);
      const [color,m=.08,r=.36]=finish(j,Math.min(i,count-1-i),i);
      const rgb=new THREE.Color(color);
      for(const pt of [a,b,c,a,c,d]) {
        pos.push(...pt); colors.push(rgb.r,rgb.g,rgb.b); mr.push(m,r);
      }
    }
    const geo=new THREE.BufferGeometry();
    for(const [name,data,size] of [['position',pos,3],['color',colors,3],['mr',mr,2]])
      geo.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
    geo.computeVertexNormals(); p.push(geo);
  }
  const pi=Math.PI;
  band([[.095,-.092,.124,-.016,.11],[.116,-.078,.143,-.012,.106],
    [.124,-.043,.153,-.009,.077],[.128,.005,.157,-.006,.035],
    [.126,.046,.154,-.004],[.116,.075,.143,-.005],[.093,.106,.118,-.007],
    [.056,.128,.077,-.009],[.029,.135,.044,-.01],[0,.138,0,-.01]],
    32,-pi,pi,(j,i)=>{
      if(j===1 || (j===7 && (i===3||i===12)) || (j===6 && i===6)) return [ink,0,.74];
      if(i===1 || i===14 || j===5 && i<7 || j===2 && i>3) return [team,.22,.23];
      return [i===2||i===13 ? ink : col,.12,.32];
    });
  band([[.126,-.037,.16,-.006],[.13,-.032,.163,-.006],[.13,-.006,.164,-.006],[.127,0,.16,-.006]],
    32,-pi,pi,(j,i)=>[j!==2?ink:i===5?trim:i<6?team:ink]);
  // Wraparound mirror lens with a raised nose bridge and rubber gasket.
  for(const lens of [false,true]) {
    const a=lens?1.01:1.13, z=lens?.056:.05;
    band([[.123,lens?-.058:-.067,.12,z],[.129,-.032,.126,z],
      [.129,.007,.126,z],[.12,lens?.022:.031,.121,z]],16,-a,a,
      j=>lens?[[0,'#102039','#176599','#84dafa'][j],.68,.13]:[ink,0,.72]);
  }
  add(sph(.022,0,-.06,.17,1,.9,.57,8),ink);
  // Closed lower jaw, intake grille and swept peak.
  band([[.086,-.082,.129,.028,-.039],[.108,-.073,.148,.029,-.043],
    [.119,-.046,.154,.028,-.032],[.117,-.018,.131,.032,-.052],
    [.088,-.034,.11,.031,-.047],[.086,-.082,.129,.028,-.039]],
    24,-pi,pi,(j,i)=>[j===1||j>=4||i>=10?ink:j===2?team:col]);
  for(const x of [-.024,-.012,0,.012,.024]) add(box(.004,.028,.005,x,-.094,.181-x*x*4,.12), '#414852');
  band([[.124,.032,.084,.045],[.126,.041,.09,.046],[.116,.071,.119,.088],
    [.113,.067,.12,.09],[.124,.032,.084,.045]].reverse(),16,-1.42,1.42,
    (j,i)=>[j===3?(i===2||i===7?team:col):ink]);
  for(const s of [-1,1]){
    add(sph(.029,s*.119,-.019,.014,.46,1.35,1,10),ink);
    add(tube(v(s*.129,-.015,.014),v(s*.135,-.015,.014),.013,.013,8),team);
  }
  return mergeGeometries(p);
}
function numbers() {
  const c=document.createElement('canvas');
  c.width=c.height=252;
  const ctx=c.getContext('2d');
  ctx.font='900 74px Arial, sans-serif';
  ctx.fillStyle='white';
  ctx.textAlign='center';
  ['01','24','38','46','57','82'].forEach((n,i)=>ctx.fillText(n,42+84*(i%3),236-84*Math.floor(i/3),72));
  return new THREE.CanvasTexture(c);
}
let parts; const blobT = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(0,0,0,.9)'); q.addColorStop(.5, 'rgba(0,0,0,.55)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
let moto; const HOLD = v(-.235, 1.47, .5), gd = v(0, 0, 0), gx = v(0, 0, 0), gy = v(0, 0, 0), gm = new THREE.Matrix4();
// gun: 총격전. 산악 오토바이를 타고, armed면 오른손에 총을 든다
export function makeRider(src, look, mine, gun = false, armed = false) {
  if (gun && !moto) { const M = makeMoto(paint); const low = r => mergeGeometries([paint(new THREE.TorusGeometry(r - .045, .045, 6, 22).rotateY(Math.PI / 2), '#101113', 0, .94), ...[0, 1, 2].map(i => paint(box(.012, r * 1.6, .02, 0, 0, 0, i * 1.047), '#a9b0b6', .8, .35))]); moto = { M, f: M.wheelF(), r: M.wheelR(), g: makeGun(), lf: low(M.WR), lr: low(.33), ghost: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }) }; } const MT = gun ? moto.M : null; // low: 먼 선수 바퀴와 그림자용
  parts ||= { wheel: wheel(), bib: numbers(), blob: new THREE.MeshBasicMaterial({ map: blobT(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }) };
  const g = new THREE.Group(), man = cloneSkin(src), b = {}, put = (geo, o) => { const m = new THREE.Mesh(geo, partMat); m.castShadow = true; m.receiveShadow = mine; o.add(m); return m; };
  const body = new THREE.Group(); g.add(body); man.scale.setScalar(.98); body.add(man); man.traverse(o => { if (/^Bip01/.test(o.name)) b[o.name.replace(/^Bip01[ _]/, '').replace(/[ _]/g, '_')] = o; }); g.updateMatrixWorld(true);
  const C = k => new THREE.Color(look[k]), cut = { value: 0 }, top = b.Neck.getWorldPosition(v(0, 0, 0)).y + .0;
  const joint = name => b[name].getWorldPosition(new V3());
  const shoulder=joint('L_UpperArm'), knee=joint('L_Calf'), spine=joint('Spine2');
  const number=Math.max(0,[0xc4121b,0xf2b705,0x1257b8,0xe8e9ea,0x15803f,0x1b1d22].indexOf(C('top').getHex()));
  man.traverse(o => { // 옷 색: 윗옷, 바지, 장갑, 신발을 몸 자리로 나눠 칠한다
    if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = true; o.geometry = o.geometry.clone(); o.skeleton?.update(); const A = o.geometry.attributes.position, n = A.count, p = v(0, 0, 0), part = new Float32Array(n * 4), by = new Float32Array(n), J = o.geometry.attributes.skinIndex, W = o.geometry.attributes.skinWeight;
    const kit=new Float32Array(n*4), scale=1/o.getWorldScale(new V3()).x;
    for (let i = 0; i < n; i++) { o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld); let hand = 0, leg = 0, foot = 0, head = 0, arm = 0; if (J) for (let k = 0; k < 4; k++) { const nm = o.skeleton.bones[J.getComponent(i, k)]?.name || '', w = W.getComponent(i, k); if (/Hand|Finger/.test(nm)) hand += w; else if (/UpperArm|Forearm/.test(nm)) arm += w; else if (/Thigh|Calf/.test(nm)) leg += w; else if (/Foot|Toe/.test(nm)) foot += w; else if (/Head|Neck|Eye|Lip|Jaw|Cheek|Mouth|Nose|brow|Cani|Mass|Tongue/.test(nm)) head += w; } part.set([hand, foot, head, arm], i * 4); by[i] = p.y;
      kit.set([p.x,p.z-spine.z,Math.hypot(Math.abs(p.x)-Math.abs(shoulder.x),p.y-shoulder.y,p.z-shoulder.z),p.y-knee.y],4*i);
    }
    o.geometry.setAttribute('pt', new THREE.BufferAttribute(part, 4)); o.geometry.setAttribute('by', new THREE.BufferAttribute(by, 1)); const m = o.material = o.material.clone(); m.metalness = 0; m.roughness = .85; m.side = THREE.DoubleSide; m.envMapIntensity = .8;
    o.geometry.setAttribute('kit',new THREE.BufferAttribute(kit,4));
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { topHeight:{value:top}, kitScale:{value:scale}, uCut: cut, cT: { value: C('top') }, cL: { value: C('legs') },
        cH: { value: C('glove') }, bib: {value: parts.bib}, bibId: {value: number} });
      s.vertexShader = 'uniform float kitScale;attribute vec4 pt,kit;attribute float by;varying vec4 vP,vK;varying float vO;\n' +
        s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          vP=pt; vK=kit; vO=by;
          float loose = mix(.012,.019,smoothstep(.65,.85,by));
          loose *= (1.-smoothstep(1.40,1.53,by)) * smoothstep(.48,.68,by);
          loose += .014*(1.-smoothstep(.065,.15,abs(kit.w+.035)));
          loose = mix(loose,.012,pt.w)*(1.-smoothstep(.05,.6,max(pt.z,max(pt.x,pt.y))));
          transformed += normal * loose * kitScale;`);
      s.fragmentShader = `uniform float uCut,bibId,topHeight; uniform sampler2D bib;
        uniform vec3 cT,cL,cH; varying vec4 vP,vK; varying float vO;
      ` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        if(uCut>.5&&vP.x<.2&&vP.y<.2&&(vP.z>.4||vP.w<.5&&vO>.93))discard;
        float lu=dot(diffuseColor.rgb,vec3(.3,.59,.11));
        float fold=clamp(.68+lu*.78,.64,1.19);
        vec3 ink=vec3(.009,.012,.019), snow=vec3(.91,.94,.98);
        vec3 mark=dot(cT,vec3(.3,.59,.11))>.49?ink:snow;
        float x=abs(vK.x), y=vO, arm=vK.z;
        float armor=0.;
        if(vP.z<.5){
          vec3 dye=cL;
          if(vP.x>.4) dye=vP.x<.56?cT:cH;
          else if(vP.y>.35||y<.14) dye=y<.037?vec3(.065):y<.05?ink:vec3(.023,.027,.035);
          else if(vP.w>.34||y>.95){
            dye=cT;
            if(vP.w>.34){
              if(arm<.1||arm>.31) dye=ink;
              if(arm>.105&&arm<.137||arm>.153&&arm<.164) dye=mark;
              if(arm>.35&&arm<.465) dye=mix(ink,cT,.48);
            }else{
              float h=y - topHeight+x*.43;
              if(h>-.118||x>.145-.025*cos(y*10.)) dye=ink;
              if(abs(h+.131)<.006) dye=mark;
              if(y<.985) dye=ink;
              vec2 uv=vec2(-vK.x/.25,(y - topHeight+.267)/.25)+.5;
              if(vK.y<-.015&&all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){
                uv.x+=.07*(.5-uv.y);
                uv=(clamp(uv,.01,.99)+vec2(mod(bibId,3.),floor(bibId/3.)))/3.;
                dye=mix(dye,mark,texture2D(bib,uv).r);
              }
            }
            fold*=1.+.05*sin(86.*y+5.*sin(24.*x))*smoothstep(1.28,1.53,2.5-y);
          }else{
            float k=vK.w;
            if(k<.11&&k>-.215){
              dye=ink;
              float edge=abs(k+.045)+.38*abs(x-.115);
              if(edge<.13&&vK.y>.018){
                armor=1.; dye=vec3(.042,.051,.065);
                if(abs(k+.075+x*.24)<.007) dye=cT;
              }
            }else if(k>.11&&x>.165) dye=k<.14?cT:ink;
          }
          diffuseColor.rgb=dye*fold;
        }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.36,armor);');
    };
  });
  const aimS = { d: v(0, 0, 1), rec: 0, low: 0, lk: 0, on: !!armed }, bind = {}; for (const k in b) bind[k] = [b[k].quaternion.clone(), b[k].position.clone()]; const rest = man.position.clone();
  put(MT ? MT.frame(look.top === '#1b1d22' ? '#b3161d' : look.top) : frame(look.bike), g); const bar = new THREE.Group(); bar.position.copy(STEER); g.add(bar); const turner = new THREE.Group(); bar.add(turner); put(MT ? MT.bars(mine) : bars(mine), turner);
  const fw = put(MT ? moto.f : parts.wheel, turner), bw = put(MT ? moto.r : parts.wheel, g), R0 = MT ? MT.WR : WR; fw.position.copy(MT ? MT.AX : AX).sub(STEER); bw.position.copy(MT ? MT.BX : BX); if (MT) for (const [w, l] of [[fw, moto.lf], [bw, moto.lr]]) { w.castShadow = false; const s = new THREE.Mesh(l, moto.ghost); s.castShadow = true; w.add(s); } if (MT && !mine) turner.children[0].castShadow = false; const piece = MT && armed ? put(moto.g.frame, body) : null, slide = piece && put(moto.g.slide, piece); if (piece) { piece.material = slide.material = gunMat; if (mine) slide.add(new THREE.Mesh(moto.g.glass, glassMat)); } const hat = put(helmet(look.helmet, look.top), body);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(.95, 2.1).rotateX(-Math.PI / 2), parts.blob); blob.renderOrder = 1;
  // ── 관절 ──
  const loc = (n, o) => body.worldToLocal(b[n].getWorldPosition(o || v(0, 0, 0)));
  const turn = (n, ax, a) => { const o = b[n]; q1.setFromAxisAngle(ax, a); body.getWorldQuaternion(q3); q1.premultiply(q3).multiply(q4.copy(q3).invert()); o.parent.getWorldQuaternion(q2); o.quaternion.premultiply(q4.copy(q2).invert().multiply(q1).multiply(q2)); o.updateMatrixWorld(true); };
  const aim = (n, child, d) => { const a = loc(n), c = loc(child).sub(a).normalize(), q = q4.clone().setFromUnitVectors(c, d.clone().normalize()), ax = v(q.x, q.y, q.z), l = ax.length(); if (l > 1e-5) turn(n, ax.multiplyScalar(1 / l), 2 * Math.atan2(l, q.w)); };
  const len = (p, q) => loc(p).distanceTo(loc(q)), AL = [len('R_UpperArm', 'R_Forearm'), len('R_Forearm', 'R_Hand')], LL = [len('R_Thigh', 'R_Calf'), len('R_Calf', 'R_Foot')];
  const reach = (a, m, e, [l1, l2], to, hint) => { const r = to.clone().sub(loc(a)), d = clamp(r.length(), .1, (l1 + l2) * .998); r.normalize(); const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), pl = hint.clone().addScaledVector(r, -hint.dot(r)).normalize(); aim(a, m, r.clone().multiplyScalar(c).addScaledVector(pl, Math.sqrt(1 - c * c))); aim(m, e, to.clone().sub(loc(m))); };
  let last = [9, 9, 9]; // 조향, 웅크림, 몸 기울기
  function reset() {
    for (const k in bind) b[k].quaternion.copy(bind[k][0]);
    man.position.copy(rest); g.updateMatrixWorld(true);
  }
  // 오른손으로 총을 든다. aimS.d는 자전거 기준 총 방향, rec은 반동, low는 장전할 때 내린 정도
  function hold() {
    gd.copy(aimS.d).normalize(); gd.y += aimS.rec * .16 - aimS.low * .75; gd.x += aimS.low * .35; gd.normalize(); gx.crossVectors(UP, gd).normalize(); gy.crossVectors(gd, gx);
    const h = HOLD.clone().addScaledVector(gd, .06 - aimS.rec * .055); h.y -= aimS.low * .13; h.x += gd.x * .16; piece.position.copy(h); piece.quaternion.setFromRotationMatrix(gm.makeBasis(gx, gy, gd)); if (aimS.low) piece.rotateZ(-aimS.low * .5); slide.position.z = -.046 * Math.max(aimS.lk, Math.min(1, aimS.rec * 1.25));
    reach('R_UpperArm', 'R_Forearm', 'R_Hand', AL, h.clone().addScaledVector(gd, -.075).addScaledVector(gx, -.02), v(-.75, -.8, -.2)); aim('R_Hand', 'R_Finger2', gd.clone().addScaledVector(gx, .12));
    { const a = loc('R_Finger1').sub(loc('R_Finger4')).normalize(), f = loc('R_Finger2').sub(loc('R_Hand')).normalize(), want = gy.clone().addScaledVector(f, -f.dot(gy)).normalize(), c = v(0, 0, 0).crossVectors(a, want); turn('R_Hand', f, Math.atan2(c.dot(f), a.dot(want))); }
    for (const k in b) if (k.startsWith('R_Finger')) { const i = k.slice(8), t = i[0] === '0'; if (t && i.length === 1) q1.setFromEuler(new THREE.Euler(1.6, .25, -.2)); else q1.setFromAxisAngle(v(0, 0, 1), t ? .1 : i.length === 1 ? (i === '1' ? -.1 : 1.3) : (i[0] === '1' ? .95 : 1.65)); /* 집게손가락은 방아쇠, 나머지는 손잡이를 감는다 */ b[k].quaternion.copy(bind[k][0]).multiply(q1); }
  }
  function pose(st, cr, ln, force) {
    if (!force && Math.abs(st - last[0]) < .008 && Math.abs(cr - last[1]) < .012 && Math.abs(ln - last[2]) < .01) return; last = [st, cr, ln]; if (piece) piece.visible = aimS.on;
    turner.rotation.set(0, -st, 0); reset();
    const hip = MT ? v(-ln * .1, 1.02 - cr * .12, -.36 - cr * .1) : v(-ln * .12, 1.06 - cr * .17, -.4 - cr * .1); turn('Pelvis', X, .62 + cr * .16); man.position.add(hip.clone().sub(loc('Pelvis'))); g.updateMatrixWorld(true); turn('Spine', X, .22 + cr * .1); turn('Spine1', X, .14); turn('Spine2', X, .05); turn('Spine1', v(0, 0, 1), ln * .12); turn('Neck', X, -.35 - cr * .12); turn('Head', X, -.5 - cr * .15); turn('Head', UP, -st * .7);
    for (const [s, e] of [['L', 1], ['R', -1]]) {
      if (e < 0 && piece && aimS.on) hold(); else {
      const h = body.worldToLocal(turner.localToWorld(v(e * .305, .118, .006))); reach(s + '_UpperArm', s + '_Forearm', s + '_Hand', AL, h.clone().add(v(e * .012, .012, -.062)), v(e * .55, -.95, -.35)); aim(s + '_Hand', s + '_Finger2', v(-e * .05, -.38, 1));
      { const a = loc(s + '_Finger1').sub(loc(s + '_Finger4')).normalize(), f = loc(s + '_Finger2').sub(loc(s + '_Hand')).normalize(), want = v(-e, .0, 0).addScaledVector(f, e * f.x).normalize(), c = v(0, 0, 0).crossVectors(a, want); turn(s + '_Hand', f, Math.atan2(c.dot(f), a.dot(want))); } // 손등이 위로 오게
      for (const k in b) if (k.startsWith(s + '_Finger')) { const i = k.slice(8), t = i[0] === '0'; q1.setFromAxisAngle(v(0, 0, 1), t ? -.35 : i.length === 1 ? (i === '1' ? .45 : .95) : (i[0] === '1' ? .75 : 1.2)); b[k].quaternion.copy(bind[k][0]).multiply(q1); }
      }
      reach(s + '_Thigh', s + '_Calf', s + '_Foot', LL, MT ? v(e * .2, .475, -.19) : v(e * .145, BB.y + .115, BB.z + (e < 0 ? .17 : -.17) - .075), v(e * .55, .1, 1)); aim(s + '_Foot', s + '_Toe0', v(e * .12, -.42, 1));
    }
    g.updateMatrixWorld(true); fitHelmet();
  }
  // 충돌 자세는 골반을 고정하고, 누울 때만 몸 전체를 뒤로 눕힌다
  const headRest = b.Head.getWorldQuaternion(new Q4()).invert();
  function fitHelmet() {
    hat.quaternion.copy(body.getWorldQuaternion(q1)).invert().multiply(b.Head.getWorldQuaternion(q2)).multiply(headRest);
    loc('Head', hat.position).add(v(0, .085, .035).applyQuaternion(hat.quaternion));
    hat.rotateX(.12);
  }
  function crash(t, down) {
    if (piece) piece.visible = false;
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
    // 바인드 자세에서 머리가 돌아간 만큼 헬멧도 회전
    fitHelmet();
  }
  function flail(t) { crash(t, false); }
  function lying(t = 0) { crash(t, true); }
  pose(0, 0, 0, true);
  let farNow = false; return { far(x) { if (!MT || x === farNow) return; farNow = x; fw.geometry = x ? moto.lf : moto.f; bw.geometry = x ? moto.lr : moto.r; }, g, hat, blob, pose, aimS, piece, MUZZLE, PORT, body, flail, lying, cut, spin(d) { const a = d / R0; fw.rotation.x += a; bw.rotation.x += a; }, head(on) { hat.visible = on; cut.value = on ? 0 : 1; } };
}
