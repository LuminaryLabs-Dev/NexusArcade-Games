const rail=(row)=>row.map(([x,y])=>Object.freeze({x,y}));
export const routes=Object.freeze([
 Object.freeze(rail([[0,1],[1,1],[2,1],[3,2],[4,1],[5,1],[6,1]])),
 Object.freeze(rail([[6,3],[5,3],[4,3],[3,2],[2,3],[1,3],[0,3]]))
]);
export const width=5, maxFrame=2, budget=13;
export const fresh=()=>({frame:0,beat:0,pos:[1,1],status:'ready'});
const atEnd=(r,i)=>i===r.length-1;
const same=(a,b)=>a.x===b.x&&a.y===b.y;
export function advance(s,delta){
 if(![-1,0,1].includes(delta)||['won','collision','unwound'].includes(s.status))return null;
 const frame=s.frame+delta;if(frame<0||frame>maxFrame)return null;
 const old=s.pos.map((p,i)=>routes[i][p]);
 const pos=s.pos.map((p,i)=>old[i].x>=frame&&old[i].x<frame+width&&!atEnd(routes[i],p)?p+1:p);
 const next=pos.map((p,i)=>routes[i][p]);
 const beat=s.beat+1;
 let status='running';
 if((!atEnd(routes[0],pos[0])&&!atEnd(routes[1],pos[1])&&same(next[0],next[1]))||
    (same(old[0],next[1])&&same(old[1],next[0])))status='collision';
 else if(pos.every((p,i)=>atEnd(routes[i],p)))status='won';
 else if(beat>=budget)status='unwound';
 return {frame,beat,pos,status};
}
