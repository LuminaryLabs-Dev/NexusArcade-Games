export const arches=[{length:56,narrowAt:25,maxAir:46},{length:89,narrowAt:46,maxAir:56},{length:72,narrowAt:27,maxAir:52}];
export const fresh=()=>({phase:'ledge',charge:0,air:0,x:0,gate:0,cleared:0,reason:''});
export function step(s,held){
 if(s.phase==='done'||s.phase==='lost')return;
 if(s.phase==='ledge'){
  if(held){s.charge=Math.min(100,s.charge+1);return;}
  if(!s.charge)return;
  s.phase='coast';s.air=s.charge;s.x=0;s.cleared=0;
 }
 const a=arches[s.gate];
 if(s.phase==='coast'){
  if(s.air<=0){s.phase='lost';s.reason='out';return;}
  s.air=Math.max(0,s.air-1);
  s.x+=.65+s.air*.023;
  if(!s.cleared&&s.x>=a.narrowAt){s.cleared=1;if(s.air>a.maxAir){s.phase='lost';s.reason='wide';return;}}
  if(s.x>=a.length){s.gate++;s.phase=s.gate===arches.length?'done':'ledge';s.charge=0;s.air=0;s.x=0;s.cleared=0;}
 }
}
