import {fresh,advance,boards} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene');
const pos=[[72,237],[194,237],[345,165],[502,165]];
$('carts').innerHTML=[0,1].map((i)=>'<g id="wagon'+i+'"><rect class="focus" x="-22" y="-32" width="44" height="34" rx="8" fill="none" stroke="#ffe6a0" stroke-width="3"/><rect x="-16" y="-29" width="31" height="21" rx="3" fill="'+['#e68c6d','#92c8c4'][i]+'" stroke="#363f36" stroke-width="2"/><path d="M-20-8H19" stroke="#303c37" stroke-width="4"/><circle cx="-10" cy="-4" r="4" fill="#273632"/><circle cx="10" cy="-4" r="4" fill="#273632"/><text x="0" y="-14" text-anchor="middle" font-family="system-ui" font-weight="bold" font-size="12" fill="#283634">'+(i+1)+'</text></g>').join('');
let s=fresh(),cart=0,note='';
const names=['dock','hinge','deck','shed'];
function draw(){
 const b=boards[s.board],complete=s.phase==='clear'&&s.board===boards.length-1;
 $('panel').setAttribute('d',s.panel==='roof'?'M252 166L142 166':'M252 166L174 238');
 $('rain').style.display=b.rain.includes(s.beat)?'':'none';
 for(let i=0;i<2;i++){
  const [x,y]=pos[s.at[i]], wagon=$('wagon'+i);
  wagon.setAttribute('transform','translate('+(x+(s.at[i]===3?(i?22:-22):0))+' '+y+')');
  wagon.querySelector('.focus').style.display=cart===i?'':'none';$('cart'+i).setAttribute('aria-pressed',cart===i);
 }
 const nextRain=b.rain.includes(s.beat+1);
 const description=s.phase==='wet'?'Cart '+s.wet.map(n=>n+1).join(' and ')+' got wet. Restart to retry.':s.phase==='late'?'The yard closed before both carts were in the shed.':complete?'Both yards cleared. All supplies stayed dry.':s.phase==='clear'?'First yard clear. Try the second forecast.':'Yard '+(s.board+1)+' / 2 · '+s.panel.toUpperCase()+' · next beat '+(nextRain?'RAIN':'dry');
 $('status').textContent=note||description;
 $('forecast').innerHTML=Array.from({length:Math.max(0,Math.min(6,b.cap-s.beat))},(_,i)=>{
  const beat=s.beat+i+1;return '<li class="'+(i===0?'now':'')+'">'+beat+' '+(b.rain.includes(beat)?'Rain':'Dry')+'</li>';
 }).join('');
 const preview=action=>{
  const n=advance(s,action,cart);
  return !n?'blocked':n.wet.length?'cart '+n.wet.map(i=>i+1).join(' and ')+' gets wet':n.phase==='late'?'yard closes':action==='roll'?names[n.at[cart]]:action==='flip'?n.panel:'dry';
 };
 $('preview').textContent=s.phase==='ready'?'Cart '+(cart+1)+' at '+names[s.at[cart]]+' · Roll: '+preview('roll')+' · Flip: '+preview('flip')+' · Wait: '+preview('wait'):'';
 const busy=s.phase!=='ready';
 for(const id of ['roll','flip','wait','cart0','cart1'])$(id).disabled=busy;
 $('next').hidden=s.phase!=='clear'||complete;
 Object.assign(scene.dataset,{ready:true,phase:complete?'won':s.phase,board:s.board,beat:s.beat,panel:s.panel,at:s.at.join(','),wet:s.wet.join(','),cart});
}
function act(action){
 if(s.phase!=='ready')return;
 const n=advance(s,action,cart);
 if(n){s=n;note='';}else note='That move is blocked. No beat spent.';
 draw();
}
function select(i){if(s.phase==='ready'){cart=i;note='';draw()}}
function reset(){s=fresh();cart=0;note='';draw();}
function next(){if(s.phase==='clear'&&s.board<boards.length-1){s=fresh(s.board+1);cart=0;note='';draw();}}
for(const id of ['roll','flip','wait'])$(id).onclick=()=>act(id);
$('cart0').onclick=()=>select(0);$('cart1').onclick=()=>select(1);
$('restart').onclick=reset;$('next').onclick=next;
document.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();if(e.repeat||!['1','2',' ','f','w','r','enter'].includes(k)||([' ','enter'].includes(k)&&e.target instanceof HTMLButtonElement))return;
 e.preventDefault();if(k==='1'||k==='2')select(Number(k)-1);else if(k==='enter')next();else if(k==='r')reset();else act({' ':'roll',f:'flip',w:'wait'}[k]);
});
draw();
