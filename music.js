// 배경음악: 무료로 쓸 수 있는 곡에서 자연스럽게 되풀이되는 자리를 잘라 씀(만드는 글은 게임음악/무료곡/loop.py). 첫 화면에서는 문 너머처럼 작게, 달리면 앞으로 나온다
const LIST = { bike: [5, 6, 7, 8], gun: [9, 10, 5], circuit: [5, 7, 8, 6] }, PRE = .5; // 앞뒤에 이어지는 0.5초를 덧붙여 두어 되풀이할 때 틈이 없다
const TR = { 5: ['Drive', 'Zane Little Music', 47.99977324], 6: ['Midnight Cruiser', 'Zane Little Music', 57.03002268], 7: ['Barriers', 'Zane Little Music', 105.29031746], 8: ['Plomo', 'LushoGames', 55.55256236], 9: ['Rocket Power', 'Kevin MacLeod · CC BY 4.0', 46.15378685], 10: ['Ready Aim Fire', 'Kevin MacLeod · CC BY 4.0', 66.97673469] }; // 이름, 만든 사람, 한 바퀴 길이(초)
const LV = { menu: [.4, 3200], race: [.68, 19000], end: [.44, 5000] }; // 휴대폰 스피커로도 들리게: 달릴 때 음악이 바람·바퀴 소리보다 앞에 있다
let A = null, g, f, src = null, buf = null, cur = 0, raced = false, mood = 'menu', turn = 0, kindOf = () => 'bike';
export let quiet = localStorage.getItem('naerimak-mute') === '1', music = localStorage.getItem('naerimak-bgm') !== '0';
const set = (t = .25) => { if (!A) return; const [v, c] = LV[mood], n = A.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(music && !quiet ? v : 0, n, t); f.frequency.setTargetAtTime(c, n, t); };
export function duck(sec, k = .3) { if (!A || !music || quiet) return; const n = A.currentTime, v = LV[mood][0]; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(v * k, n, .07); g.gain.setTargetAtTime(v, n + sec, .35); } // 비명이 들리도록 음악이 잠깐 물러난다
function stop() { if (!src) return; try { src.stop(); } catch { } src.disconnect(); src = null; }
function start() { if (!A || !buf || !music || quiet) return; stop(); src = A.createBufferSource(); src.buffer = buf; src.loop = true; src.loopStart = PRE; src.loopEnd = PRE + TR[cur][2]; src.connect(f); src.start(0, PRE); if (mood === 'race') say(`♪ ${TR[cur][0]} · ${TR[cur][1]}`, 3200); }
async function next(tries = 0) { // 바로 앞 곡이 아닌 것으로
  const t = ++turn, l = LIST[kindOf()] || LIST.bike, c = l.filter(n => n !== cur), n = c[Math.random() * c.length | 0];
  try { const r = await fetch(`a/bgm${n}.mp3?v=1`); if (!r.ok) throw 0; const b = await A.decodeAudioData(await r.arrayBuffer()); if (t !== turn) return; stop(); buf = b; cur = n; raced = mood === 'race'; start(); } catch { if (t === turn && tries < 4) setTimeout(() => { if (t === turn && music && !quiet) next(tries + 1); }, 1200 * (tries + 1)); } // 못 받거나 못 읽으면 다시
}
export const master = ctx => { const m = ctx.createDynamicsCompressor(); m.threshold.value = -5; m.knee.value = 4; m.ratio.value = 14; m.attack.value = .002; m.release.value = .12; m.connect(ctx.destination); return m; }; // 음악과 효과음이 겹쳐도 찢어지지 않게
export function attach(ctx, to) { if (A || !ctx) return; A = ctx; g = A.createGain(); f = A.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .4; g.gain.value = 0; f.frequency.value = LV[mood][1]; f.connect(g).connect(to || A.destination); set(); if (music && !quiet) next(); }
// 화면 상태를 지켜보다가 곡을 바꾼다: 출발하면 처음부터, 첫 화면으로 돌아오면 다음 곡
export function watch(state, kind) {
  kindOf = kind; let was = 'menu', wk = '';
  setInterval(() => { const s = state(), k = kind(); if (s === 'load') return; const m = s === 'go' ? 'race' : s === 'end' ? 'end' : 'menu'; if (m === was && (k === wk || m !== 'menu')) return; const kc = k !== wk; was = m; wk = k; mood = m; set(m === 'race' ? .12 : .5); if (!A || !music || quiet) return;
    if (m === 'race') { if (raced || !buf || !(LIST[k] || []).includes(cur)) next(); else { raced = true; start(); } } else if (m === 'menu' && (raced || kc && !(LIST[k] || []).includes(cur))) next(); }, 200);
}
// 소리 단추: 모두 켬 → 음악만 끔 → 모두 끔
export function button(el, sound) {
  const show = () => { sound(quiet); el.querySelector('.w').setAttribute('d', quiet ? 'M16 9.5l5 5M21 9.5l-5 5' : music ? 'M15.5 8.8a4.5 4.5 0 0 1 0 6.4M18.3 6a8.5 8.5 0 0 1 0 12' : 'M15.5 8.8a4.5 4.5 0 0 1 0 6.4'); set(.06); };
  el.onclick = () => { if (quiet) { quiet = false; music = true; } else if (music) music = false; else quiet = true; localStorage.setItem('naerimak-mute', quiet ? '1' : '0'); localStorage.setItem('naerimak-bgm', music ? '1' : '0'); show(); if (!music || quiet) stop(); else if (A) buf ? start() : next(); say(quiet ? '소리 모두 끔' : music ? '소리와 음악 켬' : '음악만 끔'); el.blur(); }; show();
}
let tm = 0; function say(t, ms = 1300) { let e = document.querySelector('#msay'); if (!e) { e = document.createElement('div'); e.id = 'msay'; e.style.cssText = 'position:fixed;right:12px;top:calc(env(safe-area-inset-top) + 50px);z-index:30;padding:7px 13px;border-radius:10px;background:rgba(8,14,26,.85);color:#fff;font-weight:700;font-size:14px;pointer-events:none;transition:opacity .25s'; document.body.append(e); } e.textContent = t; Object.assign(e.style, ms > 2000 ? { right: 'auto', left: '50%', top: '29%', transform: 'translateX(-50%)', fontSize: '12px', whiteSpace: 'nowrap', background: 'rgba(8,14,26,.55)' } : { right: '12px', left: 'auto', top: 'calc(env(safe-area-inset-top) + 50px)', transform: 'none', fontSize: '14px', background: 'rgba(8,14,26,.85)' }); e.style.opacity = 1; clearTimeout(tm); tm = setTimeout(() => e.style.opacity = 0, ms); }
export const dev = () => ({ cur, mood, raced, on: !!src, gain: g?.gain.value, node: g, A });
