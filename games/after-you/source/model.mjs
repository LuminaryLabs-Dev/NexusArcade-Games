export const layout={amberPlate:[23,30],bluePlate:[57,64],blueGate:39,amberGate:71,finish:95,limit:126};
const cart=()=>({x:6,v:0}),clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const fresh=()=>({phase:'record',target:'amber',tick:0,amber:cart(),blue:cart(),tape:[],last:''});
const on=(x,[a,b])=>x>=a&&x<=b;
export const plates=s=>({amber:on(s.amber.x,layout.amberPlate),blue:on(s.blue.x,layout.bluePlate)});
function advance(c,axis,brake,gate,open){
 if(c.x>=layout.finish)return c;
 let v=brake?0:clamp(c.v*.83+.51*axis,-2.3,2.6),x=clamp(c.x+v,2,layout.finish);
 if(!open&&c.x<=gate&&x>gate){x=gate;v=0;}
 if(x===2||x===layout.finish)v=0;
 return{x,v};
}
export function step(s,input={}){
 if(!['record','replay'].includes(s.phase))return s;
 const {limit,finish,amberGate,blueGate}=layout;
 if(s.phase==='record'&&(input.handoff||s.tape.length>=limit)){
  if(s.tape.length<1)return s;
  return{...fresh(),phase:'replay',tape:s.tape,target:'blue'};
 }
 const tick=s.tick+1,action={axis:clamp(input.axis??0,-1,1),brake:!!input.brake};
 if(s.phase==='record')return{...s,tick,tape:[...s.tape,action],amber:advance(s.amber,action.axis,action.brake,amberGate,false)};
 const p=plates(s),echo=s.tape[s.tick]??{axis:0,brake:true};
 const amber=advance(s.amber,echo.axis,echo.brake,amberGate,p.blue),blue=advance(s.blue,action.axis,action.brake,blueGate,p.amber);
 const last=amber.x>=finish&&blue.x>=finish?'deliveries':tick>=limit?(blue.x<=blueGate?'lift':amber.x<=amberGate?'latch':'time'):'';
 return{...s,tick,amber,blue,last,phase:last==='deliveries'?'won':last?'lost':'replay'};
}
