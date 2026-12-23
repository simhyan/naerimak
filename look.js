// 빛과 공기: 모든 재질이 함께 쓰는 해 하나, 그림자 두 장(가까운 것은 또렷이, 먼 것은 넓게), 먼 공기, 구석 그늘, 필름 색
// 재질이 처음 그려지기 전에 불러야 한다(three의 셰이더 조각을 바꿔 둔다)
import * as THREE from 'three';
const SC = THREE.ShaderChunk, SL = THREE.ShaderLib, V3 = THREE.Vector3;

// ── 먼 공기 ──
// 멀수록 제 색을 잃고(파랑부터) 하늘 끝 색으로 물든다. 해 쪽을 보면 공기가 밝고, 높은 곳은 맑고 낮은 곳은 짙다
// airV: 해 방향 xyz, 빈칸 / 해 쪽 빛 rgb, 높이에 따라 옅어지는 정도 / 하늘 끝 색 rgb, 그 색으로 물드는 정도 / 색마다 흐려지는 빠르기 rgb, 빈칸
//       / 구름 윗면: 눈높이에서 본 높이, 동서·남북 기울기, 1÷두께(0이면 없음) / 구름 색 rgb, 빈칸
export const airV = new Float32Array(24), airU = { value: airV };
const FN = `uniform vec4 airU[6];
vec3 airMix(vec3 c,vec3 rel,vec3 fc,float fd){
float d=length(rel);if(airU[4].w>0.){float m=clamp((airU[4].x+dot(airU[4].yz,rel.xz)-rel.y)*airU[4].w+.5,0.,1.)*smoothstep(30.,140.,d);c=mix(c,airU[5].rgb,m*m*(3.-2.*m));}vec3 w=rel/max(d,1e-3);float h=rel.y*airU[1].w,o=pow(d*fd,1.4);o*=abs(h)<.02?1.:min((1.-exp(-h))/h,2.);
vec3 T=exp(-o*airU[3].xyz);float s=max(dot(w,airU[0].xyz),0.);s*=s;s*=s;
return c*T+(mix(fc,airU[2].xyz,airU[2].w*(1.-T.y))+airU[1].xyz*(s*.3+s*s*s*.7))*(1.-T);}
`;
export const AIR = FN; // 직접 쓴 셰이더(물, 안개 띠)는 이것을 앞에 붙이고 airMix(색, 세상자리-cameraPosition, fc, fd)로 쓴다
export const airOf = fog => ({ fc: fog.c, fd: fog.d, airU });
SC.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vAir;\n#endif';
SC.fog_vertex = '#ifdef USE_FOG\nvAir=mvPosition.xyz;\n#endif';
SC.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor;uniform float fogDensity;varying vec3 vAir;
${FN}#endif`;
SC.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=airMix(gl_FragColor.rgb,(vec4(vAir,0.)*viewMatrix).xyz,fogColor,fogDensity);\n#endif';
for (const k in SL) if (SL[k].uniforms?.fogColor) SL[k].uniforms.airU = airU;
const tc = new THREE.Color();
export function setAir(l, dir, thin = 1) { // l: 구간의 빛(look). dir: 해 방향
  airV[0] = dir.x; airV[1] = dir.y; airV[2] = dir.z; const f = l.fog, lum = f.r * .3 + f.g * .59 + f.b * .11, g = (l.glow ?? .55) * lum; tc.copy(l.sun);
  airV[4] = tc.r * g; airV[5] = tc.g * g; airV[6] = tc.b * g; airV[7] = l.fh ?? .004;
  airV[8] = l.hor.r; airV[9] = l.hor.g; airV[10] = l.hor.b; airV[11] = l.fs ?? .7;
  const e = l.fe || [.8, 1, 1.28]; airV[12] = e[0]; airV[13] = e[1]; airV[14] = e[2]; airV[15] = thin;
}

export const setMist = m => { if (m) airV.set(m, 16); else airV[19] = 0; }; // m: [높이, 기울기 x, 기울기 z, 1÷두께, r, g, b]

