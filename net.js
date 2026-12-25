// 여러 폰 연결(우리집게임 net.js를 옮겨 씀). 방장 폰에 다른 폰이 바로 붙는다
const PRE='naerimak-v1-';
export function createNet({onOpen,onMsg,onLeave,onFail,onWait=()=>{},quiet=()=>15000,hello=()=>({}),pre=PRE}){
  let peer=null,host=false,conns=new Map(),up=null,code='',beat=0,closed=false,seen=0,linking=false,turn=0;
  const pid=Math.random().toString(36).slice(2,10);
  const lib=()=>import('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/+esm').then(m=>m.Peer||m.default.Peer||m.default);
  const tx=(c,m)=>{try{if(c.open)c.send(m)}catch{}};
  const drop=(id,c)=>{if(conns.get(id)!==c)return;conns.delete(id);try{c.conn.close()}catch{}onLeave(id)};
  // 화면을 껐다 켜거나 다른 앱에 다녀오면 시계가 멈춘다. 그동안의 조용함은 끊긴 것으로 치지 않는다
  const start=()=>{clearInterval(beat);let tick=Date.now();beat=setInterval(()=>{const now=Date.now(),slept=now-tick>7000,lim=quiet();tick=now;
    if(host){if(peer?.disconnected&&!peer.destroyed)try{peer.reconnect()}catch{}
      for(const[id,c]of[...conns]){if(slept)c.seen=now;if(now-c.seen>lim)drop(id,c);else tx(c.conn,{t:'hi'})}}
    else if(up){if(slept)seen=now;tx(up,{t:'hi'});if(now-seen>lim)relink()}},3000)};
  async function open(want=''){ // want: 다른 화면에서 쓰던 방 번호를 이어 쓴다
    close();closed=false;host=true;const Peer=await lib();
    await new Promise((ok,no)=>{let tries=0;const go=()=>{
      code=want&&!tries?want:String(10000+Math.floor(Math.random()*90000));peer=new Peer(pre+code);
      peer.on('open',ok);
      peer.on('disconnected',()=>{if(!closed)setTimeout(()=>{try{if(!closed)peer.reconnect()}catch{}},1500)});
      peer.on('error',e=>{if(e.type==='unavailable-id'&&tries++<4){peer.destroy();go()}else no(e)});
      peer.on('connection',c=>{let id=null,rec=null;
        c.on('data',m=>{if(!m||typeof m!=='object')return;
          if(m.t==='join'&&!id&&typeof m.pid==='string'){
            id=m.pid.slice(0,20);const old=conns.get(id);rec={conn:c,seen:Date.now()};conns.set(id,rec);
            if(old)try{old.conn.close()}catch{}
            onMsg(id,m);return}
          if(!id)return;rec.seen=Date.now();if(m.t!=='hi')onMsg(id,m)});
        c.on('close',()=>id&&drop(id,rec))})};go()});
    start();onOpen(code)}
  const nap=ms=>new Promise(r=>setTimeout(r,ms));
  // 방장에게 한 번 걸어 본다. 앞서 걸던 것은 먼저 치운다
  async function dial(c,ms){
    const Peer=await lib(),old=peer;peer=null;up=null;try{old?.destroy()}catch{}
    if(closed)throw{type:'closed'};
    await new Promise((ok,no)=>{const p=peer=new Peer();let cn=null;const tm=setTimeout(()=>no({type:'timeout'}),ms);
      p.on('error',e=>{clearTimeout(tm);no(e)});
      p.on('open',()=>{if(peer!==p||cn)return;cn=up=p.connect(pre+c,{reliable:true});seen=Date.now();
        cn.on('open',()=>{if(up!==cn)return;clearTimeout(tm);seen=Date.now();ok()});
        cn.on('data',m=>{if(up!==cn)return;seen=Date.now();if(!m||typeof m!=='object'||m.t==='hi')return;if(m.t==='bye'){close();onFail('방장이 방을 닫았어요.');return}onMsg('host',m)});
        cn.on('close',()=>{if(up===cn)relink()})})});
    tx(up,{...hello(),t:'join',pid});start()}
  async function join(c){
    close();closed=false;host=false;const my=++turn;
    for(let i=0;;i++)try{await dial(c,15000);break}catch(e){if(my!==turn)throw e;if(e.type!=='peer-unavailable'||i>1){close();throw e}await nap(1500)} // 방장이 다른 앱에서 막 돌아오는 중일 수 있다
    code=c;onOpen(code)}
  async function relink(){ // 끊기면 같은 방에 스스로 다시 들어간다
    if(linking||closed||!code)return;linking=true;clearInterval(beat);onWait(true);const t0=Date.now(),my=turn;
    while(!closed&&my===turn&&Date.now()-t0<30000){try{await dial(code,9000);linking=false;onWait(false);return}catch{await nap(1500)}}
    linking=false;if(!closed&&my===turn){close();onFail('연결이 끊겼습니다. 같은 번호로 다시 들어가 주세요.')}}
  function close(){closed=true;turn++;linking=false;clearInterval(beat);const p=peer,h=host&&conns.size;if(h)for(const c of conns.values())tx(c.conn,{t:'bye'});
    peer=null;up=null;conns.clear();host=false;code='';const end=()=>{try{p?.destroy()}catch{}};if(h)setTimeout(end,300);else end()}
  return{pid,open,join,close,
    send:m=>up&&tx(up,m),
    all:(m,but)=>{for(const[id,c]of conns)if(id!==but)tx(c.conn,m)},
    to:(id,m)=>{const c=conns.get(id);if(c)tx(c.conn,m)},
    get isHost(){return host},get on(){return!!peer},get code(){return code}};
}
