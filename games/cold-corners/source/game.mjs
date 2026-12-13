import {cold,orders,fresh,heatChange,advance} from './model.mjs';
const $=id=>document.getElementById(id), shelves=$('shelves'), cards=[], status=$('status');
let s=fresh(), selected=null, history=[], message='';
const inks=['#ecb078','#e1dcc1','#a4d590'];
const signs=n=>n>0?'+'+n:n<0?'−'+Math.abs(n):'0';
function art(i){return '<svg class="spot" viewBox="0 0 60 40" aria-hidden="true"><path d="M5 10l25-7 25 7v23H5Z" fill="'+inks[i]+'" stroke="#f2dcb9"/><path d="M5 15h50M5 27h50M16 11v20m28-20v20" stroke="#4d4540" stroke-width="2" opacity=".65"/><path d="M26 19h8v6h-8Z" fill="#453d34"/></svg>';}
for(let i=0;i<6;i++){
 const b=document.createElement('button');b.className='slot';b.dataset.slot=i;b.addEventListener('click',()=>{
  const k=s.crates.findIndex(c=>c.at===i);
  if(k>=0){selected=k;message='';draw();}
  else if(selected!==null)act(selected,i);
 });
 shelves.append(b);cards.push(b);
}
function act(i=null,to=null){
 const prior=s, n=advance(s,i,to);
 if(!n){if(s.phase==='playing'){message='Slides must go to an empty shelf sharing an edge.';draw();}return;}
 history.push([s,selected]);s=n;selected=null;
 const sent=s.crates.findIndex((c,i)=>c.at===null&&prior.crates[i].at!==null);
 message=sent>=0?orders[sent].name+' shipped fresh.':'';
 draw();
}
function undo(){if(history.length){[s,selected]=history.pop();message='Last turn undone.';draw();}}
function rewind(){s=fresh();selected=null;history=[];message='';draw();}
$('wait').onclick=()=>act();$('undo').onclick=undo;$('restart').onclick=rewind;
window.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;if(e.code==='KeyU'){e.preventDefault();undo();}if(e.code==='KeyR'){e.preventDefault();rewind();}});
function draw(){
 const running=s.phase==='playing',next=cold[s.turn],tent=running?advance(s):null;
 for(const [i,b]of cards.entries()){
  const k=s.crates.findIndex(c=>c.at===i),c=s.crates[k], dest=running&&k<0&&selected!==null?advance(s,selected,i):null;
  const name=orders[k]?.name??'Empty',change=running?heatChange(i,next):null;
  const forecast=!running?'':dest?'Slide → '+dest.crates[selected].heat+' heat':c?'Wait → '+tent.crates[k].heat+' heat':(change===-2?'❄ Cold ':change===0?'Near ':'Warm ')+signs(change);
  b.innerHTML=(c?art(k):'')+'<strong>'+name+'</strong>'+(c?'<span class="heat">Heat '+c.heat+'</span>':'')+'<span class="forecast">'+forecast+'</span>';
  b.toggleAttribute('data-cold',running&&next===i);b.toggleAttribute('data-reach',dest!==null);
  b.setAttribute('aria-pressed',String(k===selected));b.setAttribute('aria-label','Shelf '+(i+1)+', '+name+(c?', heat '+c.heat:'')+(forecast?', '+forecast:''));b.disabled=!running;
 }
 $('step').textContent=s.turn+'/12 TURNS';$('next').textContent=running?'NEXT COLD: SHELF '+(next+1):'SHIFT ENDED';
 $('orders').innerHTML=orders.map(({name,due},i)=>'<div>'+name+'<span>'+(s.crates[i].at===null?'✓ SENT':s.miss===i?'TOO WARM':'PICKUP '+due)+'</span></div>').join('');
 $('undo').disabled=!history.length;$('wait').disabled=!running;
 status.textContent=s.phase==='won'?'All three pickups shipped fresh.':s.phase==='lost'?orders[s.miss].name+' was too warm at pickup. Undo or restart.':message||(selected===null?'Slide a crate or wait for the next cold pocket.':'Preview the heat on each reachable shelf before moving.');
 status.dataset.phase=s.phase;
 Object.assign(shelves.dataset,{ready:'true',turn:s.turn,state:s.phase,heats:s.crates.map(c=>c.heat).join(','),sent:s.crates.filter(c=>c.at===null).length});
}
draw();
