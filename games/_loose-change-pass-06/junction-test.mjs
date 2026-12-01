import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {L,route,ROADS} from './stage/world.mjs';
import {initial,step} from './stage/drive.mjs';
import {header,validHeader} from './stage/protocol.mjs';

// Only count real reachable input directions from each road and window. Do
// not include seed, chunk ID, color, geometry noise or absolute coordinates.
const decisions=(r,i)=>r.chunk(i).links.map(x=>{
 const pre=x.a-2;
 assert(r.options(pre,x.from).some(y=>y.id===x.id));
 assert(!r.options(x.a+.01,x.from).some(y=>y.id===x.id));
 return [x.group,ROADS.indexOf(x.from),ROADS.indexOf(x.to)].join(':');
}).join('|');
const count=Math.floor(300*24/L)+1;
const rows=[];
for(const seed of ['06-review','saffron','plaza','dive','cinder','north','tailwind','fountain']){
 const r=route(seed,{challenge:true}), legacy=route(seed);
 assert.equal(decisions(r,0),decisions(legacy,0));
 assert.equal(header(seed,1).graph,legacy.fingerprint);
 assert(validHeader(header(seed,1)));
 assert.notEqual(r.fingerprint,legacy.fingerprint);
 const scans=Array.from({length:count},(_,i)=>{
  const links=r.chunk(i).links;
  for(let j=1;j<ROADS.length;j++){
   assert(links.some(l=>l.from===ROADS[j-1]&&l.to===ROADS[j]));
   assert(links.some(l=>l.from===ROADS[j]&&l.to===ROADS[j-1]));
  }
  assert(!r.sample(i*L+100,'main').void);
  return decisions(r,i);
 });
 assert.equal(new Set(scans).size,count);
 assert.equal(new Set(scans.slice(1)).size,count-1);
 const fresh=route(seed,{challenge:true});
 for(let i=count-1;i>=0;i--)assert.equal(decisions(fresh,i),scans[i]);
 for(let i=0;i<count;i++)assert.equal(decisions(r,(23*i)%count),scans[(23*i)%count]);
 assert(r.size()<=14);
 rows.push({seed,firstScoredRange:count,unique:new Set(scans).size,legacyUnique:new Set(scans.map((_,i)=>decisions(legacy,i))).size,order:scans});
}
assert.equal(new Set(rows.map(x=>x.order.join(';'))).size,rows.length);
function drive(brake,choose){
 const r=route('06-review',{challenge:true});let s=initial();const joins=[],transfers=[];
 for(let i=0;i<=18000;i++){
  const next=choose?s.phase==='racing'&&r.options(s.s,s.branch).find(l=>['main','bank'].includes(l.from)&&['main','bank'].includes(l.to)):null;
  s=step(r,s,{launch:i===0,drive:true,brake,route:next?Math.sign(ROADS.indexOf(next.to)-ROADS.indexOf(next.from)):0});
  for(const e of s.events){
   if(e.kind==='seam')joins.push({sector:e.chunk,tick:s.tick,signature:decisions(r,e.chunk)});
   if(e.kind==='transfer')transfers.push(e);
  }
 }
 assert.equal(s.phase,'racing');
 if(choose)assert(transfers.length>=8);
 return {distance:s.s,joins,transfers};
}
const fast=drive(false,false),slow=drive(true,false),switching=drive(false,true);
assert(fast.distance>2*slow.distance);
assert(fast.joins[0].tick!==slow.joins[0].tick);
for(const [i,row] of slow.joins.entries())assert.equal(row.signature,fast.joins[i].signature);
mkdirSync('review',{recursive:true});
writeFileSync('review/junction-proof.json',JSON.stringify({completed:true,gatesPassed:true,seeds:rows.map(({order,...r})=>r),firstJoinSeconds:[fast.joins[0].tick/60,slow.joins[0].tick/60],sameAtMatchedLocation:true,mainlineNoBoostDistances:[fast.distance,slow.distance],switchingTransfers:switching.transfers.length,reverseAndAfterEviction:true},null,2)+'\n');
console.log('Verified',count,'different decision signatures per seed across',rows.length,'seeds; transfers:',switching.transfers.length);
