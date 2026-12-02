export const maxTicks=300, totalGrip=12, bays=[91,97], minGrip=5;
export const fresh=()=>({phase:'ready',x:30,v:0,grip:0,mat:totalGrip,parked:[],tick:0,last:''});
const clamp=(a,lo,hi)=>Math.min(hi,Math.max(lo,a));
export function step(s,input={}){
 if(s.phase==='lost'||s.phase==='won'||s.phase==='ready'&&!input.start)return s;
 const age=s.tick+1,level=!!input.level,dir=level?0:clamp(input.dir??0,-1,1);
 const transfers=level&&s.x>=24&&s.x<=36&&Math.abs(s.v)<.25&&s.mat>0;
 const grip=s.grip+Number(transfers),mat=s.mat-Number(transfers);
 const downhill=s.x>=72?.23:0;
 const push=dir*.66+downhill;
 const drag=level?.10+grip*.055:.055+grip*.009;
 const driven=s.v+push;
 const v=clamp(Math.sign(driven)*Math.max(0,Math.abs(driven)-drag),-5.25,5.25);
 const x=s.x+v,bay=bays[s.parked.length];
 let next={...s,phase:'carrying',v,x,grip,mat,tick:age,last:transfers?'transfer':''};
 if(x<0||x>bay+5)return {...next,phase:'lost',last:'spill'};
 if(level&&Math.abs(x-bay)<=3.5&&Math.abs(v)<=.32&&grip>=minGrip){
  const parked=[...s.parked,grip];
  if(parked.length===2)return {...next,parked,phase:'won',last:'parked'};
  next={...next,parked,x:30,v:0,grip:0,last:'parked'};
 }
 if(age>=maxTicks)return {...next,phase:'lost',last:'clock'};
 return next;
}
