export const side=4,masks=[[[0,0],[1,0],[2,0],[0,1],[1,1]],[[0,0],[0,1],[1,1],[2,1],[1,2]]];
export const initial=()=>({x:0,y:0,r:0,ink:0,phase:'ready',last:'',wet:false,used:0,paper:Array(16).fill(0)});
export function cells(ink,r,x,y){
 const m=masks[ink].map(([a,b])=>{for(let i=0;i<r;i++)[a,b]=[2-b,a];return [a,b];});
 const dx=Math.min(...m.map(([a])=>a)),dy=Math.min(...m.map(([,b])=>b));
 const pts=m.map(([a,b])=>[a-dx+x,b-dy+y]);
 return pts.some(([a,b])=>a<0||a>=side||b<0||b>=side)?null:pts.map(([a,b])=>b*side+a).sort((a,b)=>a-b);
}
const a=cells(0,1,0,0),b=cells(1,3,0,1);
export const target=Array.from({length:16},(_,i)=>Number(a.includes(i))+2*Number(b.includes(i)));
export function action(s,id){
 if(!['ready','running'].includes(s.phase))return s;
 const withPos=(x,y,r,ink)=>cells(ink,r,x,y)?{...s,x,y,r,ink,last:''}:{...s,last:'edge'};
 if(id==='left')return withPos(s.x-1,s.y,s.r,s.ink);
 if(id==='right')return withPos(s.x+1,s.y,s.r,s.ink);
 if(id==='up')return withPos(s.x,s.y-1,s.r,s.ink);
 if(id==='down')return withPos(s.x,s.y+1,s.r,s.ink);
 if(id==='rotate')return withPos(s.x,s.y,(s.r+1)%4,s.ink);
 if(id==='swap')return {...s,x:0,y:0,r:0,ink:1-s.ink,last:''};
 if(id==='dry')return {...s,wet:false,last:s.wet?'dry':'already dry'};
 if(id!=='stamp')return s;
 const bit=1<<s.ink;
 if(s.used&bit)return {...s,last:'used'};
 const p=cells(s.ink,s.r,s.x,s.y),paper=[...s.paper];
 for(const i of p)paper[i]|=bit;
 if(p.some(i=>!(target[i]&bit)))return {...s,paper,phase:'lost',last:'misprint'};
 if(s.wet&&p.some(i=>s.paper[i]))return {...s,paper,phase:'lost',last:'smear'};
 const used=s.used|bit;
 return {...s,paper,wet:true,used,phase:used===3?'won':'running',last:used===3?'matched':'printed'};
}
