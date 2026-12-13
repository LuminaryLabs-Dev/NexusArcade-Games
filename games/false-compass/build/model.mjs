export const dirs=['N','E','S','W'],boardSize=9, maxFiles=2;
export const crews=[
 {name:'Alder',origin:[1,6],report:[['E',3],['N',2],['W',1]]},
 {name:'Birch',origin:[5,5],report:[['E',2],['N',1],['E',1]]},
 {name:'Cedar',origin:[6,2],report:[['W',2],['S',3]]}
];
export const sites=[{name:'Old Well',xy:[3,4]},{name:'Marsh Gate',xy:[6,8]},{name:'Stone Hut',xy:[4,5]},{name:'North Post',xy:[2,1]},{name:'West Cairn',xy:[1,3]}];
const offsets=[0,1,0],delta=[[0,-1],[1,0],[0,1],[-1,0]],mod=n=>(n%4+4)%4;
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
export const fresh=()=>({active:0,turn:[0,0,0],files:0,reading:null,phase:'ready',last:''});
export function trace(i,turn){
 const c=crews[i],path=[c.origin],legs=[];
 for(const [d,n] of c.report){
  const angle=mod(dirs.indexOf(d)+turn),dp=delta[angle];legs.push([dirs[angle],n]);
  for(let j=0;j<n;j++)path.push([path.at(-1)[0]+dp[0],path.at(-1)[1]+dp[1]]);
 }
 const end=path.at(-1),inside=path.every(xy=>xy.every(v=>v>=0&&v<boardSize));
 return {path,legs,end,inside,site:inside?sites.findIndex(s=>same(s.xy,end)):-1};
}
export function inspect(turn){
 const routes=turn.map((d,i)=>trace(i,d)),ids=routes.map(p=>p.site);
 const eligible=turn.filter(Boolean).length===1&&ids.every(i=>i>=0)&&new Set(ids).size===3;
 return {routes,eligible};
}
export function advance(s,k){
 if(s.phase!=='ready')return s;
 if(Number.isInteger(k)&&k>=0&&k<3)return {...s,active:k,last:''};
 if(k==='left'||k==='right')return {...s,last:'',turn:s.turn.map((a,i)=>i===s.active?mod(a+(k==='right'?1:-1)):a)};
 if(k==='calibrate'&&!s.reading)return {...s,reading:{crew:s.active,bearing:trace(s.active,offsets[s.active]).legs[0][0]},last:'calibrated'};
 if(k==='file'){
  const files=s.files+1,ok=inspect(s.turn).eligible;
  return {...s,files,phase:ok?'won':files>=maxFiles?'lost':'ready',last:ok?'filed':'rejected'};
 }
 return s;
}
