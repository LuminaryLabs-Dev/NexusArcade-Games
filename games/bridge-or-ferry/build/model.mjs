export const tide=[2,1,0,1,3,4,2,1,0,1,3,4,2,1,0,1,3,4],cap=tide.length;
export const fresh=()=>({phase:'ready',tick:0,piers:0,timber:2,delivered:0,side:'west',route:'',last:''});
export const water=s=>tide[Math.min(s.tick,cap-1)];
export function step(s,act){
 if(!['ready','running'].includes(s.phase)||!['wait','pier','deck','ferry'].includes(act))return s;
 let {tick,piers,timber,delivered,side,route}=s,phase='running',last='',flow=water(s);
 if(act==='wait')tick++;
 if(act==='pier'){
  if(route==='ferry'||!timber)return {...s,last:'blocked'};
  if(flow>1)return {...s,phase:'lost',last:'washout'};
  route='bridge';piers++;timber--;tick+=2;
 }
 if(act==='deck'){
  if(route!=='bridge'||piers!==2)return {...s,last:'blocked'};
  if(flow>2)return {...s,phase:'lost',last:'washout'};
  delivered=2;tick+=2;
 }
 if(act==='ferry'){
  if(route==='bridge')return {...s,last:'blocked'};
  if(Math.max(flow,tide[Math.min(tick+1,cap-1)])>3)return {...s,phase:'lost',last:'adrift'};
  route='ferry';tick+=2;side=side==='west'?'east':'west';if(side==='east')delivered++;
 }
 if(tick<=cap&&delivered===2){phase='won';last=route;}
 else if(tick>=cap){phase='lost';last='deadline';}
 return {phase,tick,piers,timber,delivered,side,route,last};
}
