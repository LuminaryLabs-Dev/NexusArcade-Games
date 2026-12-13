export const w=5,h=4,limit=16,dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const initial=['a','','','A','b','c','B','','d','e','f','g','h','i','j','C','k','l','m',''];
export const targets={A:1,B:5,C:16};
export const fresh=()=>({board:[...initial],choice:1,moves:0,phase:'ready',last:''});
const shift=(i,dx,dy)=>{const x=i%w+dx,y=Math.floor(i/w)+dy;return x<0||x>=w||y<0||y>=h?-1:y*w+x;};
export function pocket(b,i){
 if(b[i]!=='')return [];
 const group=new Set([i]);for(const q of group)for(const [dx,dy] of dirs){const n=shift(q,dx,dy);if(b[n]==='')group.add(n);}
 return [...group];
}
export function pull(s,dx,dy){
 if(['won','lost'].includes(s.phase)||!dirs.some(([a,b])=>a===dx&&b===dy))return s;
 const b=s.board,p=pocket(b,s.choice),from=new Set(p),to=p.map(q=>shift(q,dx,dy));
 if(!p.length||to.includes(-1))return {...s,last:'blocked'};
 const out=[...b];
 for(const n of to)if(!from.has(n)){let q=shift(n,-dx,-dy);while(from.has(shift(q,-dx,-dy)))q=shift(q,-dx,-dy);out[q]=b[n];}
 for(const q of to)out[q]='';
 const moves=s.moves+1,won=Object.entries(targets).every(([k,i])=>out[i]===k);
 return {board:out,choice:shift(s.choice,dx,dy),moves,phase:won?'won':moves>=limit?'lost':'running',last:won?'pattern':moves>=limit?'budget':''};
}
