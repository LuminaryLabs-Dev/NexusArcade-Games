export const slots=['D','O','K'],deadline=[37,88,140],need=14,limit=140;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const fresh=()=>({phase:'ready',tick:0,frequency:36,narrow:false,progress:0,symbols:0,last:''});
export function signal(t){
 const zone=t<=deadline[0]?0:t<=deadline[1]?1:2;
 const base=36+.125*t+2.2*Math.sin(t*.105);
 const offset=zone===1?0:(t%6<3?1.58:-1.58);
 return {zone,base,wanted:base+offset,noise:base+(zone===1?3.0:8),strength:zone===1?2.6:.48};
}
export function receive(frequency,narrow,t){
 const {wanted,noise,strength}=signal(t),width=narrow?1.4:4.25;
 const gain=f=>Math.exp(-(((f-frequency)/width)**4));
 const carrier=gain(wanted),interference=strength*gain(noise);
 return {width,carrier,interference,clean:carrier>=.88&&interference/carrier<=.17};
}
export function step(s,input={}){
 if(s.phase==='ready'&&!input.start||!['ready','running'].includes(s.phase))return s;
 const tick=s.tick+1,narrow=input.toggle?!s.narrow:s.narrow,frequency=clamp(s.frequency+clamp(input.axis??0,-1,1)*.8,22,65);
 const {zone}=signal(tick),{clean}=receive(frequency,narrow,tick);
 let {progress,symbols}=s;
 if(symbols===zone){
  progress=clean?progress+1:0;
  if(progress>=need){symbols++;progress=0;}
 }
 const last=symbols===slots.length?'decoded':symbols<=zone&&(tick===deadline[zone]||tick>=limit)?'lost-lock':'';
 return {phase:last==='decoded'?'won':last?'lost':'running',tick,frequency,narrow,progress,symbols,last};
}
