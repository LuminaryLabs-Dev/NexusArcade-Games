export const rungs=[[21,21],[51,25],[72,27]],cap=230;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const fresh=()=>({phase:'ready',grip:0,angle:0,omega:0,len:26,tick:0,last:''});
export function bob(s){const [x,y]=rungs[s.grip];return [x+Math.sin(s.angle)*s.len,y+Math.cos(s.angle)*s.len];}
export function reach(s){
 if(s.grip>=rungs.length-1)return false;
 const [x,y]=bob(s),[rx,ry]=rungs[s.grip+1],len=Math.hypot(x-rx,y-ry);
 return x>rx-12 && y>ry+8 && len>=14 && len<=27;
}
export function step(s,input={}){
 if(!['ready','running'].includes(s.phase)||s.phase==='ready'&&!input.start)return s;
 const tick=s.tick+1,current={...s,tick,phase:'running'};
 if(input.reach){
  if(!reach(s))return {...current,phase:'lost',last:'drop'};
  const [x,y]=bob(s),[rx,ry]=rungs[s.grip+1],len=Math.hypot(x-rx,y-ry),angle=Math.atan2(x-rx,y-ry);
  const omega=clamp(s.omega*s.len*Math.cos(s.angle-angle)/len,-.23,.23),grip=s.grip+1;
  return {...current,grip,angle,len,omega,phase:grip===2?'won':'running',last:grip===2?'deck':''};
 }
 let omega=clamp((s.omega-.048*Math.sin(s.angle)+.032*clamp(input.pump??0,-1,1))*.992,-.21,.21),angle=s.angle+omega;
 if(Math.abs(angle)>1.51){angle=Math.sign(angle)*1.51;omega*=-.36;}
 return {...current,angle,omega,phase:tick>=cap?'lost':'running',last:tick>=cap?'timeout':''};
}
