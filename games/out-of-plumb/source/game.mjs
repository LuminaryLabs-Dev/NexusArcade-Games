import {initial,step,shelf} from './model.mjs';
const $=id=>document.getElementById(id),rig=$('rig'), y=n=>254-n*(140/.74), pos=n=>76+n*424;
const keys='awdzsc',kbd=new Set(),touch=new Map();
let s=initial(),last=null,acc=0,started=false;
const why={shelf:'The crate slid onto the shelf. Delivery complete.',crossbeam:'The crate clipped the overhead beam. Lift a little less.',low:'The crate fell below the shelf. Raise both ends before tilting.',overshoot:'The shelf couldn’t catch the crate. Match the height and tilt less.', 'back-drop':'The crate slid off the back. Tip toward the shelf.', 'shift-ended':'The shift ended before the crate landed.'};
const active=k=>kbd.has(k)||[...touch.values()].includes(k);
const aligned=()=>Math.abs(s.right-shelf)<.055;
function draw(){
 Object.assign(rig.dataset,s);
 for(const [id,a] of [['deck',['y1',s.left]],['deck',['y2',s.right]],['lineL',['y2',s.left]],['lineR',['y2',s.right]]])$(id).setAttribute(a[0],y(a[1]));
 const x=Math.max(-.05,Math.min(1.1,s.x));
 $('crate').setAttribute('transform',s.phase==='won'?'translate(536 114)':`translate(${pos(x)} ${y(s.left+(s.right-s.left)*x)})`);
 $('shelf').classList.toggle('aligned',aligned());
 $('meter').textContent=aligned()?'Right end: aligned with shelf':s.right<shelf?'Right end: below shelf':'Right end: above shelf';
 $('message').textContent=why[s.result]??(aligned()?'Shelf lined up. A little left lift starts the roll.':'Hold Both Raise until the shelf turns green.');
 for(const k of keys)$(k).setAttribute('aria-pressed',String(active(k)));
}
function clear(){kbd.clear();touch.clear();}
function reset(){clear();s=initial();last=null;acc=0;started=false;draw();}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='r'){if(!e.repeat)reset();return;}if(keys.includes(k)&&k.length===1){e.preventDefault();kbd.add(k);started=true;draw();}});
addEventListener('keyup',e=>{kbd.delete(e.key.toLowerCase());draw();});
addEventListener('blur',()=>{clear();draw();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();last=null;acc=0;draw();}});
for(const k of keys){
 const b=$(k);
 b.addEventListener('pointerdown',e=>{e.preventDefault();touch.set(e.pointerId,k);b.setPointerCapture(e.pointerId);started=true;draw();});
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evt,e=>{touch.delete(e.pointerId);draw();});
}
$('restart').addEventListener('click',reset);
const command=(up,down)=>Number(active(up)||active('w'))-Number(active(down)||active('s'));
function frame(now){
 if(started&&last!==null&&!document.hidden&&['ready','running'].includes(s.phase)){
  acc+=Math.min(now-last,100);
  while(acc>=1000/30){acc-=1000/30;s=step(s,{left:command('a','z'),right:command('d','c')});}
  draw();
 }
 last=now;requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
