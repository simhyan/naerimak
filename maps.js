// 맵 목록. 맵 파일은 def(길)와 build(연장, 장면, 눈금)를 내보낸다
// stars: 길 자체의 어려움 1~4
export const MAPS = [
  { id: 'coast', name: '해안', stars: 2, load: () => import('./maps/coast.js') },
  { id: 'classic', name: '세 고개', stars: 3, load: () => import('./world.js') },
  { id: 'jungle', name: '밀림', stars: 3, load: () => import('./maps/jungle.js') },
  { id: 'castle', name: '고성', stars: 3, load: () => import('./maps/castle.js') },
  { id: 'desert', name: '사막 협곡', stars: 3, load: () => import('./maps/desert.js') },
  { id: 'fjord', name: '피오르', stars: 3, load: () => import('./maps/fjord.js') },
  { id: 'redcliff', name: '붉은 절벽', stars: 3, load: () => import('./maps/redcliff.js') },
  { id: 'volcano', name: '화산', stars: 3, load: () => import('./maps/volcano.js') },
  { id: 'dusk', name: '노을 협곡', stars: 4, load: () => import('./maps/dusk.js') },
  { id: 'serpent', name: '설산 뱀길', stars: 4, load: () => import('./maps/serpent.js') },
  { id: 'ridge', name: '구름 능선', stars: 4, load: () => import('./maps/ridge.js') },
];
