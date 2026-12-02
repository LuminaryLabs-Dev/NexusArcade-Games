export const target=[4,3,2],maxMoves=11;
export const fresh=()=>({phase:'ready',snow:[3,1,0],stock:7,active:0,moves:0,peeked:false,show:false,braced:false,last:''});
const stable=([a,b,c])=>(b===0||a>b)&&(c===0||b>c);
export const feel=s=>s.snow.map((n,i)=>n===0?'Hollow':n===target[i]?'Firm':n>target[i]?'Strained':'Soft');
export function advance(s,k){
 if(s.phase!=='ready')return s;
 if(k==='left'||k==='right')return {...s,active:Math.min(2,Math.max(0,s.active+(k==='left'?-1:1))),show:false,last:''};
 if(!['pack','release','peek','brace','present'].includes(k))return s;
 if(k==='pack'&&!s.stock||k==='release'&&!s.snow[s.active]||k==='peek'&&s.peeked||k==='brace'&&(s.braced||s.peeked))return {...s,last:'blocked'};
 const n={...s,snow:[...s.snow],moves:s.moves+1,show:k==='peek'||k==='present',last:k};
 if(k==='pack'||k==='release'){const add=k==='pack'?1:-1;n.snow[s.active]+=add;n.stock-=add;}
 if(k==='brace')n.braced=true;
 if(k==='peek'){n.peeked=true;if(!n.braced)n.snow[0]=Math.max(0,n.snow[0]-1);n.braced=false;}
 if(!stable(n.snow))return {...n,phase:'lost',last:'collapse',show:true};
 if(k==='present'&&n.snow.every((v,i)=>v===target[i]))return {...n,phase:'won',last:'built'};
 if(n.moves>=maxMoves)return {...n,phase:'lost',last:'budget',show:true};
 if(k==='present'){n.last='wrong';n.show=false;}
 return n;
}
