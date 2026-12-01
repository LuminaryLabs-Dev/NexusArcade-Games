export const grid={cols:4,rows:2};
export const parcels=[{name:'Square',rated:1,gate:0},{name:'Round',rated:2,gate:7},{name:'Hex',rated:3,gate:4}];
export const limit=12;
export const fresh=()=>({boxes:[{tile:1,mass:3},{tile:2,mass:1},{tile:6,mass:2}],moves:0});
const valid=i=>Number.isInteger(i)&&i>=0&&i<grid.cols*grid.rows;
export const touching=(a,b)=>valid(a)&&valid(b)&&Math.abs(a%grid.cols-b%grid.cols)+Math.abs(Math.floor(a/grid.cols)-Math.floor(b/grid.cols))===1;
export function outcome(s){return s.boxes.every(p=>p.tile===null)?'won':s.moves>=limit?'out':'playing';}
export function tryAction(s,i,act,j){
 const p=s.boxes[i];if(outcome(s)!=='playing'||!p||p.tile===null)return {status:'inactive'};
 const q=s.boxes[j],boxes=s.boxes.map(v=>({...v})),a=boxes[i];
 if(act==='move'){
  if(!touching(p.tile,j)||s.boxes.some(v=>v.tile===j))return {status:'blocked'};
  a.tile=j;
 }else if(act==='swap'){
  if(!q||!touching(p.tile,q.tile))return {status:'contactRequired'};
  if(p.mass===q.mass)return {status:'same'};
  [a.mass,boxes[j].mass]=[q.mass,p.mass];
 }else if(act==='ship'){
  if(p.tile!==parcels[i].gate)return {status:'wrongDock'};
  if(p.mass!==parcels[i].rated)return {status:'wrongMass'};
  a.tile=null;
 }else return {status:'unknown'};
 return {status:'moved',state:{boxes,moves:s.moves+1}};
}
