export const map={width:106,height:68,exit:[94,14],walls:[[24,25,29,48],[55,32,61,54],[70,13,75,31]],eyes:[[38,17],[79,48]]};
export const maxTicks=235,overlapLimit=4;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const fresh=()=>({phase:'ready',x:10,y:53,tick:0,charge:1,lure:0,overlap:0,seen:[false,false],last:''});
export const headings=s=>[.84+Math.sin(s.tick*.047)*.55,-2.38+Math.sin(s.tick*.037+.5)*.52+(s.lure>0?2.8:0)];
export function wallIntersects(a,b,r){
 let lo=0,hi=1;
 for(let i=0;i<2;i++){
  const d=b[i]-a[i];if(!d){if(a[i]<r[i]||a[i]>r[i+2])return false;continue;}
  const j=(r[i]-a[i])/d,k=(r[i+2]-a[i])/d;
  lo=Math.max(lo,Math.min(j,k));hi=Math.min(hi,Math.max(j,k));if(lo>hi)return false;
 }
 return true;
}
export function visible(eye,t,b,maxRange=47,cone=.55,walls=map.walls){
 const dx=t[0]-eye[0],dy=t[1]-eye[1],d=Math.hypot(dx,dy);
 return d<=maxRange&&(d===0||(dx*Math.cos(b)+dy*Math.sin(b))/d>=Math.cos(cone))&&!walls.some(r=>wallIntersects(eye,t,r));
}
export function step(s,input={}){
 if(!['ready','running'].includes(s.phase)||s.phase==='ready'&&!input.start)return s;
 const tick=s.tick+1,charge=input.lure?0:s.charge;
 const lure=input.lure&&s.charge?25:Math.max(0,s.lure-1);
 let x=s.x,y=s.y;const dx=clamp(input.dx??0,-1,1),dy=clamp(input.dy??0,-1,1),v=1.65/Math.max(1,Math.hypot(dx,dy));
 const nx=clamp(x+dx*v,2,map.width-2),ny=clamp(y+dy*v,2,map.height-2);
 const blocked=(a,b)=>map.walls.some(r=>wallIntersects(a,b,[r[0]-.6,r[1]-.6,r[2]+.6,r[3]+.6]));
 if(!blocked([x,y],[nx,y]))x=nx;
 if(!blocked([x,y],[x,ny]))y=ny;
 const b=headings({tick,lure}),seen=map.eyes.map((eye,i)=>visible(eye,[x,y],b[i]));
 const overlap=seen.every(Boolean)?s.overlap+1:0;
 const last=overlap>=overlapLimit?'spotted':Math.hypot(x-map.exit[0],y-map.exit[1])<3.1?'exit':tick>=maxTicks?'timeout':'';
 return {x,y,tick,charge,lure,seen,overlap,last,phase:last==='exit'?'won':last?'lost':'running'};
}
