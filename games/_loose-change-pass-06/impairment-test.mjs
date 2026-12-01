import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {header,makeAuthority,LEAD} from './stage/protocol.mjs';
import {pilot} from './stage/pilot.mjs';
const h=header('06-review',1), ids=['R1','R2'],gold=makeAuthority(h,ids);
const tape=new Map(),keyCounter=new Map(),lastById=new Map();
for(let tick=1;tick<1800&&!gold.done;tick++){
 const frame=gold.snap();
 const actions=[];
 for(const [j,id] of ids.entries()){
  const input=pilot(gold.graph,frame.riders[id].state,j===0?'A':'B');
  const continuous={tick,seq:tick,control:input};
  for(const key of ['throw','catch','boost'])if(input[key]&&!lastById.get(id)?.[key]){
   const idNum=(keyCounter.get(id)??0)+1;keyCounter.set(id,idNum);actions.push({id:idNum,key,tick,player:id});
  }
  lastById.set(id,input);
  const e=tape.get(tick)??{};e[id]=continuous;tape.set(tick,e);
  gold.input(id,{epoch:1,samples:[continuous]});
  for(const a of actions.filter(e=>e.player===id))gold.action(id,{epoch:1,actions:[a]});
 }
 tape.get(tick).actions=actions;
 gold.step();
}
assert(gold.done);
const expected=gold.snap().finish;
const profiles=[];
for(const rtt of [50,120,200]){
 const wire=new Map(),host=makeAuthority(h,ids),simStart=1-LEAD, events=[],loss={rtt,dropped:0,duplicate:0,largestQueue:0};
 function send(at,item){
  if(!wire.has(at))wire.set(at,[]);
  wire.get(at).push(item);
  loss.largestQueue=Math.max(loss.largestQueue,[...wire.values()].reduce((a,b)=>a+b.length,0));
 }
 for(let wall=simStart;wall<1800&&!host.done;wall++){
  const sendTick=wall+LEAD, t=tape.get(sendTick),oneWay=Math.ceil(rtt*.03);
  if(t)for(const [j,id] of ids.entries()){
   const time=wall+oneWay+Math.abs((sendTick+j*7)%5-2);
   const samples=[sendTick-2,sendTick-1,sendTick].flatMap(k=>tape.get(k)?.[id]?[tape.get(k)[id]]:[]);
   if((sendTick+j)%17)send(time,{id,player:id,type:'input',data:{epoch:1,samples}});else loss.dropped++;
   for(const edge of t.actions.filter(x=>x.player===id)){
    send(time,{player:id,type:'action',data:{epoch:1,actions:[edge,edge]}});
    send(time+1,{player:id,type:'action',data:{epoch:1,actions:[edge]}}); loss.duplicate++;
   }
  }
  for(const e of wire.get(wall)??[])host[e.type](e.player,e.data);
  wire.delete(wall);
  if(wall>0){host.step();events.push(...host.snap().events.filter(x=>x.tick===wall));}
 }
 assert(host.done);
 assert.equal(new Set(events.map(x=>x.id)).size,events.length);
 assert.deepEqual(host.snap().finish,expected);
 profiles.push({...loss,finish:host.snap().finish,actions:events.filter(e=>['throw','catch','spend','land','finish'].includes(e.kind)).map(e=>[e.tick,e.player,e.kind])});
}
writeFileSync('review/impairment.json',JSON.stringify(profiles,null,2));console.log(profiles.map(p=>({rtt:p.rtt,dropped:p.dropped,duplicate:p.duplicate,max:p.largestQueue,finish:p.finish})));
