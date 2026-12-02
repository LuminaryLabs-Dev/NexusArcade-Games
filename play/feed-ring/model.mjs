const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const reef={lo:47,hi:55,gap:[34,55]},ring={x:81,y:72,r:8},limit=210;
export const initial=()=>({x:28,y:60,tick:0,phase:'ready',fed:0,fish:[{x:19,y:59},{x:21,y:65},{x:18,y:69}].map((p,i)=>({...p,i,vx:0,vy:0,done:false}))});
export function cross(x,y,nx,ny,margin){
 const open=ny>reef.gap[0]+margin&&ny<reef.gap[1]-margin;
 const isWall=nx>reef.lo-margin&&nx<reef.hi+margin;
 if(isWall&&!open){
   if(x<=reef.lo-margin)return [reef.lo-margin,ny];
   if(x>=reef.hi+margin)return [reef.hi+margin,ny];
   return [nx,clamp(ny,reef.gap[0]+margin,reef.gap[1]-margin)];
 }
 return [nx,ny];
}
export function step(s,dx=0,dy=0){
 if(!['ready','running'].includes(s.phase))return s;
 const n=Math.max(1,Math.hypot(dx,dy));
 const [x,y]=cross(s.x,s.y,clamp(s.x+dx/n*1.53,3,97),clamp(s.y+dy/n*1.53,3,97),1.2);
 const fish=s.fish.map(f=>{
  if(f.done)return f;
  const tx=x+(f.i-1)*2.1,ty=y+(f.i-1)*2.7;
  const d=Math.hypot(tx-f.x,ty-f.y),pull=Math.hypot(x-f.x,y-f.y)>=27||d<2?0:.50;
  const vx=f.vx*.64+pull*(tx-f.x)/Math.max(1,d),vy=f.vy*.64+pull*(ty-f.y)/Math.max(1,d);
  const [nx,ny]=cross(f.x,f.y,clamp(f.x+vx,3,97),clamp(f.y+vy,3,97),1.1);
  const done=Math.hypot(nx-ring.x,ny-ring.y)<ring.r;
  return {...f,x:nx,y:ny,vx,vy,done};
 });
 const tick=s.tick+1,fed=fish.filter(f=>f.done).length,phase=fed===3?'won':tick===limit?'lost':'running';
 return {x,y,fish,tick,fed,phase};
}
