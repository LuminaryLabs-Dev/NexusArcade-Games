export const gates=[{x:35,lo:29,hi:44},{x:73,lo:47,hi:64},{x:110,lo:34,hi:52}];
export const windBands=[{lo:22,hi:43,sink:.12},{lo:64,hi:83,sink:-.14}];
export const initial=()=>({x:0,y:48,vx:1.7,vy:0,pitch:0,tick:0,next:0,phase:'ready',last:''});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function step(s,input=0){
 if(!['ready','running'].includes(s.phase))return s;
 const pitch=s.pitch*.68+clamp(input,-1,1)*.32;
 const vx=clamp((s.vx+.032-pitch*.074)*.99,.42,3.15);
 const gust=windBands.find(z=>s.x>=z.lo&&s.x<z.hi)?.sink??0;
 const vy=clamp((s.vy+.048-pitch*.47+gust)*.82,-2.4,2.7);
 const x=s.x+vx,y=s.y+vy,tick=s.tick+1;
 let next=s.next,phase='running',last='';
 if(vx<=.53&&pitch>.82){phase='lost';last='stall';}
 else if(y<=7||y>=83){phase='lost';last=y<=7?'roof':'floor';}
 else if(x>=gates[next].x){
  const g=gates[next],h=s.y+(y-s.y)*(g.x-s.x)/(x-s.x);
  if(h<g.lo||h>g.hi){phase='lost';last='missed gate '+(next+1);}
  else{next++;last='cleared gate '+next;if(next===gates.length){phase='won';last='through';}}
 }
 return {x,y,vx,vy,pitch,tick,next,phase,last};
}
