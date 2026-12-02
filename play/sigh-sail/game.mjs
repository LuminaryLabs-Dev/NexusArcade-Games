import {fresh,step,gates,maxTicks} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene'),dt=85;
const names=['left','center','right'],px=x=>238+x*2.51, py=z=>278-z*.95;
let s=fresh(),armed=false,pocket=1,last=null,acc=0,key=false,pointer=null;
const inflate=()=>key||pointer!==null;
function draw(){
 const ready=armed&&(s.phase==='ready'||s.phase==='sailing'), x=px(s.x), grade=Math.abs(s.roll), roll=Math.round(grade/.77*100);
 $('ripples-layer').setAttribute('transform',`translate(0 ${s.z*.95%37})`);
 $('boat').setAttribute('transform',`translate(${x} 278) rotate(${s.roll*35})`);
 $('boat').style.opacity=s.last==='capsize'?'.43':'1';
 $('wake').setAttribute('d',`M${x-10} 286q${-s.vx*5-12} 14 ${-s.vx*8-19} ${13+s.vz*8}m${s.vx*8+38} ${-13-s.vz*8}q${-s.vx*5+12} 14 ${-s.vx*8+19} ${13+s.vz*8}`);
 $('gates').innerHTML=gates.map((g,i)=>{
  const y=py(g.z-s.z),l=px(g.x-g.w),r=px(g.x+g.w);
  if(y<0||y>355)return '';
  if(i===2)return `<ellipse cx="${px(g.x)}" cy="${y}" rx="${g.w*2.51}" ry="16" fill="#e9deab" opacity=".72"/><text x="238" y="${y-22}">Moon landing</text>`;
  const reeds=[...Array(16)].map((_,j)=>[37+j*25,j%4]).filter(([x])=>x<l-5||x>r+5).map(([x,j])=>`<path d="M${x} 4q-4-9 ${j-3} ${-20-j*3}m4 23q2-9 6-15" fill="none" stroke="#9aad98" stroke-width="2.5"/>`).join('');
  return `<g transform="translate(0 ${y})" opacity="${i<s.passed?.46:1}"><path d="M26 0H${l}m${r-l} 0H451" fill="none" stroke="#5d817c" stroke-width="7"/>${reeds}<path d="M${l} 0H${r}" stroke="#efdaa1" stroke-width="3" stroke-dasharray="5 4"/><text x="${px(g.x)}" y="-15">Gate ${i+1}</text></g>`;
 }).join('');
 $('folds').innerHTML=s.air.map((n,i)=>`<g transform="translate(${494+61*i} 236)"><path d="M-23 18-19 ${-9-n*26} 0 ${-23-n*21} 19 ${-9-n*26} 23 18Z" fill="${i===pocket?'#dfbf84':'#647a8a'}" stroke="#f4e5b8" stroke-width="${i===pocket?3:1.5}"/><text y="42">${['L','C','R'][i]}</text></g>`).join('');
 $('roll').textContent='Tilt '+roll+'%';
 $('roll').style.fill=roll>=72?'#ffb288':'';
 let status=s.phase==='won'?'Moored in the moonlight.':s.phase==='lost'?{capsize:'The side fold tipped the boat.',bank:'The boat crossed the pond edge.',reeds:'The boat caught on the reeds.',reflection:'The boat missed the reflection.',dawn:'Dawn arrived before the boat landed.'}[s.last]:!armed?'Launch the boat to start.':grade>=.55?'Release or switch folds. The boat is tipping.':s.last==='gate'?'Gate cleared. Line up the next opening.':'Inflate a fold and steer for the next opening.';
 if($('status').textContent!==status)$('status').textContent=status;
 $('readout').textContent=`${s.passed}/3 marks · ${names[pocket]} fold · tilt ${roll}% · ${Math.ceil(Math.max(0,maxTicks-s.tick)*dt/1000)} s`;
 $('start').disabled=armed||s.phase!=='ready';$('inflate').disabled=!ready;$('inflate').classList.toggle('held',inflate());
 for(let i=0;i<3;i++){$(names[i]).setAttribute('aria-pressed',i===pocket);$(names[i]).disabled=s.phase==='won'||s.phase==='lost';}
 Object.assign(scene.dataset,{phase:s.phase,tick:s.tick,x:s.x,z:s.z,roll:s.roll,air:s.air.join(','),passed:s.passed,pocket,last:s.last,inflate:inflate()});
}
function start(){if(!armed&&s.phase==='ready'){armed=true;acc=0;last=null;draw();}}
function clear(){key=false;pointer=null;}
function reset(){s=fresh();armed=false;last=null;acc=0;pocket=1;clear();draw();}
function choose(i){if(s.phase==='won'||s.phase==='lost')return;pocket=i;draw();}
$('start').onclick=start;$('restart').onclick=reset;
for(let i=0;i<3;i++)$(names[i]).onclick=()=>choose(i);
const pad=$('inflate');
pad.addEventListener('pointerdown',e=>{e.preventDefault();if(armed&&pointer===null){pointer=e.pointerId;pad.setPointerCapture(pointer);draw();}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(event,e=>{if(pointer===e.pointerId){pointer=null;draw();}});
document.addEventListener('keydown',e=>{
 const i={Digit1:0,Digit2:1,Digit3:2}[e.code];
 if(i!==undefined){e.preventDefault();if(!e.repeat)choose(i);}
 else if(e.code==='Space'&&armed){e.preventDefault();key=true;draw();}
 else if(e.code==='Enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();start();}
 else if(e.code==='KeyR'&&!e.repeat)reset();
});
document.addEventListener('keyup',e=>{if(e.code==='Space'){key=false;draw();}});
addEventListener('blur',()=>{clear();draw();});
document.addEventListener('visibilitychange',()=>{last=null;acc=0;if(document.hidden)clear();draw();});
function frame(t){
 if(last!==null&&armed&&!document.hidden)acc+=Math.min(100,t-last);last=t;const before=s;
 while(acc>=dt&&armed){
  acc-=dt;s=step(s,{start:true,inflate:inflate(),pocket});
  if(s.phase==='lost'||s.phase==='won'){armed=false;clear();}
 }
 if(before!==s)draw();requestAnimationFrame(frame);
}
draw();requestAnimationFrame(frame);
