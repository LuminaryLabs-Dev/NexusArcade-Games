export const course={speed:1.45,finish:484,top:19,bottom:161,near:{ticks:2,range:46},far:{ticks:18,range:180},gates:[{x:140,y:53,r:22},{x:265,y:124,r:21},{x:405,y:49,r:22}]};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),radius=4;
function sample(tick,x,y,field){
 return {tick,x,y,gates:course.gates.map((g,i)=>({...g,i})).filter(g=>g.x>=x-8&&g.x-x<=field.range)};
}
export const fresh=()=>({phase:'ready',tick:0,x:0,y:90,v:0,gate:0,nearest:sample(0,0,90,course.near),outer:sample(0,0,90,course.far),crash:null});
export function step(s,input={}){
 if(s.phase==='won'||s.phase==='lost'||s.phase==='ready'&&!input.start)return s;
 const tick=s.tick+1,x=s.x+course.speed,d=clamp(input.alt||0,-1,1);
 let v=clamp((s.v+.125*d)*.92,-1.55,1.55),y=clamp(s.y+v,course.top,course.bottom);
 if(y===course.top||y===course.bottom)v=0;
 let phase=x>=course.finish?'won':'flying',gate=s.gate,crash=null;
 const g=course.gates[gate];
 if(g&&s.x<g.x&&x>=g.x){
  if(Math.abs(y-g.y)>g.r-radius){phase='lost';crash=gate;}else gate++;
 }
 return {phase,tick,x,y,v,gate,crash,nearest:tick%course.near.ticks===0?sample(tick,x,y,course.near):s.nearest,outer:tick%course.far.ticks===0?sample(tick,x,y,course.far):s.outer};
}
