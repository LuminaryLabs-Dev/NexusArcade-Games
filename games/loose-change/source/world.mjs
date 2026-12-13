import {layout as original,main as earlier} from './baseline-world.mjs';
export const VERSION='till-run/6.1', L=156, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const ROADS=['low','switch','main','bank','aircut'];
export const INFO={main:[0,0,2.45],low:[-13,-3.8,2.15],switch:[-6.5,0.8,2.04],bank:[6.5,3.1,2.28],aircut:[13,5.1,2.12]};
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t,0,1);return t*t*t*(10+t*(-15+t*6));};
const bump=(u,a,b)=>Math.sin(Math.PI*clamp((u-a)/(b-a),0,1))**4;
export const hash=(s)=>{let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);return (h^(h>>>16))>>>0;};
export const random=(seed,i,k)=>hash(VERSION+'|'+seed+'|'+i+'|'+k)/4294967296;
export function section(q,u=0,h=0){
 const c=Math.cos(q.bank),f=Math.hypot(q.dx,1);
 return [q.x+u*c/f,q.y+u*Math.sin(q.bank)+h,q.z+u*c*q.dx/f];
}
export function surfaceNormal(sample,s,id,u){
 const h=.01,a=section(sample(s-h,id),u),b=section(sample(s+h,id),u);
 const c=section(sample(s,id),u-h),d=section(sample(s,id),u+h);
 const J=b.map((v,i)=>v-a[i]),K=d.map((v,i)=>v-c[i]),n=[K[1]*J[2]-K[2]*J[1],K[2]*J[0]-K[0]*J[2],K[0]*J[1]-K[1]*J[0]],l=Math.hypot(...n);
 return n.map(v=>v/l);
}
// Each digit describes one adjacent pair's three real transfer windows, with
// both directions present. A prime step through 6^4 combinations cannot
// repeat before traversing the deck. Sector zero keeps the taught opening.
const PATTERNS=[1,2,3,4,5,6],DECK=6**4;
const STEPS=[5,7,11,13,17,19,23,29,31,37],OPENING=1+4*6+1*36+4*216;
function challengePattern(seed,i){
 const offset=hash('junction-offset|'+seed)%DECK;
 const stride=STEPS[hash('junction-stride|'+seed)%STEPS.length];
 // Skip the opening code once instead of introducing a duplicate.
 const cut=((OPENING-offset+DECK)*modInverse(stride))%DECK;
 const j=(i-1)%(DECK-1);
 let code=(offset+stride*(j+(j>=cut?1:0)))%DECK;
 return ROADS.slice(1).map(()=>{const mask=PATTERNS[code%6];code=Math.floor(code/6);return mask;});
}
function modInverse(n){
 // n is one of the small coprime steps above.
 for(let k=1;k<DECK;k++)if((k*n)%DECK===1)return k;
 throw Error('Junction step must be coprime to deck size');
}
export function route(seed,{challenge=false}={}){
 const signature=[VERSION,seed,ROADS,INFO];
 if(challenge)signature.push('junction-deck-1');
 const cache=new Map(), fingerprint=hash(JSON.stringify(signature)).toString(16);
 const shapeCache=new Map();
 function base(i){
  if(!shapeCache.has(i)){shapeCache.set(i,original(seed,i));if(shapeCache.size>20)shapeCache.delete(shapeCache.keys().next().value);}
  return shapeCache.get(i);
 }
 function field(s,road){
  const i=Math.floor(s/L),u=s-i*L,d=base(i);
  const p=earlier(seed,d,u*112/L),[x,y,w]=INFO[road];
  // All lateral bands share the same smoothly changing district frame.
  const low=road==='low',turn=road==='switch',air=road==='aircut',high=road==='bank';
  const extraX=low?-.88*bump(u,37,94):turn?.95*bump(u,22,51)-.95*bump(u,53,87):high?.82*bump(u,32,115):0;
  const extraY=low?-2.0*bump(u,36,115):air?1.05*bump(u,87,115):high?1.4*bump(u,13,126):0;
  return {x:p.x+x+extraX,y:p.y+y+extraY,w:w+.12*bump(u,3,155)};
 }
 function curvature(s,path,dx,m,get){const h=.12,a=get(s-h,path),b=get(s+h,path);return (b.x-2*m.x+a.x)/(h*h*(1+dx*dx)**1.5);}
 function roadBank(s,path){const p=field(s,path),h=.12,a=field(s-h,path),b=field(s+h,path),dx=(b.x-a.x)/(2*h),k=curvature(s,path,dx,p,field);
   // An analytic bank envelope, flat through seams, avoids rate steps at rail joins.
   const u=s-Math.floor(s/L)*L;
   return -.34*Math.tanh(k*(path==='bank'?5:3.1))*ease(u/8)*ease((L-u)/8);
 }
 function config(i){
  if(!cache.has(i)){
   const d={...base(i),gap:10+random(seed,i,'air-gap')*.65,takeoff:94,kind:'flight',returnAt:51,dockAt:69,turns:{},links:[]};
   const shift=(i===0?0:Math.floor(random(seed,i,'window')*3));
   // Legacy routes stay byte-for-byte compatible in room and casual play.
   // Scored routes vary which direction is available at each marked window.
   const pattern=challenge&&i>0?challengePattern(seed,i):null;
   for(const [g,lo,length] of [[0,8,31],[1,46,31],[2,132,33]]){
    for(let pair=0;pair<4;pair++){
     const flip=pattern?Boolean(pattern[pair]&(1<<g)):(g+pair+i)%2===1;
     let from=ROADS[pair+(flip?1:0)],to=ROADS[pair+(flip?0:1)];
     // Open with a readable jump from Mainline to High Bank, then a switch back.
     if(pair===2&&i===0){from=g===1?'bank':'main';to=g===1?'main':'bank';}
     const a=lo+shift+i*L,end=a+length;
     d.links.push({id:'x:'+i+':'+g+':'+pair,from,to,a,b:end,group:g});
    }
   }
   for(const road of ROADS){
    const turns=[];let turn=null;
    for(let u=5;u<150;u+=.5){
     const k=roadBank(i*L+u,road),sign=-Math.sign(k);
     if(Math.abs(k)>.074){
      if(!turn||turn.sign!==sign||u-turn.end>1){if(turn&&turn.end-turn.start>=2)turns.push(turn);turn={sign,start:u,end:u};}else turn.end=u;
     }
    }
    if(turn&&turn.end-turn.start>=2)turns.push(turn);
    d.turns[road]=turns.map((t,j)=>({...t,id:i+':'+road+':'+j,exit:Math.min(t.end+4,turns[j+1]?.start??151)}));
   }
   cache.set(i,d);if(cache.size>14)cache.delete(cache.keys().next().value);
  }
  return cache.get(i);
 }
 function link(id){
  const m=/^x:(-?\d+):[0-2]:[0-3]$/.exec(id);return m?config(+m[1]).links.find(x=>x.id===id)??null:null;
 }
 function get(s,path){
  if(INFO[path])return field(s,path);
  const l=link(path);if(!l)throw Error('Bad road '+path);
  const h=ease((s-l.a)/(l.b-l.a)),a=field(s,l.from),b=field(s,l.to);
  return {x:mix(a.x,b.x,h),y:mix(a.y,b.y,h),w:mix(a.w,b.w,h)-1.10*bump(s,l.a,l.b)};
 }
 function sample(s,path='main'){
  const i=Math.floor(s/L),u=s-i*L,d=config(i),h=.12,m=get(s,path);
  const l=INFO[path]?null:link(path),t0=l?clamp((s-l.a)/(l.b-l.a),0,1):0,t=ease(t0);
  const slope=(key,id)=>(field(s+h,id)[key]-field(s-h,id)[key])/(2*h);
  const deriv=(key)=>!l?slope(key,path):mix(slope(key,l.from),slope(key,l.to),t)+(field(s,l.to)[key]-field(s,l.from)[key])*30*t0*t0*(1-t0)**2/(l.b-l.a);
  const dx=deriv('x'),dy=deriv('y');
  const bank=l?mix(roadBank(s,l.from),roadBank(s,l.to),t):roadBank(s,path);
  return {i,u,d,...m,z:-s,dx,dy,speed:Math.hypot(dx,dy,1),curvature:curvature(s,path,dx,m,get),bank,void:path==='aircut'&&u>=d.takeoff&&u<d.takeoff+d.gap};
 }
 const options=(s,path)=>config(Math.floor(s/L)).links.filter(o=>o.from===path&&s>o.a-6.5&&s<=o.a);
 return {seed,fingerprint,chunk:config,sample,link,options,size:()=>cache.size};
}
