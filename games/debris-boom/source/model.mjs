const PI=Math.PI, DT=1/120, TURN=2.25, MAX=.91;
export const route=[
 {type:'wood',x:248,drift:-4},{type:'float',x:235,drift:4},
 {type:'float',x:208,drift:-8},{type:'wood',x:272,drift:8},
 {type:'wood',x:219,drift:3},{type:'float',x:263,drift:-4}
];
export const pivot={x:240,y:131,half:108};
const newPiece=i=>({...route[i],y:24,vx:route[i].drift,vy:70+3*i,hit:false});
export function fresh(){return {angle:0,p:newPiece(0),results:[],tick:0,hits:0,good:0,wait:0,outcome:'playing'};}
export function step(s,axis){
 if(s.outcome!=='playing')return;
 s.tick++;
 const old=s.angle;
 s.angle=Math.max(-MAX,Math.min(MAX,s.angle+Math.max(-1,Math.min(1,axis))*TURN*DT));
 if(!s.p){if(--s.wait<=0)s.p=newPiece(s.results.length);return;}
 const p=s.p,ox=p.x,oy=p.y;
 p.x+=p.vx*DT;p.y+=p.vy*DT;
 if(!p.hit){
  const signed=(x,y,a)=> (y-pivot.y)*Math.cos(a)-(x-pivot.x)*Math.sin(a);
  if(signed(ox,oy,old)<=-6&&signed(p.x,p.y,s.angle)>-6){
   const along=(p.x-pivot.x)*Math.cos(s.angle)+(p.y-pivot.y)*Math.sin(s.angle);
   if(Math.abs(along)<=pivot.half+4){
    p.hit=true;s.hits++;
    p.vx=Math.sin(s.angle)*154;p.vy=69;
   }
  }
 }
 if(p.x<36||p.x>444||p.y>=264){
  const bank=p.x<156?'left':p.x>324?'right':'center';
  const ok=(p.type==='wood'&&bank==='left')||(p.type==='float'&&bank==='right');
  s.good+=Number(ok);s.results.push({type:p.type,bank,ok,hit:p.hit});s.p=null;s.wait=65;
  if(s.results.length===route.length)s.outcome=s.good>=5?'won':'lost';
 }
}
