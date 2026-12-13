export const cycles=[[2,3,2,1],[4,5,4,3,2,3],[4,3,2,3,4,5]];
export const maxBeats=16;
export const fresh=()=>({at:0,phase:'ready',beats:0,phases:[0,0,0],last:''});
export const height=(at,phases)=>at===0?0:at===4?1:cycles[at-1][phases[at-1]];
export function preview(s,dir=0){
 if(s.phase!=='ready'||![-1,0,1].includes(dir))return null;
 const to=s.at+dir;
 if(to<0||to>4)return null;
 const phases=s.phases.map((p,i)=>s.at===i+1?p:(p+1)%cycles[i].length);
 const fromH=height(s.at,s.phases),toH=height(to,phases);
 return {to,phases,fromH,toH,ok:dir===0||Math.abs(toH-fromH)<=1};
}
export function advance(s,dir=0){
 const p=preview(s,dir);
 if(!p)return s;
 if(!p.ok)return {...s,last:'blocked'};
 const beats=s.beats+1;
 return {at:p.to,phases:p.phases,beats,phase:p.to===4?'won':beats>=maxBeats?'lost':'ready',last:dir===0?'wait':'landed'};
}
