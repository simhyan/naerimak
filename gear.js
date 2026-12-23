// 조각한 자전거·헬멧·옷을 읽고, 천·가죽·금속·고무·도장이 빛을 저마다 다르게 받게 칠한다
import * as THREE from 'three';
export const GRIME = { value: new THREE.Color(.42, .33, .24) }; // 그 맵의 흙먼지 빛깔 (game.js가 맵마다 바꾼다)
export async function loadGear(url, dec) {
  const b = await (await fetch(url)).arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o0 = 4 + n, out = { ...h, geo: {} }; await dec.ready;
  for (const g of h.g) {
    const get = (k, mode) => { const [o, l, c, s] = g.s[k], r = new Uint8Array(c * s); dec.decodeGltfBuffer(r, c, s, new Uint8Array(b, o0 + o, l), mode); return r; }, at = k => get(k, 'ATTRIBUTES');
    const q = new THREE.BufferGeometry(), P = new Uint16Array(at('p').buffer), p = new Float32Array(g.n * 3), C = at('c'), c = new Float32Array(g.n * 3), N = new Int8Array(at('n').buffer), M = at('m'), as = new Uint8Array(g.n * 2); for (let i = 0; i < g.n; i++) { for (let k = 0; k < 3; k++) { p[i * 3 + k] = g.lo[k] + P[i * 4 + k] * g.sc; const x = C[i * 4 + k] / 255; c[i * 3 + k] = x * x; } as[i * 2] = Math.max(0, N[i * 4 + 3]) * 2; as[i * 2 + 1] = C[i * 4 + 3]; }
    q.setAttribute('position', new THREE.BufferAttribute(p, 3)); const nn = new THREE.InterleavedBuffer(N, 4); const nf = new Float32Array(g.n * 3); for (let i = 0; i < g.n; i++) for (let k = 0; k < 3; k++) nf[i * 3 + k] = N[i * 4 + k] / 127; q.setAttribute('normal', new THREE.BufferAttribute(nf, 3)); q.setAttribute('color', new THREE.BufferAttribute(c, 3)); q.setAttribute('mr', new THREE.BufferAttribute(M, 4)); q.setAttribute('as', new THREE.BufferAttribute(as, 2));
    if (g.s.u) { const u = new Int16Array(at('u').buffer), f = new Float32Array(u.length); for (let i = 0; i < u.length; i++) f[i] = u[i] / 8192; q.setAttribute('duv', new THREE.BufferAttribute(f, 2)); } else q.setAttribute('duv', new THREE.BufferAttribute(new Uint8Array(g.n * 2), 2));
    if (g.s.k) { const k = new THREE.InterleavedBuffer(at('k'), 8); q.setAttribute('skinIndex', new THREE.InterleavedBufferAttribute(k, 4, 0)); q.setAttribute('skinWeight', new THREE.InterleavedBufferAttribute(k, 4, 4, true)); }
    const I = get('i', 'TRIANGLES'); q.setIndex(new THREE.BufferAttribute(g.s.i[3] === 2 ? new Uint16Array(I.buffer) : new Uint32Array(I.buffer), 1)); q.computeBoundingSphere(); if (g.s.j) { const J = get('j', 'TRIANGLES'); q.userData.far = g.s.j[3] === 2 ? new Uint16Array(J.buffer) : new Uint32Array(J.buffer); } out.geo[g.name] = q;
  }
  return out;
}
// 글자판: 이름, 한글 이름, 등번호 여섯
let atlas; const words = () => { if (atlas) return atlas; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 512); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; const F = '"Arial Black","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif', put = (t, y, w, h) => { x.save(); x.font = `italic 900 ${h}px ${F}`; const m = x.measureText(t).width; x.translate(512, y); x.scale(w / m, 1); x.fillText(t, 0, 4); x.restore(); }; put('NAERIMAK', 64, 960, 116); put('내리막', 192, 420, 110); ['01', '24', '38', '46', '57', '82'].forEach((t, i) => { x.save(); x.font = `italic 900 200px ${F}`; const m = x.measureText(t).width; x.translate((i + .5) * 1024 / 6, 388); x.scale(148 / m, 1); x.fillText(t, 0, 6); x.restore(); }); atlas = new THREE.CanvasTexture(c); atlas.anisotropy = 8; return atlas; };
const NOISE = `float gh(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float gn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// 무늬: 조각할 때의 자리(vLp)로 칠해 어떤 각도에서도 금이 또렷하다. 옷은 달리는 자세 좌표, 헬멧은 머리 좌표. 갈림길 양쪽을 다 셈한 뒤 고르면 경계에 점선이 안 생긴다
const PAINT = `const vec3 INK=vec3(.011,.012,.015),SNW=vec3(.66,.65,.62);
float aa(float d){return clamp(.5-d/max(fwidth(d),1e-5),0.,1.);}
float seg(vec3 p,vec3 a,vec3 b,out float t){vec3 d=b-a;t=dot(p-a,d)/dot(d,d);return length(p-a-clamp(t,0.,1.)*d);}
float word(vec2 q,float row){float k=texture2D(tA,vec2(q.x+.5,1.-(row+.5-q.y)*.25)).r;return all(lessThan(abs(q),vec2(.49)))?k:0.;}
float num(vec2 w){float k=texture2D(tA,vec2((uNo+w.x+.5)/6.,(w.y+.5)*.5)).r;return all(lessThan(abs(w),vec2(.49)))?k:0.;}
void dress(int sl,float nv,inout vec3 c){vec3 q=vLp;float ax=abs(q.x);vec3 T=uC[2],MK=dot(T,vec3(.3,.59,.11))>.4?INK:SNW;
 if(sl==1&&gK==2.){vec2 o=q.yz-vec2(.366,-.036);float s=dot(o,vec2(.7676,.6409)),p=dot(o,vec2(-.6409,.7676)),l=s+.45*p,h=s-.35*p;                // 몸틀: 양 끝만 팀 빛깔
  c=mix(c,INK,max(aa(l-.128),aa(.560-h)));c=mix(c,T,max(aa(l-.112),aa(.578-h)));}
 else if(sl==3){float v=q.y*.94+q.z*.34,u=q.z*.94-q.y*.34;                                   // 헬멧
  float mid=max(ax-(.0165+.012*smoothstep(.10,-.12,u)),.045-q.y),edge=max(ax-(.0215+.013*smoothstep(.10,-.12,u)),.045-q.y);
  float wing=max(max(v-(.056-.22*max(u+.005,0.)),(.0060+.10*max(u+.02,0.))-v),.050-ax),wedge=max(max(v-(.064-.22*max(u+.005,0.)),(-.0030+.10*max(u+.02,0.))-v),.050-ax);
  float chin=v+.060-.10*(u-.05),lipc=abs(v+.0545-.10*(u-.05))-.0016,rib=max(abs(ax-.036)-.012,q.z-.215);
  vec3 k=mix(c,INK,aa(.066-ax));k=mix(k,T,aa(rib));k=mix(INK*1.4,k,step(.0701+(q.z-.085)*.36-1.3*ax*ax+.0042*exp(-pow((ax-.036)/.0085,2.)),q.y));vec3 e=mix(c,INK,max(aa(edge),aa(wedge)));e=mix(e,T,max(aa(mid),aa(wing)));e=mix(e,INK,aa(chin));e=mix(e,T,aa(lipc)*step(-.06,q.z));e=mix(e,INK*1.2,aa(max(abs(q.y+.004+.02*q.z)-.019,q.z-.079)));
  c=q.z>.0&&q.y>.045&&vMr.y>.39?k:e;}
 else if(sl==2&&gK==6.){                                                                 // 저지
  vec3 o=q-vec3(0.,1.009,-.43),a=vec3(ax,q.yz);float t=dot(o,vec3(0.,.5856,.8106)),b=dot(o,vec3(0.,.8106,-.5856)),t1,t2,d1=seg(a,vec3(.206,1.303,-.01),vec3(.444,1.19,.086),t1),d2=seg(a,vec3(.444,1.19,.086),vec3(.317,1.19,.319),t2);
  vec3 up=mix(c,INK,aa(abs(t1-.60)-.115));up=mix(up,MK,aa(abs(t1-.60)-.045));                 // 위팔: 두 줄 띠
  vec3 lo=mix(c,INK,aa(.42-t2));lo=mix(lo,MK,aa(abs(t2-.385)-.030));                          // 아래팔: 소매 끝은 먹빛
  float side=(.158-.030*smoothstep(.02,.18,t)+.040*smoothstep(.26,.42,t))-ax,yoke=.492+.10*ax-t;
  float ch=abs(fract((t+ax*.75)*11.)-.5)-.17;vec3 to=mix(c,c*.52,aa(ch)*smoothstep(.215,.06,t));                     // 허리: 옅은 빗금
  to=mix(to,INK,aa(max(side,b-.085)));to=mix(to,INK,aa(yoke));to=mix(to,MK,aa(abs(yoke-.0125)-.0035));
  vec2 w=vec2(-q.x/.225,(t-.300)/.178);float n=num(w),n2=max(max(num(w+vec2(.022,0.)),num(w-vec2(.022,0.))),max(num(w+vec2(0.,.028)),num(w-vec2(0.,.028)))),nm=word(vec2(-q.x/.250,(t-.424)/.040),0.),ko=word(vec2(q.x/.200,(t-.345)/.075),1.);
  if(b>0.){to=mix(to,MK.r>.3?INK:SNW,n2);to=mix(to,MK,n);to=mix(to,MK,nm);}else to=mix(to,MK,ko);
  c=min(d1,d2)<.088&&ax>.212?(d1<d2?up:lo):to;}
 else if(sl==4&&gK==7.){                                                                 // 바지
  vec3 a=vec3(ax,q.yz),H=vec3(.087,1.03,-.451);float th,tc;vec3 K=q.x>0.?vec3(.238,.828,-.152):vec3(.169,.813,-.136),A=q.x>0.?vec3(.145,.475,-.285):vec3(.145,.475,.055);float d1=seg(a,H,K,th),d2=seg(a,K,A,tc);
  float up=dot(a-H,normalize(cross(normalize(K-H),vec3(1.,0.,0.)))),pn=max(abs(up-.004)-(.042-.026*th),abs(th-.56)-.34);
  float wd=word(vec2((th-.56)*.36/.165*(q.x>0.?-1.:1.),(up-.004)/.036),1.);vec3 k=mix(c,MK,aa(max(abs(up-.004)-(.047-.026*th),abs(th-.56)-.352))*.8);k=mix(k,T,aa(pn));k=mix(k,MK,wd);k=ax>.10+.10*th?k:c;
  vec3 e=mix(c,c*1.9+vec3(.004),aa(abs(tc-.16)-.13)*.8);e=mix(e,T,aa(abs(tc-.315)-.010));c=d1<d2?k:e;}
 else if(sl==5&&gK==8.){vec3 a=vec3(ax,q.yz)-vec3(.317,1.19,.319);float f=dot(a,vec3(-.479,0.,.878));                                      // 장갑: 손목 끈과 손등 덧댐
  c=mix(c,T,aa(abs(f+.0120)-.0090));c=mix(c,c*2.2+vec3(.006),aa(max(abs(f-.040-.25*(a.x+.02))-.011,.010-a.y)));}
 if(gK==9.)c=mix(c,vec3(.50,.06,.30),pow(1.-nv,1.6));}`; // 고글: 비스듬할수록 자줏빛 도는 거울
// 갈래(kind): 0 고무·플라스틱 1 금속 2 도장 3 타이어 4 구멍 난 원판 5 글자 6 저지 7 바지 8 가죽 9 렌즈 10 살갗
export function gearMat(slots, o = {}) { // slots: [자전거, 윗옷, 헬멧, 바지, 장갑] 빛깔
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, envMapIntensity: 1, ...(o.mat || {}) }), U = m.userData.u = { uC: { value: [new THREE.Color(1, 1, 1), ...slots] }, uD: GRIME, tA: { value: words() }, uCut: o.cut || { value: 0 }, uNo: { value: o.no || 0 }, ...(o.u || {}) };
  m.customProgramCacheKey = () => 'gear' + (o.key || ''); m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = `attribute vec4 mr;attribute vec2 as,duv;varying vec4 vMr;varying vec3 vLp;varying vec2 vAs,vDu;${o.vhead || ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvMr=mr*vec4(1./255.,1./255.,1.,1./255.);vLp=position;vAs=as*vec2(1./254.,1.);vDu=duv;${o.vert || ''}`);
    s.fragmentShader = `#define SUN_K smoothstep(-.02,gK>5.&&gK<9.?.36:.16,dot(normal,directLight.direction))
uniform vec3 uC[6];uniform vec3 uD;uniform sampler2D tA;uniform float uCut,uNo;varying vec4 vMr;varying vec3 vLp;varying vec2 vAs,vDu;float gK,gDust,gRough,gMetal;\n${NOISE}\n${PAINT}\n${o.head || ''}\n` + s.fragmentShader
      .replace('#include <map_fragment>', `gK=floor(vMr.z+.5);int sl=int(vAs.y+.5);gRough=vMr.y;gMetal=vMr.x;float ndv=clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);${o.cutc || ''}
        if(gK==5.){float q=texture2D(tA,vDu).r;if(q<.45)discard;}
        if(gK==4.){float r=length(vLp.yz),a=atan(vLp.z,vLp.y)*36./6.2831853;float i=floor(a);vec2 q=vec2((fract(a)-.5)*r*.1745,r-.0878-.0042*mod(i,2.)-.0012);if(length(q)<.0029)discard;}`)
      .replace('#include <color_fragment>', `diffuseColor.rgb*=vColor.rgb;if(sl>0)diffuseColor.rgb*=uC[sl];
        dress(sl,ndv,diffuseColor.rgb);${o.paint || ''}
        float g1=gn(vLp*27.),g2=gn(vLp*vec3(140.,95.,95.));
        if(gK==1.){float w=smoothstep(.18,.34,gRough);gRough=clamp(gRough+w*(.16*(g2-.5)+.10*(g1-.5)),.08,1.);diffuseColor.rgb*=1.+w*.16*(g2-.5);}
        if(gK==6.||gK==7.){diffuseColor.rgb*=(.93+.14*g2)*(1.+(gK==6.?.55:.40)*pow(1.-ndv,2.5));} // 천: 결이 빛을 흩어 가장자리가 부옇게 밝다
        if(gK==8.){gRough=clamp(gRough-.10+.26*g2,.3,1.);diffuseColor.rgb*=.80+.4*g2;}                // 가죽: 닳은 데만 은은하게 윤이 난다
        if(gK==2.||gK==5.){gRough=clamp(gRough+.12*(g1-.45),.1,1.);}
        if(gK==3.){diffuseColor.rgb*=.8+.5*g1;}
        gDust=vMr.w*(gK>5.?.35+.5*smoothstep(.1,.9,g1*.5+g2*.5):smoothstep(.05,1.,g1*.62+g2*.45));if(gK==3.)gDust*=.45+.75*smoothstep(.335,.356,length(vLp.yz));
        diffuseColor.rgb=mix(diffuseColor.rgb,uD*(.75+.5*g2),gDust*.62);gMetal*=1.-gDust*.9;gRough=mix(gRough,.95,gDust);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
      .replace('#include <aomap_fragment>', `float gAo=vAs.x;reflectedLight.indirectDiffuse*=gAo;reflectedLight.indirectSpecular*=gAo*gAo;reflectedLight.directDiffuse*=mix(1.,gAo,.35);reflectedLight.directSpecular*=gAo*(gK==6.||gK==7.?.25:1.);${o.post || ''}`);
  }; return m;
}
