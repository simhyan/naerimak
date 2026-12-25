// 같이 하기: 방장 폰이 방 번호를 열고 최대 6명이 들어온다. 폰마다 자기 선수를 굴리고 자리만 나눈다
import { createNet } from './net.js';
import { inviteSheet } from './gq.js';
export const NAMES = ['빨강', '노랑', '파랑', '하양', '초록', '검정'], COLS = ['#d61f2b', '#f2b705', '#2f6fd6', '#eef0f2', '#1f9b52', '#3a3d44'];
const MAX = 6;
// G: { load(map, diff), start(slots), pick(), state(), stateOf(), apply(slot, m), toMenu(), gone(slot), changed() }
export function makeRoom(G) {
  const $ = q => document.querySelector(q), P = $('#roomP'), msg = t => { $('#roomP .msg').textContent = t || ''; };
  let players = [], mySlot = 0, race = 0, ready = new Set(), wait = 0, pend = null, acc = 0, inRoom = false, busy = false, going = false, okRace = 0, jobN = 0, late = false, skip = new Set(), rd = {}, seen = {};
  const net = createNet({ onOpen, onMsg, onLeave, onFail, onWait: w => note(w ? '다시 연결하는 중…' : ''), quiet: () => G.racing() ? 15000 : 60000 });
  const HOLD = '방장이 출발을 누르면 같이 시작해요', note = t => { $('.wait').textContent = t || (late ? '방장이 달리는 중이에요. 다음 판부터 같이 해요' : HOLD); };
  const waiting = () => { if (inRoom && !net.isHost) return; const n = others().filter(p => going && wait ? !ready.has(p.pid) : !isRd(p)).length; $('#start').textContent = going ? (n ? `모두 READY가 되면 출발해요 (${n}명 남음)` : '곧 출발해요') : inRoom && n ? '출발 (친구 준비 중 ⏳)' : '출발'; document.body.classList.toggle('going', going); };
  const slotOf = id => players.find(p => p.pid === id)?.slot, others = () => players.filter(p => p.pid !== net.pid);
  function show(v) { P.dataset.v = v || ''; P.classList.toggle('on', !!v); if (v === 'join') setTimeout(() => $('#roomP input').focus(), 50); }
  // 준비 상태: 손님이 맵을 다 받으면 그 맵 이름을 알려 오고, 방장이 모두의 상태를 나눈다
  const keyOf = m => m.map + '|' + (m.gun ? 1 : 0), isRd = p => net.isHost ? p.pid === net.pid || rd[p.pid] === keyOf(G.pick()) : !!seen[p.pid];
  function states() { if (net.isHost) { const s = {}; for (const p of players) s[p.pid] = isRd(p) ? 1 : 0; net.all({ t: 'rds', s }); } for (const p of players) { const e = document.querySelector(`#roomInfo .pl[data-s="${p.slot}"]`); if (!e) continue; const ok = isRd(p); e.classList.toggle('ok', ok); e.querySelector('b').innerHTML = ok ? 'READY' : '<span class="hg">⏳</span> 들어오는 중'; } waiting(); }
  function draw() { // 첫 화면의 방 줄
    const box = $('#roomInfo'); document.body.classList.toggle('inroom', inRoom); document.body.classList.toggle('guest', inRoom && !net.isHost); G.changed();
    if (!inRoom) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="rc"><small>방 번호</small><b>${net.code}</b></div><div class="rp">${players.slice().sort((a, b) => a.slot - b.slot).map(p => `<div class="pl" data-s="${p.slot}"><i style="--c:${COLS[p.slot]}">${p.pid === net.pid ? '나' : NAMES[p.slot]}</i><b></b></div>`).join('')}</div><button class="qr">초대 QR</button><button class="out">나가기</button>`;
    box.querySelector('.qr').onclick = () => inviteSheet(location.origin + location.pathname + '?room=' + net.code, `친구 초대 · 방 번호 ${net.code}`);
    box.querySelector('.out').onclick = leave; states();
  }
  function onOpen(code) { inRoom = true; busy = false; show(''); msg(''); if (net.isHost) { players = [{ pid: net.pid, slot: 0 }]; mySlot = 0; } draw(); }
  function onFail(t) { net.close(); stop(); busy = false; inRoom = false; players = []; draw(); show('pick'); msg(t || '연결하지 못했어요. 다시 해 주세요.'); G.toMenu(); }
  function sendList() { const m = { t: 'list', players, go: going ? 1 : 0, run: G.racing() ? 1 : 0, ...G.pick() }; net.all(m); draw(); }
  function onLeave(id) { const s = slotOf(id); players = players.filter(p => p.pid !== id); ready.delete(id); skip.delete(id); delete rd[id]; if (s !== undefined) G.gone(s); sendList(); check(); }
  function onMsg(id, m) {
    if (net.isHost) {
      if (m.t === 'join') { if (players.some(p => p.pid === id)) { sendList(); if (going && wait) net.to(id, loadMsg()); return; } if (players.length >= MAX) { net.to(id, { t: 'full' }); return; } let s = 0; while (players.some(p => p.slot === s)) s++; players.push({ pid: id, slot: s }); sendList(); if (going && wait) { net.to(id, loadMsg()); waiting(); } return; }
      if (m.t === 'ready' && m.race === race) { ready.add(id); if (m.bad) skip.add(id); waiting(); check(); return; }
      if (m.t === 'rdy') { rd[id] = m.key; states(); return; }
      if (m.t === 'st') { const s = slotOf(id); if (s === undefined) return; m.p = s; G.apply(s, m); net.all(m, id); }
      return;
    }
    if (m.t === 'list') { players = m.players; mySlot = players.find(p => p.pid === net.pid)?.slot ?? 0; late = !!m.run && !G.racing(); note(); draw(); if (!G.racing() && !m.go) prep(m); return; }
    if (m.t === 'rds') { seen = m.s; states(); return; }
    if (m.t === 'full') { net.close(); onFail('방이 꽉 찼어요 (6명).'); return; }
    if (m.t === 'load') { late = false; note(); pend = null; prep(m, m.race); return; }
    if (m.t === 'start') { pend = m; tryStart(); return; }
    if (m.t === 'st') G.apply(m.p, m);
    if (m.t === 'menu') { late = false; note(); G.toMenu(); }
  }
  function check() { if (!wait) return; if (others().every(p => ready.has(p.pid))) begin2(); }
  // 손님: 맵 받기는 한 번에 하나씩, 늘 마지막 것만. 다 받은 뒤에야 준비됐다고 알리고, 출발 신호가 먼저 와 있으면 그때 떠난다
  let line = Promise.resolve();
  function prep(m, r) {
    const n = ++jobN, key = keyOf(m); okRace = 0; if (keyOf(G.pick()) !== key || G.state() === 'load') net.send({ t: 'rdy', key: '' });
    line = line.then(async () => { await G.idle(); if (n !== jobN) return; let bad = 0; try { await G.load(m.map, m.diff, !r, m.gun); await G.idle(); } catch (e) { console.warn(e); bad = 1; } if (n !== jobN) return; if (!G.racing()) G.changed(); net.send({ t: 'rdy', key: bad ? '' : key }); if (!r) return; net.send({ t: 'ready', race: r, bad }); if (bad) { note('맵을 받지 못했어요. 다음 판에 다시 해 볼게요'); return; } okRace = r; tryStart(); });
  }
  function tryStart() { if (!pend || !okRace || pend.race && pend.race !== okRace) return; const s = pend.slots; pend = null; G.start(s); }
  const loadMsg = () => ({ t: 'load', race, ...G.pick() });
  function begin2() { clearTimeout(wait); wait = 0; going = false; const slots = players.filter(p => !skip.has(p.pid)).map(p => p.slot); waiting(); net.all({ t: 'start', slots, race }); G.start(slots); }
  async function begin() { // 방장이 출발: 모두 맵을 불러오면 같이 출발
    if (going) return; going = true; race++; ready = new Set(); skip = new Set(); const r = race; waiting();
    try { await G.idle(); await G.load(); await G.idle(); } catch (e) { console.warn(e); if (r === race) { going = false; waiting(); } return; }
    if (!going || r !== race) return; net.all(loadMsg()); waiting(); if (!others().length) return begin2(); wait = setTimeout(begin2, 25000); check();
  }
  function stop() { rd = {}; seen = {}; clearTimeout(wait); wait = 0; going = false; pend = null; okRace = 0; jobN++; late = false; ready = new Set(); skip = new Set(); note(); waiting(); }
  function leave() { stop(); net.close(); inRoom = false; players = []; draw(); G.toMenu(true); }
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
    get going() { return going; }, waiting, begin, leave, menu() { if (inRoom && net.isHost) net.all({ t: 'menu' }); }, picked() { if (inRoom && net.isHost) sendList(); },
    tick(dt) { if (!inRoom) return; acc += dt; if (acc < 1 / 12) return; acc = 0; const m = G.stateOf(); if (!m) return; m.t = 'st'; m.p = mySlot; if (net.isHost) net.all(m); else net.send(m); },
  };
}
