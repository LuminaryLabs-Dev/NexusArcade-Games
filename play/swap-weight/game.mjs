import{parcels,limit,fresh,touching,tryAction,outcome}from'./model.mjs';
const $=id=>document.getElementById(id),grid=$('grid'),status=$('status');
let s=fresh(),chosen=null,history=[],msg='',tone='';
const paths=['M6 6H34V34H6Z','M20 5a15 15 0 1 1-.01 0Z','M11 5H29L37 20L29 35H11L3 20Z'],colors=['#ebb481','#9ce3d2','#cbb9f1'];
function parcel(i,m){return '<svg class="shape" viewBox="0 0 40 40" aria-hidden="true"><path d="'+paths[i]+'" fill="'+colors[i]+'" stroke="#f8eddd"/><text x="20" y="26" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="18" fill="#242333">'+m+'</text></svg>';}
function make(root,key,i,fn){const b=document.createElement('button');b.type='button';b.dataset[key]=i;b.addEventListener('click',fn);root.append(b);return b;}
const cells=Array.from({length:8},(_,i)=>make(grid,'tile',i,()=>{
 const n=s.boxes.findIndex(b=>b.tile===i);
 if(n>=0){chosen=n;note();}else if(chosen!==null){act('move',i);}
}));
const docks=parcels.map((p,i)=>make($('rack'),'dock',i,()=>chosen===i?act('ship',0):note('Select the '+p.name.toLowerCase()+' parcel first.','bad')));
const swaps=parcels.map((p,i)=>{const b=make($('actions'),'swap',i,()=>act('swap',i));b.textContent='Swap with '+p.name;return b;});
function note(value='',flag=''){msg=value;tone=flag;draw();}
function act(kind,j){
 if(chosen===null)return;
 const i=chosen,p=parcels[i],r=tryAction(s,i,kind,j);
 if(!r.state){
  const reasons={blocked:'Slide to an empty tile that shares an edge.',wrongDock:'Move '+p.name+' to its marked loading tile first.',wrongMass:p.name+' needs weight '+p.rated+' at this dock. It weighs '+s.boxes[i].mass+'.'};
  note(reasons[r.status]??'This move is unavailable.','bad');return;
 }
 history.push([s,chosen]);s=r.state;
 if(kind==='ship'){chosen=null;note(p.name+' dispatched.','good');}
 else if(kind==='swap')note(p.name+' now weighs '+s.boxes[i].mass+'; '+parcels[j].name+' weighs '+s.boxes[j].mass+'.','good');
 else note();
}
function undo(){if(history.length){[s,chosen]=history.pop();note('Move undone.');}}
function reset(){s=fresh();chosen=null;history=[];note();}
$('undo').onclick=undo;$('restart').onclick=reset;
window.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;switch(e.key.toLowerCase()){case'u':e.preventDefault();undo();break;case'r':e.preventDefault();reset();break;}});
function draw(){
 const state=outcome(s),go=state==='playing',active=s.boxes[chosen],sent=s.boxes.filter(b=>b.tile===null).length;
 for(const [i,b]of cells.entries()){
  const k=s.boxes.findIndex(q=>q.tile===i),gate=parcels.find(p=>p.gate===i), mass=s.boxes[k]?.mass;
  b.className='tile';b.disabled=!go;b.setAttribute('aria-pressed',String(k===chosen));b.toggleAttribute('data-reach',!!(active&&k<0&&touching(active.tile,i)));
  b.setAttribute('aria-label',(k<0?'Tile '+(i+1):parcels[k].name+' parcel, weight '+mass)+(gate?', '+gate.name+' dock':''));
  b.innerHTML=(k<0?'':parcel(k,mass))+(gate?'<span class="gate">'+gate.name.toUpperCase()+' DOCK</span>':'');
 }
 for(const [i,d]of docks.entries()){
  const p=parcels[i],shipped=s.boxes[i].tile===null;
  d.innerHTML='<strong>'+p.name+'</strong><small>'+(shipped?'✓ SENT':(p.rated===3?'ROLLER':'LIFT')+' · WT '+p.rated)+'</small>';d.setAttribute('aria-label','Dispatch '+p.name+', dock weight '+p.rated);d.disabled=shipped||!go;
  swaps[i].hidden=!go||!active||chosen===i||!touching(active.tile,s.boxes[i].tile);
 }
 $('undo').disabled=!history.length;$('count').textContent=(limit-s.moves)+' MOVES LEFT · '+sent+'/3 SENT';
 status.textContent=state==='won'?'All three dispatched in '+s.moves+' moves.':state==='out'?'Out of moves. Undo a step or restart.':msg||(active?parcels[chosen].name+' weighs '+active.mass+'. Move, swap or dispatch.':'Choose a parcel to start.');
 status.dataset.tone=state==='won'?'good':state==='out'?'bad':tone;
 Object.assign(grid.dataset,{ready:'true',state,moves:s.moves,sent,weights:s.boxes.map(b=>b.mass).join(','),positions:s.boxes.map(b=>b.tile??'sent').join(',')});
}
draw();
