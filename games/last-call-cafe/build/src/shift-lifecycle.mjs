// Small host policies, kept outside the Nexus fixed-tick rules.
export const STEP=.05;
export function frameBudget(now,last,suspended=false){
 return suspended ? 0 : Math.max(0,Math.min(.25,(now-last)/1000));
}
export function persistShift(storage,key,value,parse){
 try{
  const payload=JSON.stringify(value);
  storage.setItem(key,payload);
  const raw=storage.getItem(key);
  if(raw!==payload || JSON.stringify(parse(raw))!==payload)return false;
  return true;
 }catch{return false;}
}
export function pitchForEye(seated){return seated?1.32:1.67;}
export function normalizedStick(dx,dy){
 const m=Math.hypot(dx,dy);
 if(m<9)return {side:0,forward:0};
 const scale=Math.min(1,(m-9)/49)/m;
 return {side:dx*scale,forward:-dy*scale};
}
