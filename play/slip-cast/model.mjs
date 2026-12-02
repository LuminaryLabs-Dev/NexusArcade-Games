export const rink={width:105,height:60,house:[85,30],houseRadius:5.5,guard:[53,31],r:2.35,finishSpeed:.055};
export const newShot=()=>({phase:'ready',aim:0,spin:1,x:12,y:31,vx:0,vy:0,gx:rink.guard[0],gy:rink.guard[1],gvx:0,gvy:0,tick:0,last:'',contact:0,sweep:false});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const out=(x,y)=>x<rink.r||x>rink.width-rink.r||y<rink.r||y>rink.height-rink.r;
export function step(s,a={}){
 if(s.phase==='ready'){
  const aim=clamp(s.aim+(a.aim??0),-9,9),spin=a.flip?-s.spin:s.spin;
  return a.launch?{...s,aim,spin,phase:'running',vx:2.02*Math.cos(.044*aim),vy:2.02*Math.sin(.044*aim)}:{...s,aim,spin};
 }
 if(s.phase!=='running')return s;
 const sweep=!!a.sweep,mag=Math.hypot(s.vx,s.vy),angle=Math.atan2(s.vy,s.vx)+s.spin*(sweep?.0015:.0125)*Math.min(1,mag/.40);
 let vx=mag>=rink.finishSpeed?mag*Math.cos(angle)*(sweep?.987:.969):0,vy=mag>=rink.finishSpeed?mag*Math.sin(angle)*(sweep?.987:.969):0;
 let gx=s.gx+s.gvx,gy=s.gy+s.gvy,gvx=.961*s.gvx,gvy=.961*s.gvy,x=s.x+vx,y=s.y+vy,contact=s.contact;
 const dx=gx-x,dy=gy-y,d=Math.hypot(dx,dy),rd=rink.r*2;
 if(d<rd&&d>0){
  const nx=dx/d,ny=dy/d,delta=(vx-gvx)*nx+(vy-gvy)*ny,separate=(rd-d)/2;
  x-=nx*separate;y-=ny*separate;gx+=nx*separate;gy+=ny*separate;
  if(delta>0){const j=delta*.87;vx-=j*nx;vy-=j*ny;gvx+=j*nx;gvy+=j*ny;contact++;}
 }
 if(out(gx,gy)){gx=clamp(gx,rink.r,rink.width-rink.r);gy=clamp(gy,rink.r,rink.height-rink.r);gvx=gvy=0;}
 const tick=s.tick+1,dis=Math.hypot(x-rink.house[0],y-rink.house[1]),guardDis=Math.hypot(gx-rink.house[0],gy-rink.house[1]),stopped=Math.max(Math.hypot(vx,vy),Math.hypot(gvx,gvy))<rink.finishSpeed;
 const last=out(x,y)?'edge':stopped?(dis<=rink.houseRadius&&guardDis>rink.houseRadius?'house':'outside'):tick>=360?'timeout':'';
 return {...s,sweep,x,y,vx,vy,gx,gy,gvx,gvy,contact,tick,last,phase:last==='house'?'won':last?'lost':'running'};
}
