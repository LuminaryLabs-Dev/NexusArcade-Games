export const zones=[[20,43],[63,88]], rates=[.75,1.35], exposureTicks=6;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export const initial=()=>({bike:0,aim:0,pace:0,tick:0,phase:'ready',pending:null,shots:[false,false],last:''});
export function step(s,{pan=0,pace=s.pace,shoot=false}={}){
 if(s.phase==='won'||s.phase==='lost')return s;
 const px=s.bike,zone=zones.findIndex(([lo,hi])=>px>=lo&&px<=hi);
 const riderRate=rates[Number(px>=47)],bike=px+riderRate;
 const cam=rates[pace]*clamp(pan,-1,1),aim=clamp(s.aim+cam,-3,105);
 let pending=s.pending,shots=s.shots,last=s.last;
 if(shoot&&!pending){
  if(zone<0)last='outside photo zone';
  else if(shots[zone])last='photo already sharp';
  else pending={zone,ticks:0,framing:0,blur:0};
 }
 if(pending){
  pending={...pending,ticks:pending.ticks+1,framing:pending.framing+Math.abs(aim-bike),blur:pending.blur+Math.abs((aim-s.aim)-riderRate)};
  if(pending.ticks===exposureTicks){
   if(pending.framing/exposureTicks>2.8)last='off center';
   else if(pending.blur/exposureTicks>.23)last='motion blur';
   else{shots=shots.map((seen,i)=>seen||i===pending.zone);last='sharp';}
   pending=null;
  }
 }
 const phase=shots.every(Boolean)?'won':bike>97?'lost':'running';
 return {bike,aim,pace,tick:s.tick+1,phase,pending,shots,last};
}
