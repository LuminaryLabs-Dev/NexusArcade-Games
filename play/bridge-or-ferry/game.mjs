import {tide,cap,fresh,water,step} from './model.mjs';
const $=id=>document.getElementById(id), river=$('river'), names={wait:'Wait (W)',pier:'Drive pier (P)',deck:'Lay deck (D)',ferry:'Launch ferry (F)'};
const buttons={wait:$('wait'),pier:$('pier'),deck:$('deck'),ferry:$('ferry-button')};
const messages={washout:'The current tore out the work. Restart and wait for a quieter tide.',adrift:'The ferry drifted away. Restart and check both beats before you launch.',deadline:'The tide closed the crossing before both crates arrived.',blocked:'That action isn’t available on this route.',bridge:'Both crates crossed together. Bridge built; no timber left.',ferry:'Both crates ferried across. All timber saved.'};
let s=fresh();
function draw(){
 const live=['ready','running'].includes(s.phase), level=water(s), next=tide[Math.min(s.tick+1,cap-1)];
 Object.assign(river.dataset,s);
 $('flow').setAttribute('y',168-level*8); $('wake').setAttribute('transform',`translate(0 ${-level*3})`);
 for(let i=0;i<2;i++){ $('pier'+i).style.display=s.piers>i?'':'none';$('c'+i).setAttribute('x',s.delivered>i?525+i*28:40+i*28); }
 $('ferry').setAttribute('transform',`translate(${s.side==='west'?166:432} ${-level*5})`);
 $('bridge').style.display=s.last==='bridge'?'':'none';
 $('tides').textContent=`Tide now: ${level} / 4 · Next: ${next} / 4`;
 $('stats').textContent=`Beat ${Math.min(cap,s.tick)} / ${cap} · Crates ${s.delivered} / 2 · Timber ${s.timber}`;
 $('message').textContent=messages[s.last]??(s.route==='bridge'?'Bridge route: place two piers, then lay the deck.':s.route==='ferry'?'Ferry route: one crate per eastbound trip. Bring the ferry back for the second.':'Choose a route. Orange means the current will end the run.');
 for(const [id,b] of Object.entries(buttons)){
  b.disabled=!live||(id==='pier'&&(s.route==='ferry'||!s.timber))||(id==='deck'&&s.piers!==2)||(id==='ferry'&&s.route==='bridge');
  const risk=(id==='pier'&&level>1)||(id==='deck'&&level>2)||(id==='ferry'&&Math.max(level,next)>3);
  b.dataset.risk=String(!b.disabled&&risk); b.textContent=names[id]+(!b.disabled&&risk?' · Unsafe':'');
 }
}
function act(id){if(id==='restart')s=fresh();else if(!buttons[id].disabled)s=step(s,id);draw();}
for(const [id,b] of Object.entries(buttons))b.addEventListener('click',()=>act(id));
$('restart').addEventListener('click',()=>act('restart'));
addEventListener('keydown',e=>{const id={w:'wait',p:'pier',d:'deck',f:'ferry',r:'restart'}[e.key.toLowerCase()];if(id&&!e.repeat){e.preventDefault();act(id);}});
draw();
