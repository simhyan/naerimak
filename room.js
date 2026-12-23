// 같이 하기: 방장 폰이 방 번호를 열고 최대 6명이 들어온다. 폰마다 자기 선수를 굴리고 자리만 나눈다
import { createNet } from './net.js';
import { inviteSheet } from './gq.js';
export const NAMES = ['빨강', '노랑', '파랑', '하양', '초록', '검정'], COLS = ['#d61f2b', '#f2b705', '#2f6fd6', '#eef0f2', '#1f9b52', '#3a3d44'];
const MAX = 6;
// G: { load(map, diff), start(slots), pick(), state(), stateOf(), apply(slot, m), toMenu(), gone(slot), changed() }
export function makeRoom(G) {
  const $ = q => document.querySelector(q), P = $('#roomP'), msg = t => { $('#roomP .msg').textContent = t || ''; };
  let players = [], mySlot = 0, race = 0, ready = new Set(), wait = 0, pend = null, acc = 0, inRoom = false, busy = false, loading = false;
  const net = createNet({ onOpen, onMsg, onLeave, onFail });
  const slotOf = id => players.find(p => p.pid === id)?.slot, others = () => players.filter(p => p.pid !== net.pid);
  function show(v) { P.dataset.v = v || ''; P.classList.toggle('on', !!v); if (v === 'join') setTimeout(() => $('#roomP input').focus(), 50); }
  function draw() { // 첫 화면의 방 줄
    const box = $('#roomInfo'); document.body.classList.toggle('inroom', inRoom); document.body.classList.toggle('guest', inRoom && !net.isHost); G.changed();
    if (!inRoom) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="rc"><small>방 번호</small><b>${net.code}</b></div><div class="rp">${players.slice().sort((a, b) => a.slot - b.slot).map(p => `<i style="--c:${COLS[p.slot]}">${p.pid === net.pid ? '나' : NAMES[p.slot]}</i>`).join('')}</div><button class="qr">초대 QR</button><button class="out">나가기</button>`;
    box.querySelector('.qr').onclick = () => inviteSheet(location.origin + location.pathname + '?room=' + net.code, `친구 초대 · 방 번호 ${net.code}`);
    box.querySelector('.out').onclick = leave;
  }
  function onOpen(code) { inRoom = true; busy = false; show(''); msg(''); if (net.isHost) { players = [{ pid: net.pid, slot: 0 }]; mySlot = 0; } draw(); }
  function onFail(t) { busy = false; inRoom = false; players = []; draw(); show('pick'); msg(t || '연결하지 못했어요. 다시 해 주세요.'); G.toMenu(); }
  function sendList() { const m = { t: 'list', players, ...G.pick() }; net.all(m); draw(); }
  function onLeave(id) { const s = slotOf(id); players = players.filter(p => p.pid !== id); ready.delete(id); if (s !== undefined) G.gone(s); sendList(); check(); }
  function onMsg(id, m) {
    if (net.isHost) {
      if (m.t === 'join') { if (players.some(p => p.pid === id)) return sendList(); if (players.length >= MAX) { net.to(id, { t: 'full' }); return; } let s = 0; while (players.some(p => p.slot === s)) s++; players.push({ pid: id, slot: s }); sendList(); return; }
      if (m.t === 'ready' && m.race === race) { ready.add(id); check(); return; }
      if (m.t === 'st') { const s = slotOf(id); if (s === undefined) return; m.p = s; G.apply(s, m); net.all(m, id); }
      return;
    }
    if (m.t === 'list') { players = m.players; mySlot = players.find(p => p.pid === net.pid)?.slot ?? 0; draw(); if (G.state() === 'menu' || G.state() === 'load') G.load(m.map, m.diff, true, m.gun); return; }
    if (m.t === 'full') { net.close(); onFail('방이 꽉 찼어요 (6명).'); return; }
    if (m.t === 'load') { pend = null; loading = true; G.load(m.map, m.diff, false, m.gun).then(() => { loading = false; net.send({ t: 'ready', race: m.race }); if (pend) { const s = pend; pend = null; G.start(s); } }); return; }
    if (m.t === 'start') { if (loading || G.state() === 'load') pend = m.slots; else G.start(m.slots); return; }
    if (m.t === 'st') G.apply(m.p, m);
    if (m.t === 'menu') G.toMenu();
  }
  function check() { if (!wait) return; if (others().every(p => ready.has(p.pid))) begin2(); }
  function begin2() { clearTimeout(wait); wait = 0; const slots = players.map(p => p.slot); net.all({ t: 'start', slots }); G.start(slots); }
  async function begin() { // 방장이 출발: 모두 맵을 불러오면 같이 출발
    if (wait) return; race++; ready = new Set(); await G.load(); const m = { t: 'load', race, ...G.pick() }; net.all(m); if (!others().length) return begin2(); wait = setTimeout(begin2, 20000);
  }
  function leave() { clearTimeout(wait); wait = 0; net.close(); inRoom = false; players = []; draw(); G.toMenu(true); }
  // 화면 단추
  $('#roomB').onclick = () => { if (G.state() !== 'menu') return; show('pick'); msg(''); };
  P.querySelector('.mk').onclick = async () => { if (busy) return; busy = true; msg('방을 여는 중…'); try { await net.open(); } catch { onFail('방을 열지 못했어요. 인터넷을 확인해 주세요.'); } };
  P.querySelector('.jn').onclick = () => { show('join'); msg(''); };
  P.querySelector('.go').onclick = async () => { const c = $('#roomP input').value.replace(/\D/g, ''); if (c.length !== 5) { msg('번호 다섯 자리를 넣어 주세요.'); return; } if (busy) return; busy = true; msg('들어가는 중…'); try { await net.join(c); } catch { onFail('그 번호의 방을 찾지 못했어요.'); } };
  $('#roomP input').addEventListener('keydown', e => { if (e.key === 'Enter') P.querySelector('.go').click(); });
  for (const b of P.querySelectorAll('.x')) b.onclick = () => { show(''); msg(''); };
  { const c = new URLSearchParams(location.search).get('room') || ''; if (/^\d{5}$/.test(c)) { show('join'); $('#roomP input').value = c; msg('초대받은 방 번호예요. 들어가기를 눌러 주세요.'); } } // 초대 QR로 들어온 사람
  return {
    get on() { return inRoom; }, get host() { return inRoom && net.isHost; }, get slot() { return mySlot; }, get count() { return players.length; },
    begin, leave, menu() { if (inRoom && net.isHost) net.all({ t: 'menu' }); }, picked() { if (inRoom && net.isHost) sendList(); },
    tick(dt) { if (!inRoom) return; acc += dt; if (acc < 1 / 12) return; acc = 0; const m = G.stateOf(); if (!m) return; m.t = 'st'; m.p = mySlot; if (net.isHost) net.all(m); else net.send(m); },
  };
}
