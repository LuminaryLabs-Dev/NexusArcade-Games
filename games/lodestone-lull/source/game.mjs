import {W,H,DT,nest,gates,fresh,tick} from './model.mjs';
const $=id=>document.getElementById(id), c=$('scene'), g=c.getContext('2d');
const kb=new Set(), pointers=new Map(), enabled=action=>kb.has(action)||[...pointers.values()].includes(action);
const keys={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',' ':'damp'};
const buttons=[...document.querySelectorAll('[data-hold]')];
const controls={x:0,y:0,damp:false};let state=fresh(),last=null,acc=0,flashed=0;
const clip=(v,a,b)=>Math.max(a,Math.min(b,v));
function circle(x,y,r,fill){
 g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill();
}
function line(points,color,width=1){
 g.beginPath();for(const [i,p] of points.entries())i?g.lineTo(...p):g.moveTo(...p);
 g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
function polygon(points,color){
 g.beginPath();for(const [i,p] of points.entries())i?g.lineTo(...p):g.moveTo(...p);
 g.closePath();g.fillStyle=color;g.fill();
}
function text(s,x,y,color='#d3e2d9',font='10px monospace'){
 g.fillStyle=color;g.font=font;g.fillText(s,x,y);
}
function background(camera,span){
 const sky=g.createLinearGradient(0,0,0,H);
 sky.addColorStop(0,'#233d42');sky.addColorStop(.54,'#385657');sky.addColorStop(1,'#132b32');
 g.fillStyle=sky;g.fillRect(camera,0,span,H);
 for(let i=0;i<49;i++){
  const y=28+((i*137)%206),x=((i*111+33)%W)+camera*.16;
  circle(x,y,i%4===0?1.1:.6,i%5?'#8aaa9e88':'#ffe0a68a');
 }
 for(let i=-1;i<14;i++){
  const x=i*145+camera*.27,y=168+(i*13%42);
  polygon([[x,H],[x+9,y],[x+19,y+2],[x+21,y-17],[x+42,y-15],[x+49,y+22],[x+78,y+18],[x+97,H]],'#203b3e');
  line([[x+12,y+25],[x+12,H]],'#45656588',1);
 }
 for(let y=1;y<H;y+=H-2){
  line([[camera,y],[camera+span,y]],'#8a9e93',2.5);
  line([[camera,y===1?7:H-8],[camera+span,y===1?7:H-8]],'#132429',5);
 }
}
function iron(x,y,w,h,flipped,i){
 const edge=flipped?y:y+h;
 const shade=g.createLinearGradient(x,0,x+w,0);
 shade.addColorStop(0,'#15272d');shade.addColorStop(.18,'#486166');shade.addColorStop(.62,'#2b4249');shade.addColorStop(1,'#101e28');
 g.fillStyle=shade;g.fillRect(x,y,w,h);
 line([[x+7,y],[x+7,y+h]],'#8c9b8c',1.5);
 line([[x+w-8,y],[x+w-8,y+h]],'#182930',4);
 for(let t=y+14;t<y+h-7;t+=24){circle(x+12,t,2.1,'#a8a796');circle(x+w-12,t,2,'#8c9188');line([[x+17,t+8],[x+w-18,t-4]],'#86a5a136',1);}
 const edgeSign=flipped?1:-1;
 line([[x,edge+edgeSign*3],[x+w,edge+edgeSign*3]],'#dac191',4);
 for(let u=x+5;u<x+w-6;u+=12)line([[u,edge+edgeSign*5],[u+6,edge+edgeSign*1]],'#392c27',2.5);
 if(!flipped){text(String(i+1).padStart(2,'0'),x+16,edge-15,'#cbd3c1','700 12px monospace');}
}
function drawNest(){
 const {x,y}=nest;
 circle(x,y,24,'#bae9ac18');circle(x,y,18,'#c0f6b327');
 g.beginPath();g.arc(x,y,23,0,Math.PI*2);g.setLineDash([3,5]);g.strokeStyle='#c5e9b8';g.lineWidth=1.3;g.stroke();g.setLineDash([]);
 const points=[[x-26,y+12],[x-17,y+27],[x+17,y+27],[x+26,y+12]];
 line(points,'#c2a06a',4);line(points.map(([a,b])=>[a,b+4]),'#715544',3);
 text('NEST',x-15,y+46,'#d6e9ba');
}
function cargo(){
 const {magnet:m,egg:e}=state;
 const tone=controls.damp?'#cbf4d7':'#91c9c5';
 g.setLineDash([2,3]);line([[m.x,m.y+8],[e.x,e.y-3]],tone,controls.damp?2.5:1.6);g.setLineDash([]);
 g.save();g.translate(e.x,e.y);g.rotate(clip((e.vx-m.vx)*.014,-.75,.75));
 const sh=g.createLinearGradient(-12,-9,11,13);sh.addColorStop(0,'#fff3bf');sh.addColorStop(.45,'#f0d195');sh.addColorStop(1,'#936f54');
 g.beginPath();g.moveTo(0,-11);g.bezierCurveTo(-9,-11,-12,-1,-10,6);g.bezierCurveTo(-7,13,9,14,11,5);g.bezierCurveTo(12,-2,6,-11,0,-11);g.fillStyle=sh;g.fill();
 line([[-12,2],[-8,9],[0,12],[8,9],[12,2]],'#587a80',2.5);
 if(state.damage)line([[-3,-10],[-2,-5],[3,-4],[1,1],[6,5],[6,10]],'#5c312c',1.6);
 if(state.damage>=2)line([[-10,3],[-3,4],[0,-1],[4,1],[9,-3]],'#5c312c',2);
 g.restore();
 g.save();g.translate(m.x,m.y);g.rotate(clip(m.vx*.0017,-.35,.35));
 g.beginPath();g.moveTo(-10,7);g.lineTo(-10,-1);g.quadraticCurveTo(-10,-10,0,-10);g.quadraticCurveTo(10,-10,10,-1);g.lineTo(10,7);g.strokeStyle='#cf7253';g.lineWidth=7;g.stroke();
 line([[-10,3],[-10,8]],'#f3d8ae',7);line([[10,3],[10,8]],'#f3d8ae',7);
 line([[-9,-4],[-7,-7],[-2,-8]],'#faae80',1.5);
 if(controls.damp){g.beginPath();g.arc(0,0,17,0,Math.PI*2);g.strokeStyle='#c4f5d0a8';g.lineWidth=1.3;g.stroke();}
 g.restore();
 if(flashed>0){g.beginPath();g.arc(e.x,e.y,13+(1-flashed)*10,0,Math.PI*2);g.strokeStyle=`rgba(255,166,116,${Math.min(1,flashed)})`;g.lineWidth=2.5;g.stroke();}
}
function render(){
 const ratio=Math.min(devicePixelRatio||1,2),cw=Math.round(c.clientWidth*ratio),ch=Math.round(c.clientHeight*ratio);
 if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch;}
 const scale=c.height/H,span=c.width/scale,camera=clip(state.magnet.x-span*.32,0,Math.max(0,W-span));
 g.setTransform(scale,0,0,scale,-camera*scale,0);
 background(camera,span);
 gates.forEach(({x,w,lo,hi},i)=>{iron(x,0,w,lo,false,i);iron(x,hi,w,H-hi,true,i);});
 drawNest();cargo();
 if(state.magnet.x<165){text('IRON GARDEN  /  EAST →',26,31,'#ecddba','700 10px monospace');}
 const status=$('status');
 const note=state.status==='won'?'Home. The egg made it to the nest.':state.status==='broken'?'The egg broke. Restart for another run.':state.damage?'One crack. One more hard hit breaks the egg.':'Egg intact. Bring it to the nest.';
 if(note!==status.textContent)status.textContent=note;
 status.dataset.state=state.status;
 $('progress').value=clip((state.magnet.x-64)/(nest.x-64),0,1);
 const m=state.magnet,e=state.egg;
 Object.assign(c.dataset,{state:state.status,tick:state.tick,damage:state.damage,x:m.x,y:m.y,vx:m.vx,vy:m.vy,eggX:e.x,eggY:e.y,damp:controls.damp});
 for(const b of buttons)b.toggleAttribute('data-held',enabled(b.dataset.hold));
}
function frame(now){
 if(last===null)last=now;
 acc+=Math.min((now-last)/1000,.1);last=now;
 controls.x=+enabled('right')-(+enabled('left'));controls.y=+enabled('down')-(+enabled('up'));controls.damp=enabled('damp');
 while(acc>=DT){
  const hits=state.damage;tick(state,controls.x,controls.y,controls.damp);
  flashed=state.damage>hits?1:Math.max(0,flashed-DT*3);
  acc-=DT;
 }
 render();requestAnimationFrame(frame);
}
function clear(){kb.clear();pointers.clear();controls.damp=false;}
function reset(){clear();state=fresh();flashed=0;acc=0;last=null;render();}
function key(e){return keys[e.key]??keys[e.key.toLowerCase()];}
addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey)return;
 if(e.key.toLowerCase()==='r'&&!e.repeat){e.preventDefault();reset();return;}
 const a=key(e);
 if(!a||(a==='damp'&&e.target.matches?.('button,a')))return;
 e.preventDefault();kb.add(a);
});
addEventListener('keyup',e=>{const a=key(e);if(a)kb.delete(a);});
addEventListener('blur',clear);
document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();last=null;acc=0;}});
for(const b of buttons){
 b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,b.dataset.hold);});
 for(const k of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,e=>pointers.delete(e.pointerId));
}
$('retry').addEventListener('click',reset);
reset();c.dataset.ready='true';requestAnimationFrame(frame);
