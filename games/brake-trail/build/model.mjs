const T=1/120;
export const bends=[150,310,470], patchLength=32, speedLimit=44;
export const fresh=()=>({lead:8,trail:0,speed:65,patches:[],cleared:0,tick:0,phase:'ready'});
export function start(s){if(s.phase==='ready')s.phase='running';}
export function drop(s){
 if(s.phase!=='running'||s.patches.length>=3||s.patches.some(x=>Math.abs(x-s.lead)<patchLength))return false;
 s.patches.push(s.lead);return true;
}
export function step(s){
 if(s.phase!=='running')return;
 s.tick++;s.lead+=87*T;
 const braking=s.patches.some(x=>s.trail>=x&&s.trail<x+patchLength);
 s.speed=braking?Math.max(25,s.speed-106*T):Math.min(73,s.speed+45*T);
 s.trail+=s.speed*T;
 if(s.trail>=bends[s.cleared]){
  if(s.speed>speedLimit){s.phase='lost';return;}
  s.cleared++;
  if(s.cleared===bends.length)s.phase='won';
 }
}
