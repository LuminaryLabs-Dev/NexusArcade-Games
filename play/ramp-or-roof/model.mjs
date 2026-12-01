export const boards=[
 {rain:[1,2,7,8],cap:14,start:[1,0],panel:'roof'},
 {rain:[3,4,9,10],cap:15,start:[1,0],panel:'ramp'}
];
export const fresh=(board=0)=>{
 const b=boards[board];return {board,at:b.start.slice(),panel:b.panel,beat:0,phase:'ready',wet:[]};
};
export function advance(s,action,cart=0){
 if(s.phase!=='ready')return null;
 let panel=s.panel,at=s.at.slice();
 if(action==='flip')panel=panel==='roof'?'ramp':'roof';
 else if(action==='roll'){
  if(!Number.isInteger(cart)||cart<0||cart>1)return null;
  const here=at[cart],next=here+1;
  if(here===3||here===1&&panel!=='ramp'||next<3&&at[1-cart]===next)return null;
  at[cart]=next;
 }else if(action!=='wait')return null;
 const beat=s.beat+1,b=boards[s.board];
 // The low loading dock has its own permanent overhang; only the hinge
 // stop needs the convertible canopy. The elevated deck is unsheltered.
 const wet=b.rain.includes(beat)?at.flatMap((p,i)=>p===2||p===1&&panel!=='roof'?[i]:[]):[];
 const phase=wet.length?'wet':at.every(p=>p===3)?'clear':beat>=b.cap?'late':'ready';
 return {...s,at,panel,beat,wet,phase};
}
