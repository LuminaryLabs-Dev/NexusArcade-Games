import{posts,paths,fresh,open,travel,illuminate,won}from'./model.mjs';
const $=id=>document.getElementById(id), pins=$('pins'), status=$('status'), keys={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
const coord=id=>[50+100*posts[id].x,85+140*posts[id].y], names=Object.keys(posts), tiles=new Map();
let s=fresh(),history=[],msg='',kind='';
for(const id of names){
 const b=document.createElement('button'),[x,y]=coord(id);
 b.type='button';b.className='pin';b.dataset.post=id;b.style.left=x/6+'%';b.style.top=y/3.1+'%';
 b.onclick=()=>walk(id);pins.append(b);tiles.set(id,b);
}
function note(m='',k=''){msg=m;kind=k;draw();}
function commit(v){history.push(s);s=v;}
function walk(to){
 if(s.at===to||won(s))return;
 const r=travel(s,to);
 if(!r.state){note(r.why==='gate'?'The bridge to '+posts[to].name+' is lifted.':'There’s no direct crossing to '+posts[to].name+'.','bad');return;}
 commit(r.state);note();
}
function light(){const r=illuminate(s);if(r){commit(r);note(posts[s.at].name+' lit. Check the crossings.');}}
function undo(){if(history.length){s=history.pop();note('Last action undone.');}}
function reset(){s=fresh();history=[];note();}
$('ignite').onclick=light;$('undo').onclick=undo;$('restart').onclick=reset;
window.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(keys[e.code]){
  e.preventDefault();const p=posts[s.at],[dx,dy]=keys[e.code], to=names.find(id=>posts[id].x===p.x+dx&&posts[id].y===p.y+dy);
  if(to)walk(to);else if(!won(s))note('Open water that way.','bad');
 }else if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();light();}
 else if(e.code==='KeyU'){e.preventDefault();undo();}else if(e.code==='KeyR'){e.preventDefault();reset();}
});
const xy=(x,y)=>x.toFixed(1)+','+y.toFixed(1);
function draw(){
 const future=illuminate(s), adjacent=new Set();
 const ptext=paths.map((edge,i)=>{
  const [a,b]=edge, [x,y]=coord(a),[X,Y]=coord(b),dx=(X-x)/Math.hypot(X-x,Y-y),dy=(Y-y)/Math.hypot(X-x,Y-y), mx=(x+X)/2,my=(y+Y)/2;
  const cur=open(s,edge), newState=future?open(future,edge):cur, changing=cur!==newState;
  if(cur&&a===s.at)adjacent.add(b);if(cur&&b===s.at)adjacent.add(a);
  const d='M'+xy(x,y)+' L'+xy(X,Y);
  let art='<path d="'+d+'" stroke="'+(cur?'#a69b78':'#526c63')+'" stroke-width="'+(cur?9:4)+'" '+(cur?'':'stroke-dasharray="5 6"')+'/>';
  if(cur)art+='<path d="'+d+'" stroke="#dac89d" stroke-width="2" stroke-dasharray="4 5"/>';
  else art+='<path d="M'+xy(mx-dx*5-dy*8,my-dy*5+dx*8)+' L'+xy(mx+dx*5+dy*8,my+dy*5-dx*8)+' M'+xy(mx-dx*5+dy*8,my-dy*5-dx*8)+' L'+xy(mx+dx*5-dy*8,my+dy*5+dx*8)+'" stroke="#ffb79d" stroke-width="3"/>';
  if(changing)art+='<circle cx="'+mx+'" cy="'+my+'" r="15" fill="none" stroke="#ffe1a1" stroke-width="2" stroke-dasharray="3 3"/>';
  return '<g data-edge="'+i+'" data-open="'+cur+'">'+art+'</g>';
 }).join('');
 $('paths').innerHTML=ptext;
 $('rock').innerHTML=names.map(id=>{const [x,y]=coord(id);return '<ellipse cx="'+x+'" cy="'+(y+5)+'" rx="34" ry="27" fill="#687252" stroke="#90a37d" stroke-width="2"/>';}).join('');
 for(const [id,b]of tiles){
  const p=posts[id], on=!!(p.lamp&&(s.lit&p.lamp)), current=s.at===id;
  b.setAttribute('aria-current',String(current));b.setAttribute('aria-label',p.name+(on?', lit':'')+(current?', you are here':''));
  b.toggleAttribute('data-lit',on);b.toggleAttribute('data-good',adjacent.has(id));b.disabled=won(s);
  b.innerHTML=(p.lamp||id==='light'?'<span class="lamp" aria-hidden="true">'+(on?'✦':id==='light'?'▥':'◇')+'</span>':'')+'<span>'+p.name+'</span>';
 }
 const tally=[1,2,4].filter(n=>s.lit&n).length;
 $('here').textContent=posts[s.at].name.toUpperCase();$('meter').textContent=tally+'/3 BEACONS';
 $('ignite').disabled=!future;$('undo').disabled=!history.length;
 const forecast={inlet:'The Inlet light does not move a gate.',point:'Headland opens Sandbar and lifts the Inlet crossing.',east:'East Beacon opens Ridge and lifts the Low Steps crossing.'};
 $('forecast').textContent=won(s)?'All beacons are lit.':future?forecast[s.at]:'Solid planks are open. A dashed line and × mark a lifted bridge.';
 status.textContent=won(s)?'You made it to the lighthouse.':msg||'Walk to a beacon, then light it.';
 status.dataset.kind=won(s)?'won':kind;
 Object.assign(pins.dataset,{ready:'true',at:s.at,lit:s.lit,state:won(s)?'won':'playing'});
}
draw();
