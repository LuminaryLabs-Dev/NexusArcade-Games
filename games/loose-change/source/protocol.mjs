import {L,route,VERSION,ROADS} from './world.mjs';
import {initial,step} from './drive.mjs';
export const BUILD='loose-change/pass06.1',PROTOCOL=1,HZ=60,MAX_LATE=10,LEAD=12,HORIZON=28,FINISH=2*L;
export const fingerprint=seed=>route(seed).fingerprint;
let rtcConfig;
export const peerOptions=async()=>({host:location.hostname,port:Number(location.port)||80,path:'/signal',key:'peerjs',secure:location.protocol==='https:',config:await (rtcConfig??=fetch('/rtc-local.json',{cache:'no-store'}).then(r=>r.json()).catch(()=>({iceServers:[]})))});
export const ACTIONS=['throw','catch','boost'];
export const empty={steer:0,route:0,drive:false,brake:false,drift:false};
export function controls(m){return {steer:Math.max(-127,Math.min(127,Math.round(Number.isFinite(m?.steer)?m.steer*127:0)))/127,route:[-1,0,1].includes(m?.route)?m.route:0,drive:m?.drive===true,brake:m?.brake===true,drift:m?.drift===true};}
export const header=(seed,epoch)=>({seed,epoch,protocol:PROTOCOL,build:BUILD,generator:VERSION,graph:fingerprint(seed)});
export const validHeader=h=>h?.protocol===PROTOCOL&&h?.build===BUILD&&h?.generator===VERSION&&h.graph===fingerprint(h.seed);
export const freshRider=id=>initial(0,id+'-sat');
export function advanceRider(g,s,input,tick){return step(g,s,{...input,launch:tick===1||s.phase==='ready'&&s.hasLaunched});}
export function makeAuthority(h,ids){
 const graph=route(h.seed),riders=new Map(ids.map(id=>[id,{state:freshRider(id),input:new Map(),staged:new Map(),receipts:[],seen:0,seq:0,held:empty,inputAt:0}]));
 let tick=0,events=[],finish=[],snapshotNo=0;
 function input(id,pkt){
  const r=riders.get(id);if(!r||pkt?.epoch!==h.epoch||!Array.isArray(pkt.samples)||pkt.samples.length>8)return;
  for(const item of pkt.samples){
   if(!Number.isSafeInteger(item?.tick)||!Number.isSafeInteger(item?.seq)||item.seq<=r.seq||item.tick<=tick||item.tick>tick+HORIZON)continue;
   const prior=r.input.get(item.tick);if(!prior||prior.seq<item.seq)r.input.set(item.tick,{seq:item.seq,control:controls(item.control)});
  }
 }
 function disposition(r,k,status,committed){
  r.seen=k.id;r.receipts.push({id:k.id,key:k.key,intended:k.tick,at:tick,status,committed});
  if(r.receipts.length>32)r.receipts.shift();
 }
 function action(id,pkt){
  const r=riders.get(id);if(!r||pkt?.epoch!==h.epoch||!Array.isArray(pkt.actions)||pkt.actions.length>8)return;
  for(const e of pkt.actions)if(Number.isSafeInteger(e?.id)&&e.id>r.seen&&e.id<=r.seen+32&&ACTIONS.includes(e.key)&&Number.isSafeInteger(e.tick)&&e.tick<=tick+HORIZON) {
   if(!r.staged.has(e.id))r.staged.set(e.id,{id:e.id,key:e.key,tick:e.tick});
  }
 }
 function doTick(){
  tick++;
  for(const [id,r] of riders){
   const scheduled=r.input.get(tick);
   if(scheduled){r.input.delete(tick);r.seq=Math.max(r.seq,scheduled.seq);r.held=scheduled.control;r.inputAt=tick;}
   const current={...(tick-r.inputAt<=9?r.held:empty)},chosen=[],pressed=new Set();
   // Never commit a historical action retroactively. A late edge may count at
   // the present tick only within the common grace window and ownership rules.
   while(r.staged.has(r.seen+1)){
    const e=r.staged.get(r.seen+1);
    if(e.tick>tick||pressed.has(e.key))break;
    r.staged.delete(e.id);
    if(tick-e.tick>MAX_LATE||(e.key==='catch'&&tick!==e.tick)){disposition(r,e,'expired',false);continue;}
    r.seen=e.id;chosen.push(e);pressed.add(e.key);current[e.key]=true;
   }
   if(finish.some(x=>x.id===id))continue;
   const before=r.state;
   r.state=advanceRider(graph,before,current,tick);
   for(const e of chosen){
    const committed=r.state.events.some(x=>(e.key==='boost'?'spend':e.key)===x.kind);
    disposition(r,e,committed?'committed':e.key==='catch'&&r.state.catchOpen>0?'armed':'rejected',committed);
   }
   const list=r.state.events.slice();
   for(const gate of [L,FINISH])if(before.s<gate&&r.state.s>=gate)list.push({kind:gate===FINISH?'finish':'checkpoint',s:gate,u:r.state.u,gate,subtick:(gate-before.s)/(r.state.s-before.s)});
   for(const e of list)events.push({...e,route:r.state.branch,actor:e.actor??id,player:id,tick,id:tick+':'+id+':'+e.kind+':'+(e.id??e.gate??0)});
   const end=list.find(e=>e.kind==='finish');if(end){finish.push({id,tick,subtick:end.subtick});finish.sort((a,b)=>a.tick-b.tick||a.subtick-b.subtick||a.id.localeCompare(b.id));}
  }
  if(events.length>128)events=events.slice(-128);
 }
 const snap=()=>({kind:'snapshot',n:++snapshotNo,epoch:h.epoch,tick,graph:h.graph,riders:Object.fromEntries([...riders].map(([id,r])=>[id,{state:{...r.state,events:[]},ack:r.seq,actionAck:r.seen,receipts:r.receipts.slice(-12)}])),events:events.filter(e=>tick-e.tick<160),finish:finish.slice()});
 return {input,action,step:doTick,snap,get tick(){return tick;},get done(){return finish.length===riders.size;},graph};
}
