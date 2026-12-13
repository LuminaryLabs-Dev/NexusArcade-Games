import {pads,top,reach,initial,latch} from './model.mjs';
const $=id=>document.getElementById(id),wall=$('wall'), labels='ABCDEFGHIJKL';
const pos=p=>[70+p.x*90,375-p.y*41.875];
let s=initial(),hand=0,selected=0;
const tiles=pads.map((p,i)=>{
 const b=document.createElement('button'),[x,y]=pos(p);
 b.type='button';b.className='pad';b.id='pad'+i;b.style.left=(x/6)+'%';b.style.top=(y/4.3)+'%';b.addEventListener('click',()=>{selected=i;draw();});wall.append(b);return b;
});
const messages={'support gave way':'The supporting pad gave way. Switch to the other hand before it bears weight again.','out of reach':'That pad is out of reach of the support. No grip spent.',occupied:'A cup is already attached there.','worn pad':'That pad needs grip before a cup can attach.','top rail':'Both cups reached the top rail.','shift ended':'Too many transfers. Restart and take a shorter route.',latched:'Cup attached. Check the support before the next reach.'};
function draw(){
 const[ax,ay]=pos(pads[s.holds[0]]),[bx,by]=pos(pads[s.holds[1]]),ux=(ax+bx)/2,uy=Math.min(410,Math.max(ay,by)+25);
 $('leftCable').setAttribute('d',`M${ax} ${ay}L${ux} ${uy}`);$('rightCable').setAttribute('d',`M${bx} ${by}L${ux} ${uy}`);
 $('body').setAttribute('cx',ux);$('body').setAttribute('cy',uy);
 const other=s.holds[1-hand],support=pads[other],done=['lost','won'].includes(s.phase);
 Object.assign(wall.dataset,{phase:s.phase,moves:s.moves,last:s.last,hand,selected,holds:s.holds.join(','),wear:s.uses.join(',')});
 for(const [i,b] of tiles.entries()){
  const cup=s.holds[0]===i?'L':s.holds[1]===i?'R':'',name=cup?cup+' cup':labels[i],t=pads[i];
  b.innerHTML=name+'<span>'+s.uses[i]+'</span>';
  b.classList.toggle('selected',i===selected);
  b.dataset.wear=s.uses[i];b.dataset.ready=String(!done&&!s.holds.includes(i)&&!!s.uses[i]&&!!s.uses[other]&&Math.hypot(t.x-support.x,t.y-support.y)<=reach);
  b.setAttribute('aria-label',`Pad ${labels[i]}, ${s.uses[i]} grip${top.includes(i)?', top rail':''}${cup?', cup '+cup:''}`);
 }
 for(let i=0;i<2;i++)$('hand'+i).setAttribute('aria-pressed',String(hand===i));
 $('latch').disabled=done;
 $('meter').textContent=`Pad ${labels[selected]} selected · Support ${labels[other]}: ${s.uses[other]} grip · ${s.moves} moves`;
 $('status').textContent=messages[s.last]??'Pick a cup, select a pad, then latch. Green pads are safe to reach.';
}
function run(id){
 if(id==='restart'){s=initial();hand=0;selected=0;}
 if(id==='hand0'||id==='hand1')hand=Number(id.at(-1));
 if(id==='next'||id==='prev')selected=(selected+pads.length+(id==='next'?1:-1))%pads.length;
 if(id==='latch')s=latch(s,hand,selected);
 draw();
}
const keys={q:'hand0',e:'hand1',ArrowLeft:'prev',ArrowRight:'next',' ':'latch',r:'restart'};
addEventListener('keydown',e=>{const id=keys[e.key.length===1?e.key.toLowerCase():e.key];if(id&&!(e.key===' '&&e.target.tagName==='BUTTON'&&e.target.id!=='latch')){e.preventDefault();if(!e.repeat)run(id);}});
for(const id of Object.values(keys))$(id).addEventListener('click',()=>run(id));draw();
