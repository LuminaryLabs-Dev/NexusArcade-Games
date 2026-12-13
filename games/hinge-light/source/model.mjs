export const span=80, bins=40, stepAngle=Math.PI/4;
export const rig=[{x:19,y:25,len:17},{x:39,y:47,len:17},{x:58,y:60,len:14}];
const r=.95;
export function polygon(index,turn){
 const {x,y,len}=rig[index],ang=turn*stepAngle,c=Math.cos(ang),s=Math.sin(ang);
 return [[x-s*r,y+c*r],[x+c*len-s*r,y+s*len+c*r],[x+c*len+s*r,y+s*len-c*r],[x+s*r,y-c*r]];
}
export function project(turns,axis){
 const pieces=turns.map((turn,i)=>{const points=polygon(i,turn).map(p=>p[axis]);return [Math.min(...points),Math.max(...points)]});
 return Array.from({length:bins},(_,i)=>pieces.some(([a,b])=>(i+.5)*span/bins>=a&&(i+.5)*span/bins<=b));
}
// Fixed cutouts on the corresponding walls, independent of the live projection.
export const targets=[
 '0000000001111111000100001111100000000000',
 '0000000000001111111111110111110000000000',
].map(m=>[...m].map(c=>c==='1'));
export function evaluate(turns){
 return [0,1].map(axis=>{
  const shadow=project(turns,axis),target=targets[axis];
  const extra=shadow.filter((on,i)=>on&&!target[i]).length;
  const missing=target.filter((on,i)=>on&&!shadow[i]).length;
  return {shadow,target,extra,missing,fit:extra+missing===0};
 });
}
