import {fresh,step,pivot,route} from './model.mjs';
const $=id=>document.getElementById(id), canvas=$('canal'), c=canvas.getContext('2d'), buttons=[...document.querySelectorAll('[data-dir]')];
const keys=new Map(), pointers=new Map(), dirs={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1};
const axis=()=>{const values=[...keys.values(),...pointers.values()];return Number(values.includes(1))-Number(values.includes(-1));};
let s=fresh(), prior=0, acc=0, ratio=0, oldStatus='';
const dt=1000/120, reduced=matchMedia('(prefers-reduced-motion: reduce)');
function clear(){keys.clear();pointers.clear();for(const b of buttons)delete b.dataset.held;}
function reset(){clear();s=fresh();prior=0;acc=0;draw();}
window.addEventListener('keydown',e=>{if(e.code==='KeyR'&&!e.repeat)reset();if(!dirs[e.code]||e.metaKey||e.altKey||e.ctrlKey)return;e.preventDefault();keys.set(e.code,dirs[e.code]);});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',clear);
document.addEventListener('visibilitychange',()=>{clear();prior=0;acc=0;});
for(const b of buttons){
 b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,Number(b.dataset.dir));b.dataset.held='';});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{pointers.delete(e.pointerId);if(![...pointers.values()].includes(Number(b.dataset.dir)))delete b.dataset.held;});
}
$('restart').addEventListener('click',reset);
const seg=(x,y,a,b)=>{c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();};
const circle=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,2*Math.PI);};
function label(str,x,y,color){c.fillStyle=color;c.font='bold 11px monospace';c.textAlign='center';c.fillText(str,x,y);}
function lane(x,fill,border,labelText){c.fillStyle=fill;c.fillRect(x,220,120,48);c.strokeStyle=border;c.lineWidth=1.3;c.strokeRect(x,220,120,48);label(labelText,x+60,245,'#f6eed7');}
function draw(){
 const r=Math.max(1,Math.min(3,(devicePixelRatio||1)*canvas.clientWidth/480));
 if(r!==ratio){ratio=r;canvas.width=Math.round(480*r);canvas.height=Math.round(285*r);}
 c.setTransform(canvas.width/480,0,0,canvas.height/285,0,0);
 c.fillStyle='#1c332e';c.fillRect(0,0,480,285);
 const fade=c.createLinearGradient(0,0,0,285);fade.addColorStop(0,'#317168');fade.addColorStop(1,'#244b43');c.fillStyle=fade;c.fillRect(20,0,440,285);
 c.fillStyle='#536053';c.fillRect(0,0,20,285);c.fillRect(460,0,20,285);
 c.lineWidth=1;c.strokeStyle='#579286';
 for(let col=36;col<449;col+=34)for(let row=12;row<283;row+=30){const y=(row+(reduced.matches?0:s.tick*.21)+(col%31))%285;c.beginPath();c.moveTo(col-4,y-2);c.lineTo(col,y+2);c.lineTo(col+4,y-2);c.stroke();}
 lane(32,'#67513a','#dba267','TIMBER RACK');lane(328,'#355b57','#83cfc3','FLOAT RETURN');
 c.strokeStyle='#73988b';c.setLineDash([4,5]);seg(156,218,156,270);seg(324,218,324,270);c.setLineDash([]);
 label('SPILLWAY',240,246,'#c6d3c8');
 c.save();c.translate(pivot.x,pivot.y);c.rotate(s.angle);
 c.fillStyle='#131e1b';c.fillRect(-pivot.half-3,-5,pivot.half*2+6,14);
 c.fillStyle='#e7ab5d';c.fillRect(-pivot.half,-5,pivot.half*2,10);
 c.fillStyle='#77502c';for(let x=-pivot.half+8;x<pivot.half-5;x+=15)c.fillRect(x,-3,6,6);
 c.restore();circle(pivot.x,pivot.y,9);c.fillStyle='#273732';c.fill();c.strokeStyle='#ffe1a0';c.lineWidth=2;c.stroke();
 const p=s.p;
 if(p){
  c.save();c.translate(p.x,p.y);
  if(p.hit){c.strokeStyle='#d4eece';c.globalAlpha=.65;seg(-p.vx/17,-13,0,-2);c.globalAlpha=1;}
  if(p.type==='wood'){
   c.rotate(p.hit?Math.sign(p.vx)*.4:.09);c.fillStyle='#d0985c';c.strokeStyle='#ffe0a4';c.lineWidth=1.15;c.fillRect(-12,-5,24,10);c.strokeRect(-12,-5,24,10);c.strokeStyle='#664326';seg(-9,1,8,1);seg(-8,-2,1,-2);
  }else{
   circle(0,0,8);c.fillStyle='#efe7cd';c.fill();c.strokeStyle='#1d504c';c.lineWidth=2;c.stroke();c.fillStyle='#cd745a';c.fillRect(-6,-2,12,4);
  }
  c.restore();
 }
 const last=s.results.at(-1), status=s.outcome==='won'?'Run cleared. Restart to refine your score.':s.outcome==='lost'?'Run missed the target. Restart and set your angle earlier.':last?(last.ok?'Sorted. ':'Missed: '+(last.bank==='center'?'spillway. ':'wrong bank. '))+(p?'Watch the next piece.':'Next piece is coming.'):'Set the boom before contact.';
 if(oldStatus!==status){$('status').textContent=status;oldStatus=status;}$('status').dataset.state=s.outcome;
 $('piece').textContent=p?(p.type==='wood'?'TIMBER → LEFT':'FLOAT → RIGHT'):'CANAL RUN';
 $('score').textContent=s.good+' SORTED · '+s.results.length+'/'+route.length;
 Object.assign(canvas.dataset,{ready:'true',tick:s.tick,angle:s.angle.toFixed(3),hits:s.hits,result:s.outcome,good:s.good,arrivals:s.results.length,piece:p?.type??'',x:p?.x.toFixed(1)??'',y:p?.y.toFixed(1)??'',routed:p?.hit??false,lastBank:last?.bank??''});
}
function frame(t){if(prior)acc+=Math.min(50,t-prior);prior=t;while(acc>=dt){step(s,axis());acc-=dt;}draw();requestAnimationFrame(frame);}
draw();requestAnimationFrame(frame);
