export const reach={houses:[{x:107,y:49},{x:228,y:112},{x:363,y:52}],rangeX:17,rangeY:15,reelTicks:10,exit:451,deadline:445};
const min=22,max=139,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const fresh=()=>({phase:'ready',tick:0,x:0,y:82,v:0,reel:0,boxes:0,reason:''});
export function step(s,input={}){
 if(s.phase==='won'||s.phase==='lost'||s.phase==='ready'&&!input.start)return s;
 const tick=s.tick+1,hoist=!!input.hoist,steer=clamp(input.steer||0,-1,1);
 const vx=hoist?.89:1.48,x=s.x+vx;
 let v=clamp((s.v+steer*(hoist?.13:.20)+.032*Math.sin(tick*.037))*.88,-1.46,1.46),y=clamp(s.y+v,min,max);
 if(y===min||y===max)v=0;
 const house=reach.houses[s.boxes],within=house&&Math.abs(house.x-x)<=reach.rangeX&&Math.abs(house.y-y)<=reach.rangeY;
 let reel=within&&hoist?s.reel+1:0,boxes=s.boxes,phase='sailing',reason='';
 if(reel>=reach.reelTicks){boxes++;reel=0;}
 if(tick>=reach.deadline){phase='lost';reason='flood';}
 else if(house&&boxes===s.boxes&&x>house.x+reach.rangeX){phase='lost';reason='missed';}
 else if(x>=reach.exit){phase=boxes===3?'won':'lost';reason=boxes===3?'clear':'missed';}
 return {phase,tick,x,y,v,reel,boxes,reason};
}
