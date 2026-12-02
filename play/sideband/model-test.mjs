import a from 'node:assert/strict';
import {fresh,signal,step,receive,limit} from './model.mjs';
const before=fresh();a.equal(step(before),before);
for(const [mode,out,got] of [['switch','decoded',3],['wide','lost-lock',1],['narrow','lost-lock',0],['idle','lost-lock',0]]){
 let s=fresh(),peak=0;
 while(['ready','running'].includes(s.phase)){
  const {base,zone}=signal(s.tick+1),narrow=mode==='switch'?zone===1:mode==='narrow';
  const delta=base-s.frequency,axis=mode==='idle'?0:Math.abs(delta)>.4?Math.sign(delta):0;
  s=step(s,{start:true,axis,toggle:narrow!==s.narrow});peak=Math.max(s.symbols,peak);
 }
 a.equal(s.last,out);a.equal(peak,got);if(got===3)a.equal(s.tick,102);
}
for(const narrow of [false,true]){
 let reachable=[fresh()],canWin=false;
 for(let t=1;t<=limit&&reachable.length;t++){
  const next=new Map();
  for(const s of reachable)for(const axis of [-1,0,1]){
   const r=step(s,{start:t===1,axis,toggle:t===1&&narrow});canWin ||= r.phase==='won';
   if(r.phase==='running')next.set([r.frequency.toFixed(2),r.progress,r.symbols].join(),r);
  }
  reachable=[...next.values()];
 }
 a.equal(canWin,false);
}
a(receive(signal(49).base,true,49).clean);a.equal(receive(signal(49).base,false,49).clean,false);
console.log('Tracking and width switches decode all symbols; exhaustive fixed-width controls cannot win.');
