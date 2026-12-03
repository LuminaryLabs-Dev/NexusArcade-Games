export const dt=.05,reach=[1.3,2.05,2.75], shelves=[
 {name:'Low bench',x:2.08,y:1.10,width:.65},
 {name:'High shelf',x:3.63,y:1.85,width:.56},
 {name:'Far sill',x:5.46,y:1.45,width:.48}
];
export const fresh=()=>({phase:'ready',level:0,aim:0,q:0,t:0,attempts:0,outcome:'',x:.65,y:1.75,angle:0});
export const point=(q,aim,t)=>({x:.65+reach[aim]*t,y:1.75+(2.4+.4*q)*t-4.9*t*t,angle:(1.8+.58*q)*t});
const upright=a=>Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))<=.51;
export function predict(s){
 const shelf=shelves[s.level],v=2.4+.4*s.q;
 const t=(v+Math.sqrt(v*v+19.6*(1.75-shelf.y)))/9.8,p=point(s.q,s.aim,t);
 return {t,...p,position:Math.abs(p.x-shelf.x)<=shelf.width/2-.08,upright:upright(p.angle)};
}
export function step(s,e){
 if(e==='reset')return fresh();
 if(s.phase==='ready'&&['left','right'].includes(e))return {...s,aim:Math.min(2,Math.max(0,s.aim+(e==='right'?1:-1)))};
 if(s.phase==='ready'&&e==='press')return {...s,phase:'charge',q:0,outcome:''};
 if(s.phase==='charge'&&e==='cancel')return {...s,phase:'ready',q:0};
 if(s.phase==='charge'&&e==='tick')return {...s,q:Math.min(22,s.q+1)};
 if(s.phase==='charge'&&e==='release')return s.q===0?{...s,phase:'ready',outcome:'Hold a little longer.'}:{...s,phase:'flight',t:0,attempts:s.attempts+1};
 if(s.phase==='flight'&&e==='tick'){
   const p=predict(s),t=s.t+dt;
   if(t>=p.t && s.t<p.t && p.position)return {...s,...point(s.q,s.aim,p.t),t:p.t,phase:'result',outcome:p.upright?'Upright!':'Too much or too little spin.'};
   const land=(2.4+.4*s.q+Math.sqrt((2.4+.4*s.q)**2+19.6*1.75))/9.8;
   if(t>=land)return {...s,...point(s.q,s.aim,land),t:land,phase:'result',outcome:'Missed the shelf.'};
   return {...s,...point(s.q,s.aim,t),t};
 }
 if(s.phase==='result'&&e==='next'){
  const level=s.level+ +(s.outcome==='Upright!');
  return {...fresh(),phase:level===shelves.length?'won':s.attempts>=6?'lost':'ready',level,aim:s.aim,attempts:s.attempts,outcome:s.outcome};
 }
 return s;
}
