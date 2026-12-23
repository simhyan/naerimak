// 하늘의 새 떼: 앞쪽 하늘을 천천히 돈다. 날개는 셰이더에서 젓는다. 겉모습만 바꾸고 부딪히지는 않는다
// 길가의 풀과 돌은 kit.js의 verge가 맵마다 심는다(촘촘함은 g 값)
import * as THREE from 'three';
import * as K from './track.js';

export function makeBirds(time) {
  const r = K.rnd(4711);
  const BN = 13, bg = new THREE.InstancedBufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .34, 0, 0, -.3, 1, 0, -.12, 0, 0, .34, 0, 0, -.3, -1, 0, -.12], 3));
  bg.setAttribute('sd', new THREE.InstancedBufferAttribute(new Float32Array(BN * 4).map(() => r()), 4)); bg.instanceCount = BN;
  const birds = new THREE.Mesh(bg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: time, c: { value: new THREE.Color(.03, .035, .045) }, fc: { value: new THREE.Color() } },
    vertexShader: `attribute vec4 sd;uniform float t;void main(){float a=t*.11+sd.x*.5,R=62.+sd.y*26.;vec3 o=vec3(cos(a)*R,sd.z*16.+sin(t*.5+sd.w*6.)*2.,sin(a)*R);vec2 f=vec2(-sin(a),cos(a)),q=vec2(f.y,-f.x);
      float gl=smoothstep(-.2,.5,sin(t*.7+sd.w*9.)),w=sin(t*(8.+sd.y*3.)+sd.x*20.)*(.25+.55*gl);vec3 p=position*(1.1+sd.w*.5);float wx=abs(p.x);p.y+=wx*w;p.x*=1.-.25*abs(w);gl_Position=projectionMatrix*modelViewMatrix*vec4(o+vec3(q.x*p.x+f.x*p.z,p.y,q.y*p.x+f.y*p.z),1.);}`,
    fragmentShader: 'uniform vec3 c,fc;void main(){gl_FragColor=vec4(mix(c,fc,.35),1.);}' })); birds.frustumCulled = false;
  return { o: birds, at(s, hide, fog) { birds.visible = !hide; if (hide) return; K.pos(Math.min(900 * Math.round((s + 260) / 900), K.L), 0, 34, birds.position); birds.updateMatrixWorld(); birds.material.uniforms.fc.value.copy(fog); } };
}
