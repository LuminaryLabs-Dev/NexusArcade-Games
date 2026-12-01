export const slopes=[-.52,-.26,0,.26,.52];
export const depths=[100,180];
export const eyes=[-32,32];
const yard=(vine,post)=>[[...vine].map(i=>slopes[i]*depths[0]),[...post].map(i=>slopes[i]*depths[1])];
export const yards=[yard([0,3],[1,3,4]),yard([1,2],[0,2,3]),yard([0,4],[0,2,3])];
export const fresh=()=>({yard:0,eye:0,lane:2,marbles:5,phase:'ready',last:null});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lateral=(lane,z)=>slopes[lane]*z;
export const project=(x,z,eye)=>310+(x-eyes[eye])*250/z;
export const select=(s,lane)=>s.phase==='ready'?{...s,lane:clamp(lane,0,4)}:s;
export const sight=(s,eye)=>s.phase==='ready'?{...s,eye:clamp(eye,0,1)}:s;
export function hit(y,lane){
 for(let r=0;r<depths.length;r++){
  const x=lateral(lane,depths[r]);
  if(yards[y][r].some(cx=>Math.abs(cx-x)<= (r===0?10:13)))return {kind:r===0?'vine':'post',x,z:depths[r]};
 }
 return {kind:'clear',x:lateral(lane,202),z:202};
}
export function roll(s){
 if(s.phase!=='ready')return s;
 const last=hit(s.yard,s.lane),marbles=s.marbles-1,next=s.yard+Number(last.kind==='clear');
 return {...s,last,marbles,yard:Math.min(2,next),phase:next===3?'won':marbles===0?'lost':'ready'};
}
