export const map=['EEEEES','ENW#WS','EWNEEE','SWS#NN','NEEENE'],w=6,h=5,cap=17,maxBrush=3;
export const vectors={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]};
const grain=(x,y)=>map[y]?.[x];
export const fresh=()=>({x:0,y:2,tension:0,actions:0,brushes:maxBrush,revealed:['0,2'],phase:'ready',last:''});
export function step(s,k){
 if(!['ready','running'].includes(s.phase))return s;
 if(k==='brush'){
  if(!s.brushes)return {...s,last:'no-brush'};
  const revealed=new Set(s.revealed);
  for(const [dx,dy] of [[0,0],...Object.values(vectors)])if(grain(s.x+dx,s.y+dy)&&grain(s.x+dx,s.y+dy)!=='#')revealed.add([s.x+dx,s.y+dy].join(','));
  const actions=s.actions+1;
  return {...s,revealed:[...revealed],brushes:s.brushes-1,actions,phase:actions>=cap?'lost':'running',last:actions>=cap?'budget':'brushed'};
 }
 if(!vectors[k])return s;
 const [dx,dy]=vectors[k],x=s.x+dx,y=s.y+dy,v=grain(x,y);
 if(!v||v==='#')return {...s,last:'wall'};
 const [gx,gy]=vectors[grain(s.x,s.y)],align=dx*gx+dy*gy,tension=Math.min(9,Math.max(0,s.tension+(align===1?-2:align===0?2:4)));
 const actions=s.actions+1,win=x===5&&y===2,seam=(x===3)!==(s.x===3);
 const last=seam&&tension>=5?'bunch':win?'opening':actions>=cap?'budget':'';
 return {...s,x,y,tension,actions,revealed:[...new Set([...s.revealed,[x,y].join("," )])],phase:last==='opening'?'won':last?'lost':'running',last};
}
