export const course={width:860,height:260,ground:230,roof:{x:385,y:168,w:113,h:25},rings:[{x:201,y:122,r:18},{x:432,y:77,r:19},{x:640,y:101,r:20}],landing:{x:758,y:181,r:23},maxTicks:3600};
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export function wind(tick){return .60+.22*Math.sin(tick*.031)+.12*Math.sin(tick*.013+1.1)}
export const fresh=()=>({tick:0,phase:'ready',runner:47,len:70,x:82,y:159,vx:0,vy:0,record:0});
export function step(s,input={}){
 if(s.phase==='won'||s.phase==='lost')return s;
 const run=clamp(input.run||0,-1,1),reel=clamp(input.reel||0,-1,1);
 if(s.phase==='ready'&&!run&&!reel) return s;
 const tick=s.tick+1,runner=clamp(s.runner+run*2.25,24,815),len=clamp(s.len+reel*1.3,24,177);
 const w=wind(tick),anchorY=course.ground-15;
 // Drag restores against the wind; the discrete tether constraint limits separation.
 const homeX=runner+len*(.31+.19*w),homeY=anchorY-len*(.79+.14*w);
 let vx=clamp((s.vx+(homeX-s.x)*.021)*.81,-7,7),vy=clamp((s.vy+(homeY-s.y)*.021)*.81,-7,7);
 let x=s.x+vx,y=s.y+vy;
 const dx=x-runner,dy=y-anchorY,dist=Math.hypot(dx,dy);
 if(dist>len){x=runner+dx*len/dist;y=anchorY+dy*len/dist;vx=x-s.x;vy=y-s.y;}
 let record=s.record,phase='flying',reason='';
 for(const [i,r] of course.rings.entries())if(Math.hypot(r.x-x,r.y-y)<=r.r)record|=1<<i;
 const roof=course.roof;
 if(x+5>roof.x&&x-5<roof.x+roof.w&&y+5>roof.y&&y-5<roof.y+roof.h){phase='lost';reason='roof';}
 else if(record===7&&Math.hypot(course.landing.x-x,course.landing.y-y)<=course.landing.r){phase='won';reason='landed';}
 else if(tick>=course.maxTicks){phase='lost';reason='time';}
 return {tick,phase,runner,len,x,y,vx,vy,record,reason};
}
