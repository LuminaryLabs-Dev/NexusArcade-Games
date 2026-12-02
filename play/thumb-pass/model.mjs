export const targets=[{name:'Index',angle:108,width:19,min:2.0,max:7.9},{name:'Middle',angle:225,width:18,min:2.4,max:7.4},{name:'Thumb',angle:330,width:17,min:2.2,max:6.5}];
export const maxTicks=300;
const mod=a=>(a%360+360)%360;
export const fresh=()=>({phase:'ready',tick:0,angle:8,speed:0,passes:0,grip:'Thumb',reason:''});
export function look(s){
 const t=targets[Math.min(2,s.passes)];
 const error=mod(s.angle-t.angle+180)-180;
 return {angle:Math.abs(error)<=t.width,speed:s.speed>=t.min&&s.speed<=t.max,error,target:t};
}
export function step(s,input={}){
 if(s.phase==='won'||s.phase==='lost'||s.phase==='ready'&&!input.start)return s;
 const tick=s.tick+1,n=Math.max(-1,Math.min(1,input.drive??0));
 const speed=Math.min(12,Math.max(0,s.speed*(n<0?.84:.975)+(n>0?.66:0)));
 return {...s,tick,speed,angle:mod(s.angle+speed),phase:tick>=maxTicks?'lost':'spinning',reason:tick>=maxTicks?'timeout':''};
}
export function pass(s){
 if(s.phase!=='spinning')return s;
 const q=look(s);
 if(!q.angle||!q.speed)return {...s,phase:'lost',reason:q.angle?'speed':'angle'};
 const passes=s.passes+1;
 return {...s,passes,grip:q.target.name,speed:s.speed*.84,phase:passes===3?'won':'spinning',reason:''};
}
