export const cold=[1,0,3,4,3,0,1,4,5,2,1,2];
export const orders=[{name:'Pear',due:4},{name:'Milk',due:8},{name:'Herbs',due:12}];
export const fresh=()=>({turn:0,phase:'playing',crates:[{at:2,heat:2},{at:3,heat:2},{at:5,heat:2}],miss:null});
const distance=(a,b)=>Math.abs(a%3-b%3)+Math.abs(Math.floor(a/3)-Math.floor(b/3));
export const heatChange=(slot,pocket)=>{const d=distance(slot,pocket);return d===0?-2:d===1?0:2;};
export function advance(s,i=null,to=null){
 if(s.phase!=='playing')return null;
 const match=i===null?null:s.crates[i];
 if(i!==null&&(!match||match.at===null||!Number.isInteger(to)||to<0||to>5||distance(match.at,to)!==1||s.crates.some(c=>c.at===to)))return null;
 const pocket=cold[s.turn],turn=s.turn+1,crates=s.crates.map(x=>({...x}));
 if(i!==null){crates[i].at=to;crates[i].heat++;}
 for(const c of crates)if(c.at!==null){c.heat=Math.max(0,c.heat+heatChange(c.at,pocket));}
 const order=orders.findIndex(p=>p.due===turn);
 if(order>=0){
  if(crates[order].heat>4)return {turn,phase:'lost',crates,miss:order};
  crates[order].at=null;
 }
 return {turn,phase:turn===cold.length?'won':'playing',crates,miss:null};
}
