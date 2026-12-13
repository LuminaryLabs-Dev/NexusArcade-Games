export const bays=[[51,58],[67,73]],limit=260;
export const initial=()=>({tick:0,spin:0,tins:[{x:7,v:0,done:false},{x:7,v:0,done:false}],phase:'ready',last:''});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function step(s,{wind=false,left=false,right=false}={}){
 if(!['ready','running'].includes(s.phase))return s;
 const tick=s.tick+1,load=Number(left)+Number(right);
 const spin=clamp(s.spin*(load?1-.075*load:.985)+(!load&&wind?.095:0),0,1);
 let last='',phase='running';
 const tins=s.tins.map((t,i)=>{
  if(t.done)return t;
  const engaged=i===0?left:right;
  let v=(t.v+(engaged?spin*(i===0?.87:1.01):0))*.86,x=t.x+v;
  const [lo,hi]=bays[i];
  if(x>hi){last=i===0?'left overshoot':'right overshoot';phase='lost';}
  const done=x>=lo&&x<=hi&&v<.12;
  if(done)v=0;
  return {x,v,done};
 });
 if(phase!=='lost'){
  if(tins.every(t=>t.done)){phase='won';last='delivered';}
  else if(tick>=limit){phase='lost';last='shift ended';}
 }
 return {tick,spin,tins,phase,last};
}
