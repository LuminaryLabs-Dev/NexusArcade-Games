export const gates=[{z:152,x:-27,w:14},{z:330,x:27,w:14},{z:500,x:0,w:17}],maxTicks=490;
const clip=(x,a,b)=>Math.min(b,Math.max(a,x));
export const fresh=()=>({phase:'ready',x:0,z:0,vx:0,vz:0,roll:0,air:[0,0,0],passed:0,tick:0,last:''});
export function step(s,input={}){
 if(s.phase==='won'||s.phase==='lost'||s.phase==='ready'&&!input.start)return s;
 const air=s.air.map((n,i)=>input.inflate&&input.pocket===i?Math.min(1,n+.135):n*.88);
 const [left,center,right]=air, side=right-left,tick=s.tick+1;
 const vx=clip(s.vx*.88+side*.53,-4.4,4.4),vz=clip(s.vz*.945+.073+.19*center+.04*(left+right),0,4.5);
 const x=s.x+vx,z=s.z+vz,roll=s.roll*.93+side*.083;
 const n={...s,air,tick,x,z,vx,vz,roll,phase:'sailing',last:''};
 if(Math.abs(roll)>.77)return {...n,phase:'lost',last:'capsize'};
 if(Math.abs(x)>78)return {...n,phase:'lost',last:'bank'};
 const target=gates[s.passed];
 if(z>=target.z){
  const cross=s.x+(x-s.x)*(target.z-s.z)/(z-s.z);
  if(Math.abs(cross-target.x)>target.w)return {...n,phase:'lost',last:s.passed===2?'reflection':'reeds',cross};
  n.passed++;n.last='gate';n.cross=cross;
  if(n.passed===3)return {...n,phase:'won',last:'moon'};
 }
 return tick>=maxTicks?{...n,phase:'lost',last:'dawn'}:n;
}
