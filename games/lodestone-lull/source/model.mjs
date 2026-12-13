export const W=1720,H=252,DT=1/120;
export const R=[13,11];
export const nest={x:1630,y:163};
export const gates=[
 {x:404,w:56,lo:72,hi:219},
 {x:650,w:64,lo:39,hi:150},
 {x:882,w:60,lo:110,hi:220},
 {x:1115,w:62,lo:58,hi:173},
 {x:1395,w:54,lo:101,hi:208}
];
const walls=gates.flatMap(({x,w,lo,hi})=>[{x,y:0,w,h:lo},{x,y:hi,w,h:H-hi}]);
const body=(x,y)=>({x,y,vx:0,vy:0});
export const fresh=()=>({magnet:body(64,109),egg:body(64,139),status:'running',damage:0,contact:false,tick:0,maxImpact:0});
const hypot=Math.hypot, clip=(v,a,b)=>Math.min(b,Math.max(a,v));
function move(b,ax,ay,drag,r){
 b.vx=(b.vx+ax*DT)*Math.exp(-drag*DT);b.vy=(b.vy+ay*DT)*Math.exp(-drag*DT);
 b.x+=b.vx*DT;b.y+=b.vy*DT;
 let impact=0,hit=false;
 function stop(k,v,sign,at){
  if(sign*b[v]>0){impact=Math.max(impact,Math.abs(b[v]));b[v]=0;}
  hit=true;b[k]=at;
 }
 for(const o of walls){
  const edges=[b.x-(o.x-r),o.x+o.w+r-b.x,b.y-(o.y-r),o.y+o.h+r-b.y];
  if(edges.some(e=>e<=0))continue;
  const edge=edges.indexOf(Math.min(...edges));
  if(edge===0)stop('x','vx',1,o.x-r);
  else if(edge===1)stop('x','vx',-1,o.x+o.w+r);
  else if(edge===2)stop('y','vy',1,o.y-r);
  else stop('y','vy',-1,o.y+o.h+r);
 }
 if(b.x<r)stop('x','vx',-1,r);else if(b.x>W-r)stop('x','vx',1,W-r);
 if(b.y<r)stop('y','vy',-1,r);else if(b.y>H-r)stop('y','vy',1,H-r);
 return {impact,hit};
}
export function tick(s,dx=0,dy=0,damp=false){
 if(s.status!=='running')return s;
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return s;
 const m=s.magnet,e=s.egg,len=Math.max(1,hypot(dx,dy));
 const power=damp?340:570,drag=damp?5:3.4;
 move(m,power*dx/len,power*dy/len,drag,R[0]);
 const k=damp?36:24,rel=damp?8:2.1;
 const {hit,impact}=move(e,(m.x-e.x)*k+(m.vx-e.vx)*rel,(m.y+30-e.y)*k+(m.vy-e.vy)*rel,damp?2.5:.9,R[1]);
 if(hit&&!s.contact&&impact>=42){s.damage++;s.maxImpact=Math.max(s.maxImpact,impact);}
 s.contact=hit;s.tick++;
 if(s.damage>=2)s.status='broken';
 else if(hypot(e.x-nest.x,e.y-nest.y)<23&&hypot(m.x-nest.x,m.y+30-nest.y)<25&&hypot(e.vx,e.vy)<56&&hypot(m.vx,m.vy)<60)s.status='won';
 return s;
}
