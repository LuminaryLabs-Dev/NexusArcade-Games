import {track,fresh,step} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene');
const colors=['#77d4ad','#eeb276','#a7c6f4'];
const px=z=>76+(z+25)*1.43,py=(i,z)=>68+i*59+z*.054+9*Math.exp(-Math.pow((z-track.bends[i])/18,2));
$('tracks').innerHTML=track.bends.map((b,i)=>{
 const x=px(b),y=py(i,b),ex=px(track.finish),ey=py(i,track.finish);
 const path=Array.from({length:179},(_,j)=>{const z=j*2-26;return (j?'L':'M')+px(z).toFixed(1)+' '+py(i,z).toFixed(1)}).join('');
 return '<g><path d="'+path+'" fill="none" stroke="#402e25" stroke-width="35"/><path d="'+path+'" fill="none" stroke="#997354" stroke-width="27"/><path d="'+path+'" fill="none" stroke="#f1cf95" stroke-width="1" stroke-dasharray="7 8"/><rect x="'+(x-7)+'" y="'+(y-13)+'" width="14" height="26" fill="url(#stripe)" stroke="#f5c277"/><text x="'+x+'" y="'+(y-18)+'" text-anchor="middle" font-family="system-ui" font-size="15" fill="#ffe9b7">Bend '+(i+1)+'</text><path d="M'+ex+' '+(ey-15)+'v31" stroke="#f4e8ca" stroke-width="3" stroke-dasharray="3 3"/></g>';
}).join('');
$('riders').innerHTML=colors.map((c,i)=>'<g id="rider'+i+'"><ellipse class="collar" rx="22" ry="16" cy="-2" fill="#222a29" stroke="#ffcf75" stroke-width="3"/><circle cx="-10" cy="5" r="5" fill="#1c2323" stroke="#efe1b7"/><circle cx="10" cy="5" r="5" fill="#1c2323" stroke="#efe1b7"/><path d="M-12 3H9l-3-13h7" fill="none" stroke="'+c+'" stroke-width="4"/><circle cx="-2" cy="-8" r="6" fill="'+c+'" stroke="#21332e"/><text x="-2" y="-5" text-anchor="middle" font-family="system-ui" font-size="8" font-weight="bold" fill="#1c2b2b">'+(i+1)+'</text></g>').join('');
$('speeds').innerHTML=colors.map((_,i)=>'<div class="meter" id="meter'+i+'"></div>').join('');
let s=fresh(),selected=0,armed=false,last=null,acc=0;
const held=new Set(),pointers=new Map();
const active=a=>held.has(a)||[...pointers.values()].includes(a);
const picks=colors.map((_,i)=>{
 const b=document.createElement('button');b.id='select'+i;b.textContent='Rider '+(i+1);b.onclick=()=>select(i);$('select').append(b);return b;
});
function select(i){selected=i;draw();}
function draw(){
 for(let i=0;i<3;i++){
  const r=$('rider'+i),m=$('meter'+i),v=s.v[i],x=s.x[i],left=track.bends[i]-x;
  r.setAttribute('transform','translate('+px(x).toFixed(2)+' '+py(i,x).toFixed(2)+')');
  r.querySelector('.collar').style.display=s.holder===i?'':'none';
  m.dataset.holder=s.holder===i;m.dataset.danger=left>=0&&left<24&&v>track.limits[i];
  m.innerHTML='<b>Rider '+(i+1)+(s.holder===i?' · Brake':'')+'</b>'+(x>=track.finish?'Finished':left<0?'Bend clear':v.toFixed(2)+' / '+track.limits[i].toFixed(2)+(left<24?' · Bend near':''));
  picks[i].setAttribute('aria-pressed',i===selected);
 }
 $('start').disabled=armed||s.phase!=='ready';
 for(const a of ['push','brake'])$(a).classList.toggle('held',active(a));
 const message=s.phase==='won'?'All three scooters finished.':s.phase==='lost'?(s.failed===null?'Time ran out.':'Rider '+(s.failed+1)+' entered the bend too fast.')+' Restart to retry.':s.phase==='ready'?'Ready. Start when you are set.':'Brake on Rider '+(s.holder+1)+' · '+s.transfers+(s.transfers===1?' transfer':' transfers');
 if($('status').textContent!==message)$('status').textContent=message;
 Object.assign(scene.dataset,{ready:true,tick:s.tick,phase:s.phase,holder:s.holder,transfers:s.transfers,failed:s.failed??'',pos:s.x.join(','),speed:s.v.join(','),selected,push:active('push'),brake:active('brake')});
}
function start(){if(s.phase==='ready'){armed=true;acc=0;last=null;draw();}}
function clear(){held.clear();pointers.clear();}
function reset(){clear();armed=false;selected=0;s=fresh();acc=0;last=null;draw();}
$('start').onclick=start;$('restart').onclick=reset;
const keys={ArrowRight:'push',Space:'brake'};
document.addEventListener('keydown',e=>{
 if(e.key.toLowerCase()==='r'){if(!e.repeat)reset();return;}
 if(e.code==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();start();return;}
 if(/^[1-3]$/.test(e.key)){select(Number(e.key)-1);return;}
 const a=keys[e.code];if(a){e.preventDefault();held.add(a);draw();}
});
document.addEventListener('keyup',e=>{const a=keys[e.code];if(a){held.delete(a);draw();}});
for(const a of ['push','brake']){
 const b=$(a);
 b.addEventListener('pointerdown',e=>{e.preventDefault();pointers.set(e.pointerId,a);b.setPointerCapture(e.pointerId);draw();});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>{pointers.delete(e.pointerId);draw();});
}
addEventListener('blur',()=>{clear();draw()});
document.addEventListener('visibilitychange',()=>{last=null;acc=0;if(document.hidden)clear();draw();});
function frame(t){
 if(last!==null&&armed)acc+=Math.min(100,t-last);last=t;
 const before=s;
 while(acc>=50&&armed){acc-=50;s=step(s,{start:true,push:active('push')?selected:-1,brake:active('brake')});if(s.phase==='lost'||s.phase==='won')armed=false;}
 if(s!==before)draw();requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
