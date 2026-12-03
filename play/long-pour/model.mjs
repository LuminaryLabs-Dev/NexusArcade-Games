export const targets=[[17,20.5],[23,26]], limit=125;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export const initial=()=>({spout:0,rate:0,glasses:[0,0],spill:0,tick:0,phase:'ready',last:''});
export function afterflow(rate){let tail=0;while(rate>0){rate=Math.max(0,rate-.48);tail+=rate;}return tail;}
export function step(s,{move=0,pour=false}={}){
 if(s.phase==='won'||s.phase==='lost')return s;
 const spout=clamp(s.spout+Math.sign(move),0,2),rate=pour?Math.min(3.3,s.rate+.52):Math.max(0,s.rate-.48);
 const glasses=[...s.glasses];
 const spill=spout===1?s.spill+rate:s.spill;
 if(spout!==1)glasses[spout===0?0:1]+=rate;
 const tick=s.tick+1,over=glasses.some((v,i)=>v>targets[i][1]);
 const last=over?'overfilled':spill>1.5?'spilled':tick>limit?'service ended':'';
 const filled=rate===0&&glasses.every((v,i)=>v>=targets[i][0]&&v<=targets[i][1]);
 return {spout,rate,glasses,spill,tick,last,phase:last?'lost':filled?'won':'running'};
}
