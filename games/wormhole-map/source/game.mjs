import {leaves,marksAt,count,onGrid,create,adjust,undo,check} from './model.mjs';
const $=id=>document.getElementById(id), svg=$('scene'), NS=svg.namespaceURI;
const pitch=50,x0=100,y0=78;
const paper=[
 'M-23 -19 L3 -24 22 -19 46 -23 68 -16 92 -23 126 -18 119 2 125 17 103 24 84 20 73 31 52 27 38 34 24 30 20 65 -10 71 -24 62 -20 38 -25 21 -19 8Z',
 'M-24 -21 L9 -25 27 -20 52 -25 74 -21 71 3 76 24 70 44 76 61 70 83 77 104 69 124 42 120 22 127 -8 120 -25 124 -20 100 -25 79 -20 61 -27 39 -18 21 -25 2Z'
];
const ink=['M-22 22Q12 38 23 18T66 6Q96 -8 124 4M-21 27Q12 43 23 23T66 11Q96 -3 124 9M-3 57l18 -4 1 -21 37 -18 45 -3','M-23 56Q8 73 29 46T73 26M-22 60Q8 77 29 50T73 30M5 -20l9 38 29 15 -8 49 21 41'];
let s=create(),drag,preview;
function add(parent,type,attrs){const n=document.createElementNS(NS,type);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);}
const hole=(x,y,i)=>`M${x-8} ${y-3}l3 -5 5 -1 6 3 3 5 -3 6 -6 3 -6 -3z`;
function loadLeaf(){
 const l=leaves[s.index];
 for(const id of ['paper','paperShadow','paperGrain'])$(id).setAttribute('d',paper[s.index]);
 $('leafInk').setAttribute('d',ink[s.index]);
 for(const id of ['cutouts','rims','references','stains'])$(id).replaceChildren();
 l.marks.forEach((m,i)=>{
  const x=m.x*pitch,y=m.y*pitch;
  if(m.kind==='hole')for(const id of ['cutouts','rims'])add($(id),'path',{d:hole(x,y,i)});
  else add($('stains'),'path',{d:`M${x-8} ${y+5}q-3 -11 6 -12t10 6q-1 7 -9 6z`,fill:'#8c482a'});
 });
 for(const p of marksAt(l,l.target)){
  const x=x0+p.x*pitch,y=y0+p.y*pitch;
  if(p.kind==='hole'){
   add($('references'),'circle',{cx:x,cy:y,r:12});
   add($('references'),'path',{d:`M${x-18} ${y}h4m28 0h4M${x} ${y-18}v4m0 28v4`});
  }else add($('references'),'path',{d:`M${x} ${y-14}l14 14 -14 14 -14 -14zM${x-17} ${y+17}l4 -4`,'stroke-dasharray':'2 2'});
 }
 $('specimen').textContent=l.name.toUpperCase();
 $('caption').textContent=s.index?'Match the three wormholes and the rust stain. The diamond marks the stain.':'Slide and turn the torn leaf. Line up its holes with the marked rings on the glass.';
}
function render(message){
 const p=preview??s.pose;
 $('leaf').setAttribute('transform',`translate(${x0+p.x*pitch} ${y0+p.y*pitch}) rotate(${p.r*90})`);
 $('reveal').setAttribute('visibility',s.done?'visible':'hidden');
 svg.dataset.pose=[s.pose.x,s.pose.y,s.pose.r].join(',');svg.dataset.locked=s.locked;svg.dataset.complete=s.done;
 $('progress').textContent=`${s.locked} / ${leaves.length} leaves registered`;
 for(const id of ['left','up','down','right','turnleft','turnright','check'])$(id).disabled=s.done;
 $('undo').disabled=s.done||!s.history.length;
 if(message)$('status').textContent=message;
}
const feedback=(p=s.pose)=>`${count(leaves[s.index],p)} of ${leaves[s.index].marks.length} clues align.`;
function move(dx,dy,dr){if(!drag&&!s.done)render(adjust(s,dx,dy,dr)?feedback():'That move would take a clue off the glass.');}
function rollBack(){if(!drag&&!s.done&&undo(s))render(feedback());}
function lock(){
 if(drag||s.done)return;
 const result=check(s);
 if(result.kind==='miss')return render(`${result.matched} of ${result.total} clues align. Leaf not locked.`);
 if(result.kind==='locked'){loadLeaf();return render('Canal survey locked. Place the boundary register.');}
 render('Both leaves locked. You found the old canal crossing.');
}
function restart(){
 drag=null;preview=null;delete svg.dataset.dragging;
 s=create();loadLeaf();render('A fresh map is on the table.');
}
const actions={
 left:()=>move(-1,0,0),up:()=>move(0,-1,0),down:()=>move(0,1,0),right:()=>move(1,0,0),
 turnleft:()=>move(0,0,-1),turnright:()=>move(0,0,1),undo:rollBack,check:lock,retry:restart
};
const keys={ArrowLeft:'left',ArrowUp:'up',ArrowDown:'down',ArrowRight:'right',q:'turnleft',e:'turnright',z:'undo',Enter:'check',r:'retry'};
for(const [id,fn] of Object.entries(actions))$(id).addEventListener('click',fn);
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||e.key==='Enter'&&e.target.matches?.('button,a'))return;
 const name=keys[e.key]??keys[e.key.toLowerCase()];
 if(name){e.preventDefault();if(!e.repeat||name==='left'||name==='right'||name==='up'||name==='down')actions[name]();}
});
const local=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
$('leaf').addEventListener('pointerdown',e=>{
 if(s.done||drag||e.button!==0)return;
 e.preventDefault();svg.focus({preventScroll:true});
 drag={origin:local(e),pose:{...s.pose},id:e.pointerId};svg.dataset.dragging='true';svg.setPointerCapture(e.pointerId);
});
svg.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const c=local(e),{origin,pose}=drag;
 const p={x:pose.x+Math.round((c.x-origin.x)/pitch),y:pose.y+Math.round((c.y-origin.y)/pitch),r:pose.r};
 if(onGrid(leaves[s.index],p)){preview=p;render();}
});
function endDrag(e,apply){
 if(!drag||e.pointerId!==drag.id)return;
 const next=preview;drag=null;preview=null;delete svg.dataset.dragging;
 if(apply&&next)adjust(s,next.x-s.pose.x,next.y-s.pose.y,0);
 render(feedback());
}
svg.addEventListener('pointerup',e=>endDrag(e,true));
svg.addEventListener('pointercancel',e=>endDrag(e,false));
svg.addEventListener('lostpointercapture',e=>endDrag(e,false));
loadLeaf();render('Find the orientation that matches all three holes.');svg.dataset.ready='true';
