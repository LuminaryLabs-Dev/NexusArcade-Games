export const count=35, stations=[{node:10,sign:1,threshold:2.80},{node:23,sign:-1,threshold:1.75}],maxTicks=68,spacing=5;
const blank=()=>Array(count).fill(0);
export const fresh=()=>({phase:'ready',y:blank(),v:blank(),chimes:[false,false],tick:0,shots:0,lastShot:-spacing,last:''});
export function step(s, input={}){
 if(!['ready','running'].includes(s.phase)||s.phase==='ready'&&!input.start)return s;
 const v=blank(),y=blank(),chimes=[...s.chimes];
 const fired=(input.impulse===1||input.impulse===-1)&&s.shots<2&&s.tick-s.lastShot>=spacing;
 for(let i=1;i<count-1;i++){
  v[i]=.994*(s.v[i]+.36*(s.y[i-1]+s.y[i+1]-2*s.y[i]))+(fired&&i>=2&&i<=4?input.impulse*[.9,1.5,.9][i-2]:0);
  if(i>28)v[i]*=1-(i-28)*.02;
  y[i]=s.y[i]+v[i];
 }
 const tick=s.tick+1;
 for(const [i,{node,sign,threshold}] of stations.entries())if(sign*y[node]>=threshold)chimes[i]=true;
 const last=stations.some(({node})=>Math.abs(y[node])>4.4)?'spill':chimes.every(Boolean)?'bells':tick>=maxTicks?'timeout':'';
 return {phase:last==='bells'?'won':last?'lost':'running',y,v,chimes,tick,shots:s.shots+Number(fired),lastShot:fired?s.tick:s.lastShot,last};
}
