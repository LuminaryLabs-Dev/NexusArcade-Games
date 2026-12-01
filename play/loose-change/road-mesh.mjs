import {L,ROADS,section,surfaceNormal} from './world.mjs';
export function bakeRoads(r,i){
 const base=i*L,d=r.chunk(i),out=[];
 function strip(id,a,b,style,link=null){
  if(b-a<.001)return;
  const pieces={deck:[],shoulder:[],rail:[],stripe:[]},memo=new Map();
  const sample=(s,path=id)=>{const key=path+'@'+s;if(!memo.has(key))memo.set(key,r.sample(s,path));return memo.get(key);};
  const nearby=link?[]:[i-1,i,i+1].flatMap(c=>r.chunk(c).links);
  const xyz=(s,u,h)=>{const p=section(sample(s,id),u,h);p[2]+=base;return p;};
  const quad=(key,a,b,c,d,normal)=>{let p=pieces[key];const P=[a,b,c,d];for(const j of (key==='deck'?[0,2,1,0,3,2]:[0,1,2,0,2,3]))p.push({p:P[j],n:normal?.[j]??null});};
  const opens=(s,side)=>{
   if(link)return false;
   return nearby.some(x=>{
    const from=x.from===id&&Math.sign(ROADS.indexOf(x.to)-ROADS.indexOf(id))===side&&s>x.a-.8&&s<x.a+17.0;
    const to=x.to===id&&Math.sign(ROADS.indexOf(x.from)-ROADS.indexOf(id))===side&&s>x.b-17&&s<x.b+.8;
    return from||to;
   });
  };
  function bounds(s){
   const q=sample(s,id);
   if(!link)return [-q.w,q.w];
   // At the split, the existing deck owns the shared area. Grow only the
   // portion of the connector that emerges outside its adjoining deck.
   const mid=(link.a+link.b)/2,target=s<mid?link.from:link.to;
   const m=sample(s,target),side=Math.sign(q.x-m.x)||Math.sign(ROADS.indexOf(s<mid?link.to:link.from)-ROADS.indexOf(target));
   const internal=Math.min(q.w,Math.max(-q.w,m.w-(q.x-m.x)*side+.016));
   return side>0?[internal,q.w]:[-q.w,-internal];
  }
  const n=Math.ceil((b-a)/.52);
  for(let j=0;j<n;j++){
   const s=a+(b-a)*j/n,t=a+(b-a)*(j+1)/n;
   const U=bounds(s),V=bounds(t);
   const p=(off,h=0)=>xyz(s,off,h),q=(off,h=0)=>xyz(t,off,h);
   if(U[1]-U[0]<1e-5&&V[1]-V[0]<1e-5)continue;
   quad('deck',p(U[0]),q(V[0]),q(V[1]),p(U[1]),[surfaceNormal(sample,s,id,U[0]),surfaceNormal(sample,t,id,V[0]),surfaceNormal(sample,t,id,V[1]),surfaceNormal(sample,s,id,U[1])]);
   for(const ix of [0,1]){
    const u=U[ix],v=V[ix],side=ix?1:-1; const own=(!link||Math.abs(u-sample(s,id).w*side)<.001)&&(!link||Math.abs(v-sample(t,id).w*side)<.001);
    if(!own)continue;
    quad('shoulder',p(u),q(v),q(v,-.26),p(u,-.26));
    if(!opens((s+t)/2,side)){
     quad('rail',p(u-.072*side,.077),q(v-.072*side,.077),q(v+.045*side,.10),p(u+.045*side,.10));
     quad('shoulder',p(u,.078),q(v,.078),q(v,-.006),p(u,-.006));
    }else{
     quad('stripe',p(u-.21*side,.018),q(v-.21*side,.018),q(v-.12*side,.019),p(u-.12*side,.019));
    }
   }
   if(!link&&j%14<4&&style!=='main')quad('stripe',p(-.045,.012),q(-.045,.012),q(.045,.012),p(.045,.012));
  }
  for(const [kind,v] of Object.entries(pieces))if(v.length)out.push({id,kind,style,positions:v.flatMap(x=>x.p),normals:kind==='deck'?v.flatMap(x=>x.n):null});
 }
 for(const id of ROADS){
  const a=i===0?(id==='main'?-9:0):base;
  if(id==='aircut'){strip(id,a,base+d.takeoff,id);strip(id,base+d.takeoff+d.gap,base+L,id);}
  else strip(id,a,base+L,id);
 }
 for(const link of [...r.chunk(i-1).links,...d.links])strip(link.id,Math.max(base,link.a),Math.min(base+L,link.b),'connector',link);
 return out;
}
