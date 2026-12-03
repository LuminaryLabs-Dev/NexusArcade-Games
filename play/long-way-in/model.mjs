export const bounds={w:100,h:84}, half=12, margin=1.25;
export const walls=[{x:44,y:0,w:4,h:23},{x:44,y:35,w:4,h:49},{x:48,y:47,w:27,h:4},{x:86,y:47,w:14,h:4}];
export const bay={x:74,y:51,w:13,h:33};
export const initial=()=>({x:22,y:29,a:90,phase:'ready',hit:false,tick:0});
export function endpoints({x,y,a}){
 const r=a*Math.PI/180,dx=half*Math.cos(r),dy=half*Math.sin(r);
 return [[x-dx,y-dy],[x+dx,y+dy]];
}
function crosses(a,b,r){
 let enter=0,exit=1;
 for(let i=0;i<2;i++){
  const low=(i?r.y:r.x)-margin,high=(i?r.y+r.h:r.x+r.w)+margin;
  const d=b[i]-a[i];
  if(Math.abs(d)<1e-8){if(a[i]<low||a[i]>high)return false;continue;}
  const t0=(low-a[i])/d,t1=(high-a[i])/d;
  enter=Math.max(enter,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));
  if(enter>exit)return false;
 }
 return true;
}
export function blocked(s){
 const [a,b]=endpoints(s);
 return [a,b].some(([x,y])=>x<margin||x>bounds.w-margin||y<margin||y>bounds.h-margin)||walls.some(r=>crosses(a,b,r));
}
const inBay=s=>endpoints(s).every(([x,y])=>x>bay.x+margin&&x<bay.x+bay.w-margin&&y>bay.y+margin&&y<bay.y+bay.h-margin);
export function step(s,{dx=0,dy=0,turn=0}={}){
 if(s.phase==='won')return s;
 let p={...s,phase:'running',hit:false,tick:s.tick+1};
 const scale=Math.max(1,Math.hypot(dx,dy));
 for(let i=0;i<4;i++){
  const q={...p,x:p.x+dx*.375/scale,y:p.y+dy*.375/scale,a:(p.a+turn*1.25+360)%360};
  if(blocked(q)){p.hit=true;break;}
  p=q;
 }
 if(inBay(p))p.phase='won';
 return p;
}
