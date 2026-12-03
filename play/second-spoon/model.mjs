export const orders=[5,11,2], ranges=[4,3];
export const initial=()=>({coarse:0,fine:0,order:0,angle:-.5,speed:0,settled:0,tick:0,phase:'running',last:''});
export const error=s=>4*s.coarse-s.fine-orders[Math.min(orders.length-1,s.order)];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export function step(s,{slider=0,move=0,accept=false}={}){
 if(s.phase==='won')return s;
 const k=slider===1?'fine':'coarse';
 const n={...s,[k]:clamp(s[k]+Math.sign(move),0,ranges[slider===1?1:0]),tick:s.tick+1};
 if(accept){
   if(n[k]===s[k]&&error(s)===0&&s.settled>=3){
     n.order++;n.settled=0;n.last='accepted';
     if(n.order===orders.length){n.phase='won';return n;}
   }else n.last='wait for a level beam';
 }
 const target=clamp(error(n)/10,-1,1);
 n.speed=(n.speed+(target-n.angle)*.24)*.67;
 n.angle=clamp(n.angle+n.speed,-1.15,1.15);
 n.settled=error(n)===0&&Math.abs(n.angle)<.045&&Math.abs(n.speed)<.025&&n[k]===s[k]&&n.order===s.order?s.settled+1:0;
 return n;
}
