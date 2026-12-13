import {floor,types,fresh,step} from './model.mjs';
const $=s=>document.querySelector(s), scene=$('#scene'), status=$('#status'), ctx=scene.getContext('2d');
const mats=[...document.querySelectorAll('[data-material]')], buttons=[...document.querySelectorAll('[data-action]')];
const colors={neutral:'#c0c19b',copper:'#ffb47e',glass:'#94dbe1',cloth:'#ea9cc2'};
const keyAction={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'jump',ArrowUp:'jump'};
const keys=new Map(), pointers=new Map(), held=a=>[...keys.values(),...pointers.values()].includes(a);
let s=fresh(), target=s.material, jumpQueued=false, prior=0, acc=0, drawn='',w=0,h=0, ratio=1;
const MAX_STEP=1000/120;
function clear(){keys.clear();pointers.clear();jumpQueued=false;for(const b of buttons)delete b.dataset.held;}
function reset(){clear();s=fresh();target=s.material;acc=0;prior=0;draw();}
function select(m){if(s.outcome==='playing'){target=m;sync();}}
window.addEventListener('keydown',e=>{
 const act=keyAction[e.code], idx=Number(e.code.slice(-1))-1;
 if(e.code==='KeyR'){if(!e.repeat)reset();return;}
 if(/^Digit[123]$/.test(e.code)){select(types[idx]);return;}
 if(!act||e.altKey||e.metaKey||e.ctrlKey||(e.code==='Space'&&e.target instanceof HTMLButtonElement))return;
 e.preventDefault();if(act==='jump'&&!keys.has(e.code))jumpQueued=true;keys.set(e.code,act);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',clear);
document.addEventListener('visibilitychange',()=>{clear();prior=0;acc=0;});
for(const b of buttons){
 const a=b.dataset.action;
 b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,a);b.dataset.held='';if(a==='jump')jumpQueued=true;});
 const end=e=>{pointers.delete(e.pointerId);if(!held(a))delete b.dataset.held;};
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,end);
 b.addEventListener('click',e=>{if(e.detail===0&&a==='jump')jumpQueued=true;});
}
for(const b of mats)b.addEventListener('click',()=>select(b.dataset.material));
$('#restart').addEventListener('click',reset);
function sync(){
 const msg=s.outcome==='won'?'Across the bay. Run it again?':s.outcome==='fell'?'Fell through. Restart and match the next beam before landing.':target[0].toUpperCase()+target.slice(1)+' is solid. Cross to the exit.';
 if(drawn!==msg){status.textContent=msg;drawn=msg;}
 status.dataset.state=s.outcome;
 for(const b of mats){const v=String(b.dataset.material===target);if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v);}
}
function line(x,y,a,b){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();}
function beam(p){
 const active=p.type==='neutral'||p.type===s.material, color=colors[p.type], Y=p.y;
 ctx.save();ctx.globalAlpha=active?1:.43;ctx.fillStyle=active?'#263832':'#1f2d29';ctx.fillRect(p.x,Y,p.w,16);
 ctx.strokeStyle=color;ctx.lineWidth=active?2:1;ctx.setLineDash(active?[]:[3,3]);ctx.strokeRect(p.x,Y,p.w,16);ctx.setLineDash([]);
 ctx.beginPath();ctx.rect(p.x+1,Y+2,p.w-2,13);ctx.clip();
 if(p.type==='copper'){ctx.fillStyle=color;for(let i=p.x+6;i<p.x+p.w;i+=11){ctx.beginPath();ctx.arc(i,Y+8,2,0,Math.PI*2);ctx.fill();}}
 else {ctx.lineWidth=.7;for(let i=p.x-12;i<p.x+p.w+2;i+=p.type==='cloth'?5:11){line(i,Y+15,i+11,Y+2);if(p.type==='cloth')line(i,Y+2,i+11,Y+15);}}
 ctx.restore();ctx.fillStyle=color;ctx.font='bold 11px monospace';ctx.textAlign='center';
 ctx.fillText(p.type==='neutral'?(p.x?'EXIT':'START'):p.type.toUpperCase(),p.x+p.w/2,Y+31);
}
function draw(){
 const b=scene.getBoundingClientRect();if(!b.width||!b.height)return;
 const r=Math.min(devicePixelRatio||1,2);
 if(w!==b.width||h!==b.height||ratio!==r){w=b.width;h=b.height;ratio=r;scene.width=Math.round(w*r);scene.height=Math.round(h*r);}
 ctx.setTransform(r,0,0,r,0,0);const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#34463a');g.addColorStop(.66,'#26342d');g.addColorStop(1,'#151e1e');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 const scale=Math.min(w/340,h/249), visible=w/scale, off=visible>=570?(542-visible)/2:Math.max(-14,Math.min(556-visible,s.x-visible*.4)), oy=(h/scale-240)/2;
 ctx.scale(scale,scale);ctx.translate(-off,oy);ctx.strokeStyle='#546457';ctx.lineWidth=1;ctx.globalAlpha=.46;
 for(let i=12;i<575;i+=46){line(i,13,i,226);line(i,15,i+26,36);}
 line(-25,36,570,36);line(-25,224,570,224);
 ctx.globalAlpha=1;ctx.fillStyle='#182622';ctx.fillRect(-30,225,610,60);
 ctx.fillStyle='#b0bc9e';ctx.font='10px monospace';ctx.textAlign='left';ctx.fillText('TRANSFER GANTRY',16,25);
 for(const p of floor)beam(p);
 // Warm work light and exit stanchion.
 ctx.fillStyle='#83b68a';ctx.fillRect(495,131,2,51);ctx.fillStyle='#cce7a2';ctx.fillRect(497,132,14,7);
 ctx.fillStyle='#1d2520';ctx.beginPath();ctx.ellipse(s.x,s.foot+2,8,2.4,0,0,7);ctx.fill();
 if(s.foot<266){
  ctx.fillStyle='#251f1b';ctx.strokeStyle='#101a18';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(s.x-7,s.foot-23,14,22,4);ctx.fill();ctx.stroke();
  ctx.fillStyle=colors[s.material];ctx.beginPath();ctx.roundRect(s.x-6,s.foot-21,12,9,3);ctx.fill();ctx.fillStyle='#f8e7c4';ctx.fillRect(s.x+(s.vx<0?-4:0),s.foot-19,4,2);ctx.fillRect(s.x-5,s.foot-4,10,3);
 }
 Object.assign(scene.dataset,{ready:'true',state:s.outcome,x:s.x.toFixed(2),foot:s.foot.toFixed(2),support:s.support??'air',material:s.material,tick:s.tick});
 sync();
}
function frame(t){
 if(prior)acc+=Math.min(50,t-prior);prior=t;
 while(acc>=MAX_STEP){
  const jump=held('jump')||jumpQueued;jumpQueued=false;step(s,Number(held('right'))-Number(held('left')),jump,target);acc-=MAX_STEP;
 }
 draw();requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
