export const seam=[[0,0],[10,0],[17,1.65],[22,-1.85],[29,-1.85],[37,.80],[42,2.55],[48,-1.75],[55,-1.75],[63,0]];
export const finish=seam.at(-1)[0],limit=94,maxMiss=7;
export const brakeZones=[[16.8,23.4],[41.4,49.5]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function edge(y){
 if(y<=0)return 0;
 for(let i=1;i<seam.length;i++){const [y1,x1]=seam[i], [y0,x0]=seam[i-1];if(y<=y1)return x0+(x1-x0)*(y-y0)/(y1-y0);}
 return 0;
}
export const inBend=(y,ahead=0)=>brakeZones.some(([a,b])=>y+ahead>=a&&y<=b);
export const initial=()=>({x:0,y:0,v:0,tick:0,miss:0,slow:false,marks:[],phase:'ready'});
export function step(s,{turn=0,slow=false}={}){
 if(s.phase==='won'||s.phase==='lost')return s;
 const y=Math.min(finish,s.y+(slow?.43:1)),v=(.24*s.v+.76*Math.sign(turn)*.38);
 const x=clamp(s.x+v,-3.65,3.65),ok=Math.abs(edge(y)-x)<.52;
 const tick=s.tick+1,miss=s.miss+Number(!ok);
 const phase=miss>=maxMiss?'lost':y>=finish?'won':tick>=limit?'lost':'running';
 return {x,y,v,tick,miss,slow,marks:[...s.marks,{x,y,ok}],phase};
}
