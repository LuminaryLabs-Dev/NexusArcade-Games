import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {header,makeAuthority,HORIZON,MAX_LATE} from './stage/protocol.mjs';
import {pilot} from './stage/pilot.mjs';
const seed='06-review',h=header(seed,1);
function run(swap=false){
 const ids=['R1','R2'],names=swap?['B','A']:['A','B'],earlyAt={R1:0,R2:0},receipts={},events=[];
 let sim=makeAuthority(h,ids),snap=sim.snap();
 for(let t=1;t<=1800&&!sim.done;t++){
  for(const [j,id] of ids.entries()){
   const s=snap.riders[id].state,i=pilot(sim.graph,s,names[j]);
   sim.input(id,{epoch:2,samples:[{tick:t,seq:t,control:{steer:1,route:1,brake:true}}]});
   sim.input(id,{epoch:1,samples:[{tick:t,seq:t,control:i},{tick:t+HORIZON+2,seq:1e6,control:{steer:1}}]});
   if(!earlyAt[id])earlyAt[id]=0;
   if(names[j]==='B'){
    const fire=i.throw&&!events.some(e=>e.player===id&&e.kind==='throw');
    const grab=i.catch&&!events.some(e=>e.player===id&&e.kind==='catch');
    const boost=i.boost&&!events.some(e=>e.player===id&&e.kind==='spend');
    const key=fire?'throw':grab?'catch':boost?'boost':null;
    if(key&&!(receipts[id]??[]).some(e=>e.key===key)){
     const a={id:++earlyAt[id],key,tick:t};
     sim.action(id,{epoch:1,actions:[a,a]});sim.action(id,{epoch:1,actions:[a]});
    }
    if(t===270){
     const expired={id:++earlyAt[id],key:'catch',tick:t-MAX_LATE-1};sim.action(id,{epoch:1,actions:[expired,expired]});
    }
   }
  }
  sim.step();snap=sim.snap();
  for(const id of ids)receipts[id]=snap.riders[id].receipts;
  for(const e of snap.events.filter(e=>e.tick===t))events.push(e);
 }
 assert(sim.done);
 const id=ids[names.indexOf('B')],log=events.filter(e=>e.player===id),committed=receipts[id];
 for(const k of ['throw','catch','spend'])assert.equal(log.filter(e=>e.kind===k).length,1,k);
 assert(committed.some(e=>e.key==='catch'&&e.status==='expired'));
 assert(new Set(events.map(e=>e.id)).size===events.length);
 assert(new Set(committed.map(e=>e.id)).size===committed.length);
 return {finish:snap.finish.map(r=>({role:names[ids.indexOf(r.id)],tick:r.tick,subtick:r.subtick})),receipts:committed,events:events.filter(x=>x.kind!=='scrape'),lastTick:snap.tick};
}
const a=run(),b=run(true);assert.deepEqual(a.finish,b.finish);
writeFileSync('review/authority-actions.json',JSON.stringify({a,b},null,2));console.log({finish:a.finish,receipts:a.receipts});
