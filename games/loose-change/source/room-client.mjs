import {BUILD,PROTOCOL,LEAD,ACTIONS,validHeader,controls,freshRider,advanceRider,peerOptions} from './protocol.mjs';
import {route} from './world.mjs';
export function gameRoom(ui,callbacks,options={}){
 let ws,peer,ctrl,updates,room,seat,graph,state,stateNumber=-1,initial=false,connectTo=null;
 let offset=0,bestRTT=Infinity,pingTimer,retryTimer,afterOpen,closed=false,inflight=[],lastSend=0;
 let frames=[],pending=new Map(),actions=new Map(),queued={},seq=0,actionSeq=0,events=new Set(),log=[],corrections=[],measure=[],fresh=0,completed=[],inspectNow=false;
 const latency=options.test?bounded(options.latency,0,100,0):0;
 let reqNum=0,maxBuffered=0,generation=0,confirmed=0;
 const stats=async()=>{const out=[];for(const c of [ctrl,updates]){if(!c?.peerConnection)continue;const r=await c.peerConnection.getStats();const t=[...r.values()].find(x=>x.type==='transport'&&x.selectedCandidatePairId),pair=r.get(t?.selectedCandidatePairId);if(pair){const a=r.get(pair.localCandidateId),b=r.get(pair.remoteCandidateId);out.push({label:c.label,local:a?.candidateType,remote:b?.candidateType,relayProtocol:a?.relayProtocol,rttMs:pair.currentRoundTripTime*1000});}}return out;};
 const clock=()=>performance.timeOrigin+performance.now()+offset;
 const send=(m)=>ws?.readyState===1&&ws.send(JSON.stringify(m));
 const say=(s)=>{ui.querySelector('[role=status]').textContent=s;};
 const show=()=>{if(!closed&&room?.phase==='racing'&&initial){ui.hidden=true;return;}
  ui.hidden=false;
  if(!room)return;
  ui.querySelector('[data-code]').textContent=room.code;
  ui.querySelector('[data-code]').title=room.transport==='peerjs'?'PeerJS / WebRTC':'Local WebSocket transport';
  ui.querySelector('[data-roster]').textContent=room.roster.map(r=>r.id+(r.id===seat?.id?' (you)':'')+'  '+(r.online?r.ready?'Ready':'Here':'Away')).join(' · ');
  ui.querySelector('[data-ready]').disabled=seat?.spectator||!initial||room.phase!=='open'||room.roster.find(r=>r.id===seat?.id)?.ready;
  if(room.phase==='countdown')say('Starting in '+Math.max(1,Math.ceil((room.start-clock())/1000))+'…');
  else if(room.phase==='finished')say(room.finish.map((r,i)=>(i+1)+'. '+r.id+' • '+(r.tick/60).toFixed(2)+' s').join('  /  '));
  else if(room.phase==='open')say(!room.host?'Assigning an authority…':!initial?'Connecting to the race…':'Share the code, then ready up.');
 };
 const closePeer=()=>{generation++;const old=peer;peer=null;ctrl=updates=null;connectTo=null;old?.destroy();initial=false;};
 const report=(data)=>{if(!data||data.epoch!==room.h.epoch||data.graph!==room.h.graph)return;
  if(data.kind==='initial'){confirmed=generation;initial=true;fresh=performance.now();show();return;}
  const watched=seat.spectator?Object.keys(data.riders??{})[0]:seat.id;
  if(data.kind!=='snapshot'||!data.riders?.[watched]||data.n<=stateNumber)return;
  const local=data.riders[watched];stateNumber=data.n;confirmed=generation;initial=true;fresh=performance.now();
  const old=state,after=local.state;
  const error=Math.hypot((pending.get(after.tick)?.s??after.s)-after.s,(pending.get(after.tick)?.u??after.u)-after.u);
  if(error>.035&&corrections.length<5000)corrections.push({tick:data.tick,error,road:pending.get(after.tick)?.branch!==after.branch});
  let reconstructed=after;
  for(const [tick,v] of pending){if(tick<=data.tick){pending.delete(tick);continue;}if(tick!==reconstructed.tick+1||!old||tick>old.tick)break;
   reconstructed=advanceRider(graph,reconstructed,v.input,tick);Object.assign(v,{s:reconstructed.s,u:reconstructed.u,branch:reconstructed.branch});
  }
  state=reconstructed;
  for(const id of actions.keys())if(id<=local.actionAck)actions.delete(id);
  frames.push(data);if(frames.length>24)frames.shift();completed=data.finish;
  for(const e of data.events)if(!events.has(e.id)){
    events.add(e.id);log.push(e);if(log.length>1200){events.delete(log.shift().id);}
    if(e.player===watched)callbacks.effect(e);
  }
  show();
 };
 const portReady=(c,p,bound)=>{
  let watermark=0;
  c.on('open',()=>{
   if(peer!==p||bound!==generation){c.close();return;}
   c.send({kind:'hello',id:seat.id,proof:seat.proof,epoch:room.h.epoch});
   if(measure.length<16){const d=c.dataChannel;measure.push({label:c.label,ordered:d.ordered,maxRetransmits:d.maxRetransmits,maxPacketLifeTime:d.maxPacketLifeTime});}
   c.dataChannel.onbufferedamountlow=()=>watermark=0;
  });
  c.on('data',m=>{const accept=()=>{if(peer===p&&bound===generation&&!closed)report(m);};if(options.test&&latency)setTimeout(accept,latency);else accept();});
  c.on('close',()=>{if(peer!==p||bound!==generation||closed||connectTo!==room?.host)return;
   say('Connection interrupted. Rejoining…');initial=false;ui.hidden=false;
   clearTimeout(retryTimer);retryTimer=setTimeout(connect,600);
  });
 };
 async function connect(){
  closePeer();if(!room?.host||!seat||closed)return;
  connectTo=room.host;
  if(room.transport==='ws-local'){measure.push({label:'ws-local',ordered:true});send({kind:'relay',data:{kind:'hello',epoch:room.h.epoch}});return;}
  const wanted=connectTo,bound=generation,settings=await peerOptions();if(closed||bound!==generation||connectTo!==wanted||peer)return;
  const p=peer=new window.Peer(settings);
  p.on('open',()=>{if(peer!==p)return;
   ctrl=p.connect(room.host,{label:'lc06-control',reliable:true,serialization:'json'});portReady(ctrl,p,bound);
   updates=p.connect(room.host,{label:'lc06-state',reliable:false,serialization:'json'});portReady(updates,p,bound);
  });
  p.on('error',e=>{if(peer===p&&['peer-unavailable','network','server-error','socket-error','socket-closed'].includes(e.type)){
    clearTimeout(retryTimer);retryTimer=setTimeout(connect,650);
  }});
 }
 function setRoom(r){
   if(!validHeader(r.h)){closed=true;say('The room uses a different build.');return;}
   if(!graph||graph.seed!==r.h.seed){graph=route(r.h.seed);callbacks.map(graph);state=seat?freshRider(seat.id):null;}
   room=r;if(room.host&&room.host!==connectTo&&seat)connect();
   if(['abandoned','finished'].includes(room.phase)){if(room.phase==='abandoned'){closed=true;closePeer();}ui.hidden=false;}
   show();
 }
 function open(request){
   clearInterval(pingTimer);const next=ws=new WebSocket((location.protocol==='https:'?'wss':'ws')+'://'+location.host+'/room');afterOpen=request;
   next.onopen=()=>{
    for(let i=0;i<4;i++)setTimeout(()=>{if(ws===next)send({kind:'ping',t:performance.timeOrigin+performance.now()});},i*50);
    pingTimer=setInterval(()=>send({kind:'ping',t:performance.timeOrigin+performance.now()}),1500);
    send(afterOpen);
   };
   next.onmessage=e=>{if(ws!==next)return;const m=JSON.parse(e.data);
    if(m.kind==='pong'){const n=performance.timeOrigin+performance.now(),r=n-m.t;if(r<bestRTT+1.8){bestRTT=Math.min(bestRTT,r);offset=m.now-(m.t+n)/2;}}
    if(m.kind==='error')say(m.message);
    if(m.kind==='seat'){
     seat={id:m.player,spectator:m.spectator,proof:m.joinProof,resume:m.resume};
     setRoom(m.room);callbacks.seat(seat.id);
    }
    if(m.kind==='room')setRoom(m.room);
    if(m.kind==='relayed'&&seat&&room?.transport==='ws-local'&&m.data){
     if(options.test&&latency)setTimeout(()=>{if(!closed)report(m.data);},latency);else report(m.data);
    }
    if(m.kind==='spectate'){show();say('Race in progress. You can join as a racer after the next room opens.');}
    if(m.kind==='abandoned'){closed=true;closePeer();ui.hidden=false;say(m.why);}
   };
   next.onclose=()=>{if(ws!==next)return;clearInterval(pingTimer);
    if(closed||room?.phase==='finished')return;
    say(seat?'Reconnecting to your room…':'Local room server isn’t reachable.');ui.hidden=false;
    if(seat){closePeer();clearTimeout(retryTimer);retryTimer=setTimeout(()=>open({kind:'join',code:room.code,resume:seat.resume,build:BUILD,protocol:PROTOCOL}),650);}
   };
 }
 ui.querySelector('[data-create]').onclick=()=>{if(seat||ws?.readyState===1)return;open({kind:'create',seed:options.seed,transport:options.transport,build:BUILD,protocol:PROTOCOL});};
 ui.querySelector('form').onsubmit=e=>{e.preventDefault();if(seat)return;ws?.close();open({kind:'join',code:ui.querySelector('input').value.trim(),build:BUILD,protocol:PROTOCOL});};
 ui.querySelector('[data-ready]').onclick=()=>send({kind:'ready',graph:room.h.graph,h:room.h});
 function channel(c,m){
  if(room.transport==='ws-local'){
   if(ws?.readyState!==1)return;
   maxBuffered=Math.max(maxBuffered,ws.bufferedAmount);
   const base=()=>{if(ws?.bufferedAmount<12000)send({kind:'relay',data:m});};
   if(latency){if(m.kind==='input'&&++reqNum%19===0)return;setTimeout(base,latency+(reqNum%4-1)*3);}else base();
   return;
  }
  if(c?.open&&c.dataChannel){const d=c.dataChannel;maxBuffered=Math.max(maxBuffered,d.bufferedAmount);if(d.bufferedAmount>12000)return;
   if(latency){const ordinal=++reqNum;if(m.kind==='input'&&ordinal%19===0)return;setTimeout(()=>{if(c.open&&d.bufferedAmount<12000)c.send(m);},latency+(ordinal%4-1)*3);}
   else c.send(m);
  }
 }
 function local(input){
  if(!room||!seat||!state)return;
  if(!closed&&room.phase==='countdown')show();
  if(seat.spectator)return;
  const wall=clock(),started=wall>=room.start&&room.start;
  if(!initial||!started||closed||!['countdown','racing','finished'].includes(room.phase)||performance.now()-fresh>1000)return;
  if(completed.some(x=>x.id===seat.id)||room.phase==='finished')return;
  const target=Math.min((frames.at(-1)?.tick??0)+27,Math.floor((wall-room.start)*.060)+LEAD);
  const clean=controls(input);for(const x of ACTIONS)if(input[x])queued[x]=true;
  while(state.tick<target){
   const t=state.tick+1;
   for(const key of ACTIONS)if(queued[key]){
    clean[key]=true;const a={id:++actionSeq,key,tick:t};actions.set(a.id,a);delete queued[key];
   }
   state=advanceRider(graph,state,clean,t);
   const actual={...clean};for(const key of ACTIONS)delete clean[key];
   const recorded={tick:t,seq:++seq,control:{...clean}};
   pending.set(t,{input:actual,s:state.s,u:state.u,branch:state.branch});
   inflight.push(recorded);if(inflight.length>8)inflight.shift();
  }
  if(wall-lastSend>=29){
   lastSend=wall;
   if(inflight.length)channel(updates,{kind:'input',epoch:room.h.epoch,samples:inflight.slice()});
   if(actions.size)channel(ctrl,{kind:'actions',epoch:room.h.epoch,actions:[...actions.values()].slice(0,8)});
  }
 }
 function remotes(){
  if(!seat||!frames.length)return [];
  const t=room.start?Math.max(0,(clock()-room.start)*.060-8):0;
  const hi=frames.findIndex(f=>f.tick>=t);
  const a=hi>0?frames[hi-1]:hi===0?frames[0]:frames.at(-1),b=hi>=0?frames[hi]:a;
  const f=b.tick>a.tick?Math.max(0,Math.min(1,(t-a.tick)/(b.tick-a.tick))):0;
  return Object.entries(a.riders).filter(([id])=>id!==(seat.spectator?Object.keys(a.riders)[0]:seat.id)).map(([id,{state:p}])=>{
   const q=b.riders[id]?.state;
   if(!q||q.branch!==p.branch||q.phase!==p.phase)return {id,...p};
   const mix=(a,b)=>a+(b-a)*f;
   return {id,...p,s:mix(p.s,q.s),u:mix(p.u,q.u),y:mix(p.y,q.y)};
  });
 }
 return {stats,local,state:()=>state,graph:()=>graph,remotes,room:()=>room,info:()=>({player:seat?.id,room,clock:clock(),ready:initial,generation,confirmed,measure,maxBuffered,corrections,events:log,finish:completed,last:frames.at(-1),rtt:bestRTT}),testDrop:()=>options.test&&ws?.close(),audio:null};
}
function bounded(x,a,b,f){return Number.isFinite(x)?Math.max(a,Math.min(b,x)):f;}