// ── 해 하나, 그림자 두 장 ──
// 첫째 해는 선수 둘레를 촘촘히, 둘째는 빛 없이 넓은 그림자만 맡는다. 가장자리에서 서로 섞고, 넓은 그림자 끝은 흐려져 사라진다
{
  const a = SC.lights_fragment_begin, i = a.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), j = a.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  if (i < 0 || j < 0) throw new Error('three 셰이더가 바뀌었다: lights_fragment_begin');
  SC.lights_fragment_begin = a.slice(0, i) + `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
getDirectionalLightInfo( directionalLights[ 0 ], directLight );
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
if ( receiveShadow ) directLight.color *= sunShade();
#endif
#ifdef GEO_N
directLight.color*=smoothstep(-.03,.14,dot(GEO_N,directLight.direction));
#endif
#ifdef SUN_K
directLight.color*=SUN_K;
#endif
RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif

` + a.slice(j);
  SC.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
float sunShade(){
vec2 e=abs(vDirectionalShadowCoord[0].xy-.5)*2.;float k=smoothstep(.8,.96,max(e.x,e.y)),n=1.,f=1.;
if(k<1.)n=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
#if NUM_DIR_LIGHT_SHADOWS > 1
if(k>0.){vec2 g=abs(vDirectionalShadowCoord[1].xy-.5)*2.;f=mix(getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowIntensity,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]),1.,smoothstep(.86,1.,max(g.x,g.y)));}
#endif
return mix(n,f,k);}
#endif
`;
  // 그림의 알파 칸에 '해가 직접 비춘 몫'을 적어 둔다. 뒤에서 구석 그늘은 하늘빛 몫에만, 닿는 그림자는 햇빛 몫에만 넣는다
  SC.opaque_fragment += `
