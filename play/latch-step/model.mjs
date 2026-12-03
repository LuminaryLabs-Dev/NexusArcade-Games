export const pads=[
 {x:1,y:0,n:2},{x:3,y:0,n:2},{x:0,y:2,n:2},{x:2,y:2,n:1},{x:4,y:2,n:2},
 {x:1,y:4,n:1},{x:3,y:4,n:2},{x:5,y:4,n:1},{x:2,y:6,n:2},{x:4,y:6,n:1},
 {x:2,y:8,n:3},{x:4,y:8,n:3}
];
export const top=[10,11],reach=3.15,limit=22;
export const initial=()=>({holds:[0,1],uses:pads.map(p=>p.n),phase:'ready',moves:0,last:''});
export function latch(s,hand,i){
 if(!['ready','running'].includes(s.phase)||![0,1].includes(hand)||!pads[i])return s;
 const other=s.holds[1-hand],p=pads[i],q=pads[other];
 if(s.holds.includes(i))return {...s,last:'occupied'};
 if(Math.hypot(p.x-q.x,p.y-q.y)>reach)return {...s,last:'out of reach'};
 if(!s.uses[other])return {...s,phase:'lost',last:'support gave way'};
 if(!s.uses[i])return {...s,last:'worn pad'};
 const holds=[...s.holds],uses=[...s.uses];
 holds[hand]=i;uses[other]--;
 const moves=s.moves+1,phase=holds.every(k=>top.includes(k))?'won':moves>=limit?'lost':'running';
 return {holds,uses,moves,phase,last:phase==='won'?'top rail':phase==='lost'?'shift ended':'latched'};
}
