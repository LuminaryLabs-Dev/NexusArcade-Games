import {makeAuthority,peerOptions} from './protocol.mjs';
export function run(secret){
 const ws=new WebSocket('ws://'+location.host+'/room');let room=null,peer=null,sim=null,timer=null,pending=null,startAt=0;
 const roster=new Map(),spectators=new Map(),sockets=new Map(),note=o=>ws.readyState===1&&ws.send(JSON.stringify({code:room?.code,...o}));
 ws.onopen=()=>note({kind:'worker',secret});
 setInterval(()=>note({kind:'pulse'}),400);
 function clear(){clearInterval(timer);peer?.destroy();peer=null;timer=null;sockets.clear();roster.clear();spectators.clear();room=null;sim=null;pending=null;startAt=0;}
 function push(p,snap,full=false){
  if(room.transport==='ws-local'){if(ws.bufferedAmount<12000)note({kind:'relayTo',player:p.id,data:snap});return;}
  const c=full?p.ctrl:p.state;if(!c?.open)return;
  const raw=c.dataChannel;if(!raw||raw.bufferedAmount>12000)return;
  try{c.send(snap);}catch{c.close();}
 }
 function connect(c){
  if(!['lc06-control','lc06-state'].includes(c.label)){c.close();return;}
  let identity=null;
  const timeout=setTimeout(()=>{if(!identity)c.close();},3000);
  c.on('data',m=>{
   if(!m||typeof m!=='object'||!room)return;
   if(!identity){
    if(m.kind!=='hello'||m.epoch!==room.h.epoch||(roster.get(m.id)??spectators.get(m.id))!==m.proof){c.close();return;}
    identity=m.id;clearTimeout(timeout);
    const slot=sockets.get(identity)??{id:identity};const k=c.label==='lc06-control'?'ctrl':'state';
    const prior=slot[k];slot[k]=c;sockets.set(identity,slot);if(prior&&prior!==c)prior.close();
    if(slot.ctrl?.open&&slot.state?.open){
     note({kind:'connected',player:identity});push(slot,sim?sim.snap():{kind:'initial',epoch:room.h.epoch,graph:room.h.graph,tick:0},true);
    }
    return;
   }
   const slot=sockets.get(identity);
   if(!roster.has(identity)||!sim||!slot||m.epoch!==room.h.epoch)return;
   if(c===slot.state&&m.kind==='input')sim.input(identity,m);
   if(c===slot.ctrl&&m.kind==='actions')sim.action(identity,m);
  });
 }
 function start(){
  if(sim||!pending)return;
  startAt=pending;sim=makeAuthority(room.h,[...roster.keys()].sort());
  for(const p of sockets.values())push(p,sim.snap(),true);
  timer=setInterval(()=>{
   const due=Math.max(0,Math.floor((Date.now()-startAt)*.060));
   if(due-sim.tick>120){note({kind:'authority-error'});clearInterval(timer);return;}

   while(sim.tick<due){
    sim.step();
    if(sim.tick%3===0){const snap=sim.snap();for(const p of sockets.values())push(p,snap);}
    if(sim.done)break;
   }
   if(sim.done){const snap=sim.snap();for(const p of sockets.values())push(p,snap,true);note({kind:'finish',finish:snap.finish});clearInterval(timer);}
  },8);
 }
 ws.onmessage=async e=>{
  const m=JSON.parse(e.data);
  if(m.kind==='arm'){
   clear();room=m;for(const p of m.members)roster.set(p.id,p.proof);
   if(room.transport==='ws-local'){note({kind:'listening',peer:'loopback-websocket'});return;}
   const settings=await peerOptions();if(room!==m)return;peer=new window.Peer(settings);peer.on('open',id=>note({kind:'listening',peer:id}));peer.on('connection',connect);
   peer.on('error',e=>{if(['network','server-error','socket-error','socket-closed'].includes(e.type))note({kind:'authority-error'});});
  }
  if(m.code!==room?.code)return;
  if(m.kind==='member')(m.member.spectator?spectators:roster).set(m.member.id,m.member.proof);
  if(m.kind==='relayFrom'&&room.transport==='ws-local'){
   const p=m.player,d=m.data;
   if(!d||!(roster.has(p)||spectators.has(p))||d.epoch!==room.h.epoch)return;
   if(d.kind==='hello'){
    const slot={id:p};sockets.set(p,slot);
    note({kind:'connected',player:p});push(slot,sim?sim.snap():{kind:'initial',epoch:room.h.epoch,graph:room.h.graph,tick:0},true);
   }else if(sim&&roster.has(p)&&sockets.has(p)){
    if(d.kind==='input')sim.input(p,d);
    if(d.kind==='actions')sim.action(p,d);
   }
  }
  if(m.kind==='start'){pending=m.start;start();}
  if(m.kind==='release')clear();
 };
 ws.onclose=clear;
}
