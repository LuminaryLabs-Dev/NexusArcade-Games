import {advance,fresh,routes,width,budget} from './model.mjs';
const $=id=>document.getElementById(id), board=$('board'), ns=board.namespaceURI;
const colors=['#ffbc71','#8ce7d4'];
const point=p=>[77+74*p.x,45+63*p.y];
const terminal=()=>!['running','ready'].includes(state.status);
const keys={ArrowLeft:-1,ArrowRight:1,' ':0};
let state=fresh(), look=0;
function el(parent,kind,attrs={},content){
 const n=document.createElementNS(ns,kind);
 for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
 if(content!==undefined)n.textContent=content;
 parent.append(n);return n;
}
function drawTrack(){
 const g=$('track');
 for(let x=0;x<7;x++){
  const tx=point({x,y:0})[0];
  el($('ticks'),'path',{d:`M${tx} 69v205`,stroke:'#96b6a9','stroke-opacity':.22,'stroke-dasharray':'2 5'});
  el($('ticks'),'text',{x:tx,y:275,'text-anchor':'middle',fill:'#a9beb1','font-family':'monospace','font-size':10},x+1);
 }
 for(const [i,route] of routes.entries()){
  const points=route.map(p=>point(p).join(',')).join(' ');
  for(const [stroke,weight] of [['#132222',20],[colors[i],11],['#2c3533',6]])el(g,'polyline',{points,stroke,'stroke-width':weight,'stroke-linejoin':'round','stroke-linecap':'round',fill:'none'});
  for(const p of route){const [x,y]=point(p);el(g,'circle',{cx:x,cy:y,r:4,fill:colors[i],opacity:.68});}
  const [x,y]=point(route.at(-1));
  el(g,'rect',{x:x-19,y:y-20,width:38,height:40,rx:5,fill:'#192927',stroke:colors[i],'stroke-width':2});
  el(g,'text',{x,y:y+4,fill:colors[i],'text-anchor':'middle','font-family':'monospace','font-size':11},i?'B':'A');
 }
 const [x,y]=point(routes[0][3]);
 el(g,'path',{d:`M${x} ${y-18}l19 18 -19 18 -19 -18z`,fill:'#756446',stroke:'#e8bc76','stroke-width':1.5});
 el(g,'path',{d:`M${x-7} ${y}h14m-7 -7v14`,stroke:'#e8bc76'});
}
function drawPiece(parent,i,pos,ghost=false){
 const [x,y]=point(routes[i][pos]), col=colors[i], g=el(parent,'g',{transform:`translate(${x} ${y})`,class:ghost?'ghost':'piece','data-piece':i});
 if(ghost){
  el(g,'circle',{r:15,fill:'none',stroke:col,'stroke-dasharray':'3 4','stroke-width':2.5});
  return;
 }
 el(g,'ellipse',{cy:9,rx:18,ry:11,fill:'#0e1614',opacity:.6});
 if(i===0){
  el(g,'path',{d:'M-17 -8h23l11 8-11 8h-23z',stroke:'#522f24',fill:col,'stroke-width':2});
  el(g,'path',{d:'M-10 -5v10m5 -10v10',stroke:'#915333','stroke-width':2});
 }else{
  el(g,'path',{d:'M17 -8h-23l-11 8 11 8h23z',stroke:'#215a51',fill:col,'stroke-width':2});
  el(g,'circle',{r:4,fill:'#23564d'});
 }
 el(g,'text',{x:0,y:-14,fill:col,'text-anchor':'middle','font-family':'monospace','font-size':12,'font-weight':700},i?'B':'A');
}
function render(message){
 const candidate=advance(state,look);
 const frameX=point({x:state.frame,y:0})[0]-36, frameWidth=74*(width-1)+72;
 const pg=$('predictions'), g=$('pieces'), spring=$('spring');
 pg.replaceChildren();g.replaceChildren();spring.replaceChildren();
 for(const id of ['frameLight','frameOutline']){
  $(id).setAttribute('x',frameX);$(id).setAttribute('width',frameWidth);
 }
 $('frameOutline').setAttribute('stroke',state.status==='collision'?'#ff8f6d':'url(#brass)');
 let previewMoves=[];
 if(candidate){
  if(candidate.frame!==state.frame){
   const x=point({x:candidate.frame,y:0})[0]-36;
   el(pg,'rect',{x,y:70,width:frameWidth,height:207,rx:6,fill:'none',stroke:'#ffe1a8','stroke-dasharray':'4 6','stroke-opacity':.65});
  }
  candidate.pos.forEach((p,i)=>{
   if(p===state.pos[i])return;
   const [x,y]=point(routes[i][state.pos[i]]),[tx,ty]=point(routes[i][p]);
   el(pg,'line',{x1:x,y1:y,x2:tx,y2:ty,stroke:colors[i],opacity:.85,'stroke-width':2,'stroke-dasharray':'4 3'});
   drawPiece(pg,i,p,true);previewMoves.push(i?'B':'A');
  });
 }
 state.pos.forEach((p,i)=>drawPiece(g,i,p));
 if(state.status==='collision'){
  const [x,y]=point(routes[0][state.pos[0]]);
  el(g,'circle',{cx:x,cy:y,r:25,fill:'none',stroke:'#ff987d','stroke-width':3});
  el(g,'path',{d:`M${x-30} ${y}h-7m67 0h7M${x} ${y-30}v-7m0 67v7`,stroke:'#ff987d','stroke-width':2});
 }
 for(let i=0;i<budget;i++){el(spring,'rect',{x:224+i*12,y:50,width:8,height:5,rx:1,fill:i<budget-state.beat?'#ffd584':'#412e22'});}
 $('counter').textContent=`SPRING ${budget-state.beat} / ${budget}`;
 board.dataset.pos=state.pos.join(',');board.dataset.frame=state.frame;board.dataset.beat=state.beat;board.dataset.state=state.status;
 for(const node of document.querySelectorAll('[data-delta]')){
  const available=!!advance(state,Number(node.dataset.delta));
  if(node.tagName==='BUTTON')node.disabled=!available;else node.setAttribute('aria-disabled',String(!available));
 }
 const status=$('status');status.dataset.state=state.status;
 status.textContent=message ?? (
  terminal() ? ({won:'Both trains docked. You timed the crossing.',collision:'Collision at the crossing. Restart and hold one train back.',unwound:'The spring ran out. Restart to try a different sequence.'})[state.status] :
  !candidate ? 'The frame is at the end of the rail.' :
  candidate.status==='collision' ? 'Preview: both trains would collide on this beat.' :
  previewMoves.length===0 ? 'Preview: both trains stay put.' : `Preview: ${previewMoves.join(' and ')} ${previewMoves.length===2?'move together':'moves'}.`);
}
function step(delta){
 const next=advance(state,delta);if(!next)return;
 const previous=state;
 state=next;look=0;render();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  for(const n of $('pieces').querySelectorAll('.piece')){
   const i=Number(n.dataset.piece);
   if(previous.pos[i]===state.pos[i])continue;
   const [x,y]=point(routes[i][previous.pos[i]]),[nx,ny]=point(routes[i][state.pos[i]]);
   n.animate([{transform:`translate(${x}px,${y}px)`},{transform:`translate(${nx}px,${ny}px)`}],{duration:165,easing:'cubic-bezier(.2,.68,.34,1)'});
  }
 }
}
function retry(){state=fresh();look=0;render('Fresh spring. Dashed pieces preview the next beat.');}
for(const n of document.querySelectorAll('[data-delta]')){
 const d=Number(n.dataset.delta);
 n.addEventListener('click',()=>step(d));
 for(const type of ['pointerenter','focus'])n.addEventListener(type,()=>{look=d;render();});
 for(const type of ['pointerleave','blur'])n.addEventListener(type,()=>{look=0;render();});
}
$('retry').addEventListener('click',retry);
addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key.toLowerCase()==='r'){e.preventDefault();retry();}
 else if(Object.hasOwn(keys,e.key)&&!(e.key===' '&&e.target.matches?.('a,button'))){e.preventDefault();step(keys[e.key]);}
});
drawTrack();retry();board.dataset.ready='true';
