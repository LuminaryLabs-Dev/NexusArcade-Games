export const starts=[0,4,8],chutes=[3,12,21],maxPulses=6;
export const fresh=()=>({offset:0,charge:1,pulses:0,out:[false,false,false],phase:'ready',last:''});
const onChute=(s,i)=>!s.out[i]&&starts[i]+s.offset===chutes[i];
export function preview(s){
 const offset=s.offset+s.charge;
 return {offset,stops:starts.map((start,i)=>s.out[i]?null:start+offset),overrun:starts.findIndex((start,i)=>!s.out[i]&&start+offset>chutes[i])};
}
export function advance(s,action){
 if(s.phase!=='ready')return s;
 if((action==='less'||action==='more')&&s.pulses<maxPulses)return {...s,charge:Math.min(4,Math.max(1,s.charge+(action==='more'?1:-1))),last:''};
 if(action==='pulse'&&s.pulses<maxPulses){
  const p=preview(s),n={...s,offset:p.offset,pulses:s.pulses+1,last:'pulse'};
  if(p.overrun!==-1)return {...n,phase:'lost',last:'overrun',crate:p.overrun};
  if(n.pulses===maxPulses&&!starts.some((_,i)=>onChute(n,i)))return {...n,phase:'lost',last:'empty'};
  return n;
 }
 if(action==='unload'){
  const i=starts.findIndex((_,k)=>onChute(s,k));
  if(i===-1)return {...s,last:'misaligned'};
  const out=s.out.map((done,k)=>done||i===k);
  return {...s,out,phase:out.every(Boolean)?'won':s.pulses===maxPulses?'lost':'ready',last:out.every(Boolean)?'unloaded':s.pulses===maxPulses?'empty':'unloaded'};
 }
 return s;
}
