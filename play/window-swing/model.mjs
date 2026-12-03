export const dt=.10, limit=280, stations=[
 {x:.68,y:1.73,name:'East transom'},
 {x:-.98,y:2.97,name:'West sash'},
 {x:1.06,y:4.38,name:'Corner pane'}
];
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
export const fresh=()=>({phase:'ready',angle:0,w:0,rope:1.25,tick:0,station:0,steady:0,feedback:'',vertical:0});
export const pos=s=>({x:s.rope*Math.sin(s.angle),y:s.rope*Math.cos(s.angle),speed:Math.hypot(s.w*s.rope,s.vertical)});
export const aligned=s=>{const t=stations[s.station],p=pos(s);return !!t&&Math.abs(p.x-t.x)<.24&&Math.abs(p.y-t.y)<.22;};
export function step(s,i={}){
 if(i.reset)return fresh();
 if(i.start&&s.phase==='ready')return {...s,phase:'run'};
 if(s.phase!=='run')return s;
 const rope=clamp(s.rope+(i.winch||0)*.105,1.15,5.25);
 const w=clamp(s.w+dt*((i.swing||0)*4.45/Math.sqrt(rope)-6/rope*Math.sin(s.angle)-1.28*s.w),-2.14,2.14);
 let angle=s.angle+dt*w;
 const bump=Math.abs(angle)>.92;
 angle=clamp(angle,-.92,.92);
 const next={...s,rope,w:bump?-w*.33:w,angle,tick:s.tick+1,feedback:s.feedback==='Sealed.'&&s.tick%10<8?s.feedback:'',vertical:(rope-s.rope)/dt};
 const stable=aligned(next)&&pos(next).speed<.51;
 next.steady=stable?Math.min(3,s.steady+1):0;
 if(i.seal){
  if(next.steady>=3){next.station++;next.steady=0;next.feedback='Sealed.';if(next.station===stations.length)next.phase='won';}
  else next.feedback=aligned(next)?'Still swinging. Hold steady.':'Reach the marked window.';
 }
 if(next.phase!=='won'&&next.tick>=limit){next.phase='lost';next.feedback='Shift over.';}
 return next;
}
