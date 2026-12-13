import {layout,fresh,step,plates} from './model.mjs';
const e=id=>document.getElementById(id),tickMS=125,recordTicks=90;
let s=fresh(),started=false,carry=0,prev=null;const keys=new Set(),touch=new Set();
const add=(p,tag,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);p.append(n);return n;};
const paint={amber:'#ffc581',blue:'#91d9f2'},cart={},pad={},gate={};
for(const [id,y] of [['amber',21],['blue',46]]){
 const other=id==='amber'?'blue':'amber',[l,r]=layout[id+'Plate'],g=layout[id+'Gate'];
 pad[id]=add(e('hardware'),'rect',{x:l,y:y-4,width:r-l,height:8,rx:.65,fill:'#372733',stroke:paint[id],'stroke-width':.55});
 gate[id]=add(e('hardware'),'path',{d:`M${g} ${y-5}v10`,stroke:paint[other],'stroke-width':1.25});
 const c=cart[id]=add(e('carts'),'g',{});
 add(c,'rect',{x:-2.4,y:-2.2,width:4.8,height:4.4,rx:.6,fill:paint[id],stroke:'#2b1920','stroke-width':.45});
 add(c,'path',{d:'M-1.5 -.6a1.5 1 0 1 1 3 0v1.7h-3z',fill:'#955332',stroke:'#f7e0a5','stroke-width':.28});
}
const control=(k)=>keys.has(k)||touch.has(k);
function draw(){
 const active=started&&['record','replay'].includes(s.phase);
 Object.assign(e('scene').dataset,{phase:s.phase,tick:s.tick,started,tape:s.tape.length,last:s.last,amber:s.amber.x,blue:s.blue.x});
 const p=plates(s);
 for(const [id,y] of [['amber',21],['blue',46]]){
  cart[id].setAttribute('transform',`translate(${s[id].x} ${y})`);
  pad[id].setAttribute('fill',p[id]?paint[id]:'#372733');
  const o=id==='amber'?'blue':'amber';gate[id].setAttribute('opacity',p[o]&&s.phase!=='record'?'.20':p[o]&&id==='blue'?'.20':'1');
  gate[id].setAttribute('stroke-dasharray',p[o]?'1 1':'none');
 }
 e('start').disabled=started;e('handoff').disabled=!started||s.phase!=='record'||s.tick<recordTicks;
 const names={record:started?'1 / 2 · Recording Amber':'Ready to record',replay:'2 / 2 · Driving Blue',won:'Delivered',lost:'Try again'};
 e('phase').textContent=names[s.phase];e('timer').textContent=started&&s.phase==='record'?(' · '+Math.min(100,Math.round(s.tick/recordTicks*100))+'% recorded'):s.phase==='replay'?(' · '+((layout.limit-s.tick)*tickMS/1000).toFixed(1)+'s'):'';
 for(const k of ['back','forward','brake']){e(k).disabled=!active||s.phase==='record'&&s.tick>=recordTicks;e(k).setAttribute('aria-pressed',String(control(k)&&!e(k).disabled));}
 const terminal={deliveries:'Both trays made it. The Amber recording and your live Blue run worked together.',lift:'Blue missed the lift. Drive sooner while Amber is on the first plate.',latch:'Amber stayed behind the far gate. Park Blue on its plate until Amber is across.',time:'The shift ended before both trays made it.'};
 const hint=s.phase==='record'?(!started?'Start recording, then drive Amber onto the first plate and brake.':s.tick>=recordTicks?'Recording ready. Switch to Blue to drive alongside it.':p.amber?'Brake on the Amber plate for about 3 seconds, then drive to the closed gate.':s.amber.x>=layout.amberGate?'Keep holding Drive as the recording fills. Blue will open this gate on the replay.':s.amber.x<layout.amberPlate[0]?'Drive to the Amber plate, then brake.':'Drive toward the far gate.'):
 s.phase==='replay'?(s.blue.x<layout.blueGate?'Drive Blue through the first gate while Amber holds it.':s.blue.x<layout.bluePlate[0]?'Brake when Blue reaches its plate.':p.blue&&s.amber.x<layout.finish?'Hold Brake to keep the far gate open until Amber is delivered.':'Finish driving Blue to delivery.'):'';
 e('status').textContent=terminal[s.last]??hint;
}
function act(){if(!started){started=true;carry=0;draw();return;}if(s.phase==='record'&&s.tick>=recordTicks){s=step(s,{handoff:true});carry=0;draw();}}
function restart(){s=fresh();started=false;keys.clear();touch.clear();carry=0;draw();}
e('start').onclick=act;e('handoff').onclick=act;e('restart').onclick=restart;
const bind={arrowleft:'back',a:'back',arrowright:'forward',d:'forward',' ':'brake'};
addEventListener('keydown',i=>{const k=i.key.toLowerCase();if(!bind[k]&&!['enter','r'].includes(k))return;i.preventDefault();if(bind[k])keys.add(bind[k]);else if(!i.repeat){if(k==='enter')act();else restart();}draw();});
addEventListener('keyup',i=>{keys.delete(bind[i.key.toLowerCase()]);draw();});addEventListener('blur',()=>{keys.clear();touch.clear();draw();});
for(const k of ['back','forward','brake']){const b=e(k);b.onpointerdown=v=>{b.setPointerCapture(v.pointerId);touch.add(k);draw();};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{touch.delete(k);draw();};}
function frame(now){if(prev===null)prev=now;const dt=Math.min(225,now-prev);prev=now;
 const running=()=>started&&(s.phase==='record'&&s.tick<recordTicks||s.phase==='replay');
 if(running())carry+=dt;
 while(carry>=tickMS&&running()){carry-=tickMS;s=step(s,{axis:Number(control('forward'))-Number(control('back')),brake:control('brake')});draw();}
 requestAnimationFrame(frame);}
draw();requestAnimationFrame(frame);
