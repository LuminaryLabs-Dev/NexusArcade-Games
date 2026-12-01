import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {L,route,ROADS,section} from './stage/world.mjs';
import {initial,step} from './stage/drive.mjs';
import {pilot} from './stage/pilot.mjs';
const challenge=process.argv.includes('--challenge');
const rows=[],max={step:.0,angle:.0},r=route('06-review',{challenge});
function normalize(v){const d=Math.hypot(...v);return v.map(x=>x/d);}
function delta(a,b){return a.map((x,i)=>x-b[i]);}
function sampleAngle(point,s,h){const p=point(s),a=normalize(delta(p,point(s-h))),b=normalize(delta(point(s+h),p));return Math.acos(Math.max(-1,Math.min(1,a.reduce((q,v,i)=>q+v*b[i],0))))*180/Math.PI;}
const syntheticAt=(s,offset,rough)=>[offset,offset*Math.sin(.1*(rough?Math.max(0,s):s)),-s];
assert(sampleAngle(s=>syntheticAt(s,2,true),0,.001)>11);
assert(sampleAngle(s=>syntheticAt(s,0,true),0,.001)<.01);
assert(sampleAngle(s=>syntheticAt(s,2,false),0,.001)<.01);
const actual=[];
for(const seed of ['06-review','saffron','plaza','dive','cinder','north','tailwind','fountain']){
 const g=route(seed,{challenge}),other=route(seed,{challenge});
 assert.equal(other.fingerprint,g.fingerprint);
 assert.equal(JSON.stringify(g.chunk(0)),JSON.stringify(other.chunk(0)));
 const all=new Set();
 for(let k=0;k<=3;k++){
  const links=g.chunk(k).links;
  for(const edge of links){all.add(edge.from+'>'+edge.to);
   assert(edge.b-edge.a>=31);
   for(const [s,road] of [[edge.a,edge.from],[edge.b,edge.to]]){
    for(const offset of [-1.65,0,1.65]){
     const a=section(g.sample(s,road),offset),b=section(g.sample(s,edge.id),offset),dist=Math.hypot(...delta(a,b));
     max.step=Math.max(max.step,dist);
     const f=x=>section(g.sample(x,x>=s&&s===edge.b||x<s&&s===edge.a?road:edge.id),offset);
     for(const h of [.003,.001]){const a=sampleAngle(f,s,h);if(a>max.angle){max.angle=a;max.worst={seed,s,road,offset,h,id:edge.id};}}
    }
   }
   if(edge.a<(k+1)*L&&edge.b>(k+1)*L)for(const offset of [-.95,0,.95])for(const h of [.003,.001]){
    const f=x=>section(g.sample(x,edge.id),offset);
    const a=sampleAngle(f,(k+1)*L,h);if(a>max.angle){max.angle=a;max.worst={seed,s:(k+1)*L,offset,h,id:edge.id};}
    if(k===0&&seed==='06-review')actual.push([edge.id,offset,h,a]);
   }
  }
  for(let u=0;u<L;u+=.5){
   const sample=g.sample(k*L+u);assert.equal(sample.void,false);
   const p=ROADS.map(x=>g.sample(k*L+u,x));
   for(let j=1;j<p.length;j++)assert(p[j].x-p[j-1].x>p[j].w+p[j-1].w+.1);
  }
 }
 for(let i=1;i<ROADS.length;i++){assert(all.has(ROADS[i-1]+'>'+ROADS[i]));assert(all.has(ROADS[i]+'>'+ROADS[i-1]));}
 let s=initial();
 for(let n=0;n<3600;n++)s=step(g,s,{launch:n===0,drive:true});
 assert(s.s>600&&s.phase==='racing'&&g.size()<=14);
 rows.push({seed,progress:s.s,hash:g.fingerprint});
}
assert(max.step<.012&&max.angle<.12,JSON.stringify(max));
function trial(name,input){
 let s=initial();const events=[],trace=[];
 for(let i=0;i<1800;i++){
  s=step(r,s,input(s));
  for(const e of s.events)if(e.kind!=='scrape')events.push(e);
  if(i%60===0)trace.push([s.tick,s.s,s.branch,s.y,s.sat.mode]);
 }
 return {name,s,events,trace};
}
const trials=['A','B','C'].map(k=>trial(k,s=>pilot(r,s,k)));
const eventsA=trials[0].events;
assert(eventsA.filter(e=>e.kind==='transfer').length>=2);
assert(eventsA.some(e=>e.kind==='land')&&eventsA.some(e=>e.kind==='seam'));
assert(trials[1].events.some(e=>e.kind==='catch')&&trials[1].events.some(e=>e.kind==='spend'));
const supported=new Set(trials.flatMap(t=>[...t.trace.map(x=>x[2])]));
assert(ROADS.every(k=>supported.has(k)),JSON.stringify([...supported]));
assert(trial('off-window',s=>({...pilot(r,s,'B'),route:s.s>82&&s.s<89?1:0})).events.every(e=>e.kind!=='transfer'));
const slow=trial('slow-flight',s=>({...pilot(r,s,'A'),boost:false,brake:s.branch==='aircut'&&s.s>79}));
assert(slow.events.some(e=>e.kind==='fall'));
writeFileSync('review/roads-proof'+(challenge?'-challenge':'')+'.json', JSON.stringify({rows,max,syntheticNegativeControl:true,realCrossSeamSamples:actual,trials,slow},null,2));
console.log({rows,max,sectionSamples:actual.length,roads:[...supported],trials:trials.map(t=>[t.name,t.s.s,t.events.map(e=>e.kind+':'+(e.road??e.to??''))])});