#if defined( OPAQUE ) && ( defined( STANDARD ) || defined( LAMBERT ) )
gl_FragColor.a=clamp(dot(reflectedLight.directDiffuse+reflectedLight.directSpecular,vec3(.3,.59,.11))/max(dot(outgoingLight,vec3(.3,.59,.11)),1e-4),0.,1.);
#endif
`;
}
const NEAR = { half: 17, size: 2048, back: 90 }, FAR = { half: 92, size: 2048, back: 260 };
export function makeSun(scene) {
  const mk = (o, bias, nb, rad) => { const l = new THREE.DirectionalLight('#fff', 3), s = l.shadow; l.castShadow = true; s.mapSize.set(o.size, o.size); Object.assign(s.camera, { left: -o.half, right: o.half, top: o.half, bottom: -o.half, near: 1, far: o.back * 2 }); s.bias = bias; s.normalBias = nb; s.radius = rad; scene.add(l, l.target); return l; };
  const near = mk(NEAR, -.00006, .026, 1.5), far = mk(FAR, -.0009, .3, 1.1); far.shadow.autoUpdate = false;
  const m = new THREE.Matrix4(), ax = new V3(), ay = new V3(), az = new V3(), O = new V3(), up = new V3(0, 1, 0), c = new V3(), q = new V3(), farC = new V3(1e9, 0, 0), farD = new V3(); let hold = 0;
  // 그림자 눈금에 맞춰 옮겨야 달릴 때 가장자리가 자글거리지 않는다
  const aim = (l, o, d, at) => { m.lookAt(d, O, up); m.extractBasis(ax, ay, az); const t = o.half * 2 / l.shadow.mapSize.x, x = at.dot(ax), y = at.dot(ay); c.copy(at).addScaledVector(ax, Math.round(x / t) * t - x).addScaledVector(ay, Math.round(y / t) * t - y); l.target.position.copy(c); l.position.copy(c).addScaledVector(d, o.back); l.target.updateMatrixWorld(); l.updateMatrixWorld(); };
  return {
    near, far,
    set(dir, p, f, color, power) { // 선수 자리 p, 앞쪽 f
      near.color.copy(color); near.intensity = power; aim(near, NEAR, dir, q.copy(p).addScaledVector(f, 10)); q.copy(p).addScaledVector(f, 58); hold--;
      const d2 = farC.distanceToSquared(q); if ((d2 > 150 || farD.distanceToSquared(dir) > 1e-5) && (hold <= 0 || d2 > 900)) { farC.copy(q); farD.copy(dir); aim(far, FAR, dir, q); far.shadow.needsUpdate = true; hold = 5; } // 넓은 그림자는 여남은 미터 갈 때마다 다시 그린다
    },
    redo() { farC.set(1e9, 0, 0); hold = 0; },
    size(n) { for (const l of [near, far]) if (l.shadow.mapSize.x !== n) { l.shadow.mapSize.set(n, n); l.shadow.map?.dispose(); l.shadow.map = null; this.redo(); } },
    // 움직이는 것(선수)은 넓은 그림자에 넣지 않는다: 드문드문 그리는 그림자라 자국이 남는다
    moving(o) { o.traverse(e => { if (!e.isMesh) return; const f = e.onBeforeShadow; e.onBeforeShadow = function (r, ob, cm, sc, q) { f.apply(this, arguments); if (sc !== far.shadow.camera) return; if (ob.userData.part) q.drawRange.count = 0; else ob.modelViewMatrix.makeScale(0, 0, 0); }; }); },
  };
}

// ── 구석 그늘과 닿는 그림자 ──
// 깊이 그림 하나로 반 크기에서 잰다: 둘레가 막힌 만큼 하늘빛을 줄이고(구석 그늘), 해 쪽으로 조금씩 걸어가 막히면 햇빛을 끈다(바퀴·돌·풀 밑동이 땅에 닿는 곳)
const FLAT = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function makeShade(depth) {
  const mkRT = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), raw = mkRT(), rt = mkRT();
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { z: { value: depth }, px: { value: new THREE.Vector2(1e-3, 1e-3) }, tn: { value: new THREE.Vector2(1, 1) }, sv: { value: new V3(0, 1, 0) }, nA: { value: 8 }, nS: { value: 8 } }, vertexShader: FLAT,
    fragmentShader: `uniform highp sampler2D z;uniform vec2 px,tn;uniform vec3 sv;uniform float nA,nS;varying vec2 u;
float lz(vec2 q){return 1400./(7000.1-(texture2D(z,q).r*2.-1.)*6999.9);}
vec3 vp(vec2 q){q=(floor(q/px)+.5)*px;float Z=lz(q);return vec3((q*2.-1.)*tn*Z,-Z);}
void main(){vec2 U=u-.25*px;vec3 P=vp(U);float Z=-P.z;if(Z>95.){gl_FragColor=vec4(1.,0.,Z,1.);return;}
vec3 a=vp(U+vec2(px.x,0.))-P,b=P-vp(U-vec2(px.x,0.)),c=vp(U+vec2(0.,px.y))-P,d=P-vp(U-vec2(0.,px.y));
vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
float j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),as=tn.x/tn.y;
float rp=min((.6+.03*Z)/(Z*tn.y*2.),.14),R=rp*Z*tn.y*2.,oc=0.,R2=R*R;
for(int i=0;i<12;i++){float k=float(i);if(k>=nA)break;float t=k*2.39996+j*6.283,r=rp*sqrt((k+j*.8+.12)/nA);vec3 Q=vp(U+vec2(cos(t)/as,sin(t))*r)-P;float vv=dot(Q,Q),f=max(1.-vv/R2,0.);oc+=f*max(dot(Q,N)/sqrt(vv+1e-6)-.06-.002*Z,0.);}
float ao=clamp(1.-oc*2.3/max(nA,1.),0.,1.);
float cs=0.;if(nS>0.&&Z<60.&&dot(N,sv)>.02){float L=.2+.035*Z,th=.1+.03*Z;vec3 o=P+N*(.005+.0022*Z);
for(int i=0;i<10;i++){float k=float(i);if(k>=nS)break;float t=(k+j+.2)/nS;vec3 S=o+sv*L*t*t*1.4;vec2 q=S.xy/(-S.z*tn)*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||S.z>-.12)break;float e=-S.z-lz(q);if(e>.003+.0012*Z&&e<th){cs=1.-t*.5;break;}}cs*=1.-smoothstep(40.,60.,Z);}
gl_FragColor=vec4(mix(ao,1.,smoothstep(60.,95.,Z)),cs,Z,1.);}` });
  // 자글거림을 고르게 편다. 깊이가 다른 이웃은 섞지 않아 테두리가 번지지 않는다
  const bl = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { m: { value: raw.texture }, px: { value: new THREE.Vector2(1e-3, 1e-3) } }, vertexShader: FLAT, fragmentShader: `uniform sampler2D m;uniform vec2 px;varying vec2 u;
