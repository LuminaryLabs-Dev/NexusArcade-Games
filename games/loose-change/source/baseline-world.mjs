export const VERSION='till-run/5.1', L=112, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*t*(t*(t*6-15)+10);};
const bump=(u,a,b)=>{const t=clamp((u-a)/(b-a),0,1);return Math.sin(Math.PI*t)**3;};
const hash=(s)=>{let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;h=Math.imul(h,3266489909);return (h^(h>>>16))>>>0;};
export const random=(seed,i,l)=>hash(VERSION+'|'+seed+'|'+i+'|'+l)/4294967296;
const phase=(seed,i,key)=>random(seed,i,'seam-'+key);
const level=(seed,i)=>27+12*(phase(seed,i,'ground')-.5);
const xpos=(seed,i)=>11*(phase(seed,i,'x')-.5);
const labels=['Counter Canyon','Service Towers','Canopy Roof','Neon Machine Hall'];
export function layout(seed,i){
 const district=Math.floor(i/3), first=Math.floor(random(seed,0,'home')*4),theme=((first+district+Math.floor(random(seed,district,'decor-theme')*2))%4+4)%4;
 const kind=i===0?'flight':['flight','drop','service'][Math.floor(random(seed,i,'route-kind')*3)];
 const scale=1+random(seed,i,'curve')*.42,sign=random(seed,i,'sweep')>.5?1:-1;
 const fork=62+Math.floor(random(seed,i,'fork')*5),merge=104;
 return {id:i,theme,themeName:labels[theme],district,kind,sign,scale,fork,merge,takeoff:fork+11,gap:10.5+random(seed,i,'gap')*1.15,dockAt:49+Math.floor(random(seed,i,'dock')*5),returnAt:39+Math.floor(random(seed,i,'return')*3),phase:random(seed,i,'pattern')*.4+.8,landmark:random(seed,i,'scenery')};
}
export function main(seed,d,u){
 const f=smooth(u/L), lead=Math.sin(Math.PI*clamp((u-3)/94,0,1))**2;
 const x=mix(xpos(seed,d.id),xpos(seed,d.id+1),f)+d.sign*lead*d.scale*(9.8*Math.sin((u-3)*.137)+4.1*Math.sin((u-3)*.079*d.phase));
 const height=mix(level(seed,d.id),level(seed,d.id+1),f)+2.9*bump(u,17,57)-7.0*bump(u,60,102);
 return {x,y:height};
}
export function center(seed,d,u,path='main'){
 const p=main(seed,d,u);
 if(path!=='branch'||u<=d.fork||u>=d.merge)return p;
 const h=(u-d.fork)/(d.merge-d.fork), A=main(seed,d,d.fork),B=main(seed,d,d.merge),join=smooth((u-d.fork)/5)*smooth((d.merge-u)/5);
 const side=d.sign*-1, bypass=13*side*Math.sin(h*Math.PI)**2;
 return {x:mix(p.x,mix(A.x,B.x,h)+bypass,join),
 y:mix(p.y,mix(A.y,B.y,h)+(d.kind==='flight'?1.5:d.kind==='drop'?-4.6:.55)*bump(h,0,1),join)};
}
export function route(seed){
 const cache=new Map();
 function build(i){
  const d=layout(seed,i), bends=[];let b=null;
  for(let u=4;u<59;u+=.5){
   const a=main(seed,d,u-.3),m=main(seed,d,u),z=main(seed,d,u+.3);
   const k=(z.x-2*m.x+a.x)/.09/(1+((z.x-a.x)/.6)**2)**1.5, sign=Math.sign(k);
   if(Math.abs(k)>.036){
    if(!b||b.sign!==sign||u-b.end>1.0){if(b&&b.end-b.start>=2.75)bends.push(b);b={sign,start:u,end:u};}else b.end=u;
   }
  }
  if(b&&b.end-b.start>=2.75)bends.push(b);
  // Candidate windows follow the actual curvature; limit overlapping exits.
  d.turns=bends.map((b,i)=>({...b,id:d.id+':turn'+i,exit:Math.min(b.end+3.2,bends[i+1]?.start??60.1)}));
  return d;
 }
 function chunk(i){
  if(!cache.has(i)){const d=build(i);cache.set(i,d);if(cache.size>14)cache.delete(cache.keys().next().value);}
  return cache.get(i);
 }
 function sample(s,path='main'){
  const i=Math.floor(s/L),u=s-i*L,d=chunk(i),m=center(seed,d,u,path);
  function neighboring(x){if(x<0)return center(seed,chunk(i-1),L+x,'main');if(x>L)return center(seed,chunk(i+1),x-L,'main');return center(seed,d,x,path);}
  const a=neighboring(u-.25),b=neighboring(u+.25), dx=(b.x-a.x)*2,dy=(b.y-a.y)*2;
  const speed=Math.hypot(dx,dy,1),curvature=(b.x-2*m.x+a.x)*16/(1+dx*dx)**1.5;
  const w=(path==='branch'?1.67:2.43)+.18*Math.sin(u*Math.PI/L);
  const bank=clamp(-curvature*2,-.29,.29);
  return {i,u,d,x:m.x,y:m.y,z:-s,dx,dy,speed,curvature,w,bank,void:path==='branch'&&d.kind==='flight'&&u>=d.takeoff&&u<d.takeoff+d.gap};
 }
 return {seed,chunk,sample,size:()=>cache.size};
}
