// 게임과 맵 목록. 맵 파일은 모두 maps 폴더에 있다
// 자전거(내리막): 맵 파일은 def(길)와 build(연장, 장면, 눈금)를 내보낸다. stars: 길 자체의 어려움 1~4
// 서킷: 맵 파일은 닫힌 길의 점(CP)과 이름, 바퀴 수를 내보낸다
export const MAPS = [
  { id: 'coast', name: '해안', stars: 2, load: () => import('./maps/bike/coast.js') },
  { id: 'classic', name: '세 고개', stars: 3, load: () => import('./maps/bike/classic.js') },
  { id: 'jungle', name: '밀림', stars: 3, load: () => import('./maps/bike/jungle.js') },
  { id: 'castle', name: '고성', stars: 3, load: () => import('./maps/bike/castle.js') },
  { id: 'desert', name: '사막 협곡', stars: 3, load: () => import('./maps/bike/desert.js') },
  { id: 'fjord', name: '피오르', stars: 3, load: () => import('./maps/bike/fjord.js') },
  { id: 'redcliff', name: '붉은 절벽', stars: 3, load: () => import('./maps/bike/redcliff.js') },
  { id: 'volcano', name: '화산', stars: 3, load: () => import('./maps/bike/volcano.js') },
  { id: 'dusk', name: '노을 협곡', stars: 4, load: () => import('./maps/bike/dusk.js') },
  { id: 'serpent', name: '설산 뱀길', stars: 4, load: () => import('./maps/bike/serpent.js') },
  { id: 'ridge', name: '구름 능선', stars: 4, load: () => import('./maps/bike/ridge.js') },
];
export const CIRCUITS = [
  { id: 'sol', name: '솔숲 서킷', stars: 3, load: () => import('./maps/circuit/sol.js') },
];
export const GAMES = [{ id: 'bike', name: '자전거', page: './' }, { id: 'circuit', name: '서킷', page: 'race.html' }];