void main(){vec4 o=texture2D(m,u);if(o.z>95.){gl_FragColor=o;return;}vec2 s=o.xy;float W=1.,k=6./o.z;
for(int i=0;i<8;i++){float a=float(i)*.7854+.39,r=i%2==0?1.6:2.7;vec4 t=texture2D(m,u+vec2(cos(a),sin(a))*r*px);float w=max(1.-abs(t.z-o.z)*k,0.);s+=t.xy*w;W+=w;}gl_FragColor=vec4(s/W,o.z,1.);}` });
  const mk = mat => { const sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; sc.add(q); return sc; }, sA = mk(m), sB = mk(bl), cam = new THREE.Camera(), sv = new V3();
  return { rt, on: true, fine: true, px: new THREE.Vector2(1e-3, 1e-3),
    size(w, h) { const a = Math.max(2, w >> 1), b = Math.max(2, h >> 1); raw.setSize(a, b); rt.setSize(a, b); m.uniforms.px.value.set(1 / w, 1 / h); bl.uniforms.px.value.set(1 / a, 1 / b); this.px.set(1 / a, 1 / b); },
    render(renderer, view, sun, lit) { const t = Math.tan(view.fov * Math.PI / 360), M = m.uniforms; M.tn.value.set(t * view.aspect, t); sv.copy(sun).transformDirection(view.matrixWorldInverse); M.sv.value.copy(sv); M.nS.value = lit ? this.fine ? 8 : 5 : 0; M.nA.value = this.fine ? 9 : 5; renderer.setRenderTarget(raw); renderer.render(sA, cam); renderer.setRenderTarget(rt); renderer.render(sB, cam); },
  };
}

// ── 필름 색 ──
// 밝은 색은 흰색 쪽으로 부드럽게 풀리고(AgX), 그늘은 살짝 차갑고 빛은 살짝 따뜻하게. 모든 맵이 같은 필름을 쓴다
export const FILM = `
vec3 film(vec3 c,float sat){
c=mat3(.5448,.1404,.0888,.3738,.7541,.1789,.0814,.1054,.7323)*max(c,0.);c=clamp((log2(max(c,1e-9))+12.47393)/16.5,0.,1.);
vec3 x=c*c,y=x*x;c=pow(max(15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232,0.),vec3(1.26));
float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*sat;c+=mix(vec3(-.004,.001,.008),vec3(.006,.002,-.006),smoothstep(.12,.7,l))*smoothstep(.0,.2,l);
c=mat3(1.1271,-.1413,-.1413,-.1106,1.1578,-.1106,-.0165,-.0165,1.2519)*c;c=pow(max(c,0.),vec3(2.2));
return clamp(mat3(1.6605,-.1246,-.0182,-.5877,1.1329,-.1006,-.0729,-.0083,1.1187)*c,0.,1.);}
`;
// 해 자리: az는 출발 방향에서 오른쪽으로 몇 도, el은 땅에서 몇 도
export const sunAt = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return new V3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
