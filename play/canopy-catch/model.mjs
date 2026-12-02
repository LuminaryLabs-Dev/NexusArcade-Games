export const flight=[
 {at:20,x:36},{at:33,x:34},{at:56,x:31},
 {at:106,x:72},{at:119,x:75},{at:149,x:77},
];
export const limit=185;
export const baskets=[24,81];
export const initial=()=>({tick:0,x:36,v:0,tilt:0,load:0,heldTilt:0,delivered:[0,0],phase:'ready',last:'',caught:0,missed:0});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function step(s,{move=0,tip=0}={}){
 if(!['ready','running'].includes(s.phase))return s;
 const tick=s.tick+1,v=(s.v*.73+clamp(move,-1,1)*.57)/(1+.10*s.load),x=clamp(s.x+v,9,91),tilt=s.tilt*.63+clamp(tip,-1,1)*.37;
 let load=s.load,heldTilt=Math.abs(tilt)>.65?s.heldTilt+1:0,delivered=[...s.delivered];
 let phase='running',last=s.last,caught=s.caught,missed=s.missed;
 for(const f of flight)if(tick===f.at){
  if(Math.abs(f.x-x)<9&&Math.abs(tilt)<.31){load++;caught++;last='caught';}
  else {missed++;last='miss';}
  if(load===3){phase='lost';last='overload';}
 }
 if(load&&heldTilt===5&&phase==='running'){
  const mouth=x+Math.sign(tilt)*6;
  const basket=baskets.findIndex((b,i)=>Math.abs(b-mouth)<5&&Math.sign(tilt)===(i===0?-1:1));
  if(basket>=0){delivered[basket]+=load;last=basket===0?'left basket':'right basket';}
  else {last='spill';}
  load=0;
 }
 if(delivered.every(q=>q>=2)){phase='won';last='both baskets';}
 else if(tick>=limit&&phase==='running'){phase='lost';last='thaw ended';}
 return {tick,x,v,tilt,load,heldTilt,delivered,phase,last,caught,missed};
}
