const loads=[[[0,Math.sqrt(3)],[2,1],[4,1]],[[0,1],[3,1],[6,1]]], wrap=n=>(n+12)%12;
export const initial=(load=0)=>({load,slots:Object.fromEntries(loads[load]),top:0,held:null,speed:0,dry:0,shake:0,phase:'running',last:''});
export function loadVector(slots){
 let x=0,y=0;for(const [k,w] of Object.entries(slots)){let a=k*Math.PI/6;x+=w*Math.cos(a);y+=w*Math.sin(a);}return {x,y,magnitude:Math.hypot(x,y)};
}
export const imbalance=slots=>loadVector(slots).magnitude;
export function step(s,{turn=0,handle=false,spin=false,reset=false}={}){
 if(reset)return initial();
 if(s.phase==='won')return s;
 let {slots,top,held,dry,last,phase}=s;
 if(phase==='cutoff'){if(spin)return s;return {...s,phase:'running',last:'recovered',speed:0,shake:0};}
 if(s.speed===0&&!spin){top=wrap(top+Math.sign(turn));
 if(handle){
  if(held===null&&slots[top]!=null){held=slots[top];slots={...slots};delete slots[top];dry=0;last='lifted';}
  else if(held!==null&&slots[top]==null){slots={...slots,[top]:held};held=null;dry=0;last='placed';}
  else last='slot unavailable';
 }
 }else if(turn||handle)last='stop before touching';
 if(spin&&held!==null)return {...s,slots,held,top,dry,last:'set bundle down first'};
 const speed=spin?Math.min(1,s.speed+.09):Math.max(0,s.speed-.16);
 const shake=imbalance(slots)*speed*speed;
 if(shake>.7)return {...s,slots,held,top,speed:0,shake,dry:0,phase:'cutoff',last:'imbalance cutoff'};
 if(spin&&speed>.89&&shake<.13)dry++;
 if(dry>=15)return s.load===0?{...initial(1),last:'second load'}:{...s,dry,speed:0,shake:0,phase:'won',last:'both loads dry'};
 return {...s,slots,top,held,dry,speed,shake,last};
}
