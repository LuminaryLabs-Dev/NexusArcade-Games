export const mirrors=[[3,1],[3,3]], refuges=[[0,3],[3,5],[6,3]];
export const corners=[{marker:[4,3],fold:false},{marker:[3,4],fold:true},{marker:[2,3],fold:false}];
export const fresh=()=>({corner:0,angles:[0,0],guide:1,phase:'ready',last:''});
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const slash=[3,2,1,0],back=[1,0,3,2],moves=[[1,0],[0,1],[-1,0],[0,-1]];
export function inspect(s){
 const corner=corners[Math.min(s.corner,2)],path=[[1,1]];
 let p=path[0],dir=0;
 for(let i=0;i<32;i++){
  p=[p[0]+moves[dir][0],p[1]+moves[dir][1]];
  if(p.some(v=>v<0||v>6))break;
  path.push(p);
  const m=mirrors.findIndex(q=>same(p,q));
  if(m>=0&&s.angles[m]!==2)dir=(s.angles[m]===0?slash:back)[dir];
 }
 const marker=path.findIndex(p=>same(p,corner.marker)),guide=path.findIndex(p=>same(p,refuges[s.guide]));
 const sight=marker>=0&&guide>marker,clear=!corner.fold||s.angles[1]===2;
 return {path,marker,guide,sight,clear};
}
export function advance(s,action){
 if(s.phase!=='ready')return s;
 if(action==='a'||action==='b')return {...s,angles:s.angles.map((v,i)=>i===Number(action==='b')?(v+1)%3:v),last:''};
 if(action==='left'||action==='right')return {...s,guide:Math.max(0,Math.min(2,s.guide+(action==='left'?-1:1))),last:''};
 if(action==='drive'){
  const p=inspect(s);
  if(!p.clear||!p.sight)return {...s,last:p.clear?'blind':'clearance'};
  const corner=s.corner+1;
  return {...s,corner,phase:corner===3?'won':'ready',last:'turned'};
 }
 return s;
}
