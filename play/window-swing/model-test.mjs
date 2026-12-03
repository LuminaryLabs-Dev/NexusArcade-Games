import a from 'node:assert/strict';import {fresh,step,stations,pos,aligned,limit} from './model.mjs';
export function steer(s,mode='smart'){
 const t=stations[s.station];
 if(!t)return {};
 if(mode==='down')return {winch:1,seal:true};
 if(mode==='fixed')return {swing:1,seal:true};
 const rope=Math.hypot(t.x,t.y);
 const winch=Math.abs(rope-s.rope)>.063?Math.sign(rope-s.rope):0;
 const d=Math.atan2(t.x,t.y)-s.angle;
 const effort=8*d-3.2*s.w+6/s.rope*Math.sin(s.angle);
 return {winch,swing:Math.abs(effort)>.48?Math.sign(effort):0,seal:s.steady>=3};
}
export function sim(mode='smart'){
 let s=step(fresh(),{start:true}),combo=false;
 while(s.phase==='run'){const i=steer(s,mode);if(i.swing&&i.winch)combo=true;s=step(s,i);}
 return {s,combo};
}
const {s,combo}=sim();a.equal(s.phase,'won',JSON.stringify(s));a.ok(combo);a.equal(s.station,3);
for(const m of ['down','fixed']){const {s}=sim(m);a.equal(s.phase,'lost');a.equal(s.tick,limit);}
const target=stations[0];let n={...fresh(),phase:'run',angle:Math.atan2(target.x,target.y),rope:Math.hypot(target.x,target.y)};
a.ok(aligned(n));a.notEqual(step({...n,w:1.2},{seal:true}).feedback,'Sealed.');
a.match(step(step(fresh(),{start:true}),{seal:true}).feedback,/marked window/);
a.deepEqual(step(s,{reset:true}),fresh());
console.log('Pendulum model sealed all three in',s.tick,'ticks; fast, misaligned and single-axis play rejected.');
