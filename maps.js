// 게임과 맵 목록. 맵 파일은 모두 maps 폴더에 있다
// 자전거(내리막): 맵 파일은 def(길)와 build(연장, 장면, 눈금)를 내보낸다. stars: 길 자체의 어려움 1~4
// 이어 붙인 맵: 비슷한 두 맵을 한 코스로(join.js). 이음매는 짧은 굴
// 서킷: 맵 파일은 닫힌 길의 점(CP)과 이름, 바퀴 수를 내보낸다
import { join } from './join.js';
const two = (id, a, b, o) => () => Promise.all([a(), b()]).then(([A, B]) => join(id, A, B, o));
export const MAPS = [
  { id: 'classic', name: '세 고개', stars: 3, load: () => import('./maps/bike/classic.js') },
  { id: 'jungle', name: '밀림', stars: 3, load: () => import('./maps/bike/jungle.js') },
  { id: 'castle', name: '고성', stars: 3, load: () => import('./maps/bike/castle.js') },
  { id: 'redcliff', name: '붉은 절벽', stars: 3, load: () => import('./maps/bike/redcliff.js') },
  { id: 'redcliff2', name: '아침 절벽', stars: 3, load: () => import('./maps/bike/redcliff2.js') },
  { id: 'fjordcoast', name: '피오르 해안', stars: 3, load: two('fjordcoast', () => import('./maps/bike/fjord.js'), () => import('./maps/bike/coast.js'), { rock: [.55, .58, .6] }) },
  { id: 'canyon', name: '사막 노을', stars: 4, load: two('canyon', () => import('./maps/bike/desert.js'), () => import('./maps/bike/dusk.js'), { rock: [.85, .5, .36] }) },
  { id: 'firesnow', name: '눈과 불', stars: 4, load: two('firesnow', () => import('./maps/bike/serpent.js'), () => import('./maps/bike/volcano.js'), { rock: [.5, .5, .52] }) },
  { id: 'ridge', name: '구름 능선', stars: 4, load: () => import('./maps/bike/ridge.js') },
  { id: 'arena', name: '흙 경기장', stars: 3, load: () => import('./maps/bike/arena.js') },
];
export const CIRCUITS = [
  { id: 'sol', name: '솔숲 서킷', stars: 3, load: () => import('./maps/circuit/sol.js') },
  { id: 'danpung', name: '단풍 계곡', stars: 4, load: () => import('./maps/circuit/danpung.js') },
  { id: 'haesal', name: '햇살 언덕', stars: 3, load: () => import('./maps/circuit/haesal.js') },
];
export const GAMES = [{ id: 'bike', name: '자전거', page: './' }, { id: 'circuit', name: '서킷', page: 'race.html' }];
