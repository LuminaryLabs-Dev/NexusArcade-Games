export const track={finish:330,bends:[91,174,246],limits:[.97,.92,.97],cap:640};
const cruise=[1.24,1.20,1.17];
export const fresh=()=>({phase:'ready',tick:0,x:[5,-9,-23],v:[.95,.95,.95],holder:0,order:[0,1,2],transfers:0,failed:null});
export function step(s,input={}){
 if(s.phase==='lost'||s.phase==='won')return s;
 const push=input.push??-1,brake=!!input.brake;
 if(s.phase==='ready'&&!(input.start||push>=0||brake))return s;
 const v=s.v.map((v,i)=>s.x[i]>=track.finish?0:Math.max(.42,Math.min(2.9,v+(cruise[i]-v)*.056+(push===i?.13:0)-(s.holder===i&&brake?.125:0))));
 const x=s.x.map((x,i)=>Math.min(track.finish,x+v[i]));
 const order=s.order.filter(i=>s.x[i]<track.finish);
 let holder=s.holder,transfers=s.transfers;
 for(let k=1;k<order.length;k++){
  for(let j=k;j>0&&x[order[j]]-x[order[j-1]]>1.2;j--){
   const a=order[j-1];order[j-1]=order[j];order[j]=a;
   if(a!==holder)transfers++;
   holder=a;
  }
 }
 const tick=s.tick+1,hit=x.findIndex((end,i)=>s.x[i]<track.bends[i]&&end>=track.bends[i]&&v[i]>track.limits[i]);
 return {x,v,tick,holder,order,transfers,phase:hit!==-1||tick===track.cap?'lost':x.every(a=>a>=track.finish)?'won':'moving',failed:hit!==-1?hit:null};
}
