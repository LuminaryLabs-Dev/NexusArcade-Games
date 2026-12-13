import {advance, fresh, height, maxBeats, preview} from './model.mjs';
const $=id=>document.getElementById(id), scene=$('scene');
const xs=[52,159,325,491,598], y=h=>248-28*h;
const names=['Start','Lift 1','Lift 2','Lift 3','Exit'];
$('rails').innerHTML=xs.slice(1,4).map((x,i)=>`<rect x="${x-6}" y="80" width="12" height="201" fill="url(#ticks)"/><path d="M${x-7} 80v201m14-201v201" stroke="#728692" fill="none"/><text x="${x}" y="308">Lift ${i+1}</text>`).join('');
let s=fresh();
function draw(){
 const phases=preview(s,0)?.phases??s.phases;
 const heights=[1,2,3].map(i=>height(i,s.phases)), next=[1,2,3].map(i=>height(i,phases));
 $('lifts').innerHTML=heights.map((h,i)=>{
  const x=xs[i+1],frozen=s.at===i+1,gy=y(next[i]);
  return `<g>${frozen||next[i]===h?'':`<rect x="${x-38}" y="${gy}" width="76" height="10" rx="3" fill="none" stroke="#b8f6e9" stroke-width="2" stroke-dasharray="5 4"/>`}<g transform="translate(${x} 64) rotate(${s.phases[i]*55})"><circle r="9" fill="${frozen?'#f7bd62':'#223b46'}" stroke="#c9e2df"/><path d="M0 0V-7" stroke="${frozen?'#243440':'#c9e2df'}" stroke-width="2"/></g><rect x="${x-36}" y="${y(h)}" width="72" height="11" rx="3" fill="${frozen?'#f7bd62':'#729dac'}" stroke="#c9e2df" stroke-width="1.5"/>${frozen?`<text class="hint" x="${x}" y="${y(h)+28}">HELD</text>`:''}</g>`;
 }).join('');
 $('runner').setAttribute('transform',`translate(${xs[s.at]} ${y(height(s.at,s.phases))})`);
 const label=dir=>{const p=preview(s,dir);return p?`${names[p.to]} ${p.toH} (${p.ok?'in range':'too far'})`:'edge';};
 $('status').textContent=s.phase==='won'?`Across in ${s.beats} beats.`:s.phase==='lost'?'Out of beats. Restart to try another route.':s.last==='blocked'?'Too far. No beat spent.':s.at>0?`${names[s.at]} held at ${height(s.at,s.phases)}.`:'Read the next lift height, then jump or wait.';
 $('readout').textContent=s.phase==='ready'?`${maxBeats-s.beats} beats left · At height ${height(s.at,s.phases)} · Left: ${label(-1)} · Right: ${label(1)}`:`${maxBeats-s.beats} beats left`;
 $('left').disabled=s.phase!=='ready'||s.at===0;$('right').disabled=s.phase!=='ready';$('wait').disabled=s.phase!=='ready';
 Object.assign(scene.dataset,{at:s.at,phase:s.phase,beats:s.beats,last:s.last,heights:heights.join(','),next:next.join(',')});
}
function act(dir){s=advance(s,dir);draw();}
function restart(){s=fresh();draw();}
$('left').onclick=()=>act(-1);$('right').onclick=()=>act(1);$('wait').onclick=()=>act(0);$('restart').onclick=restart;
document.addEventListener('keydown',e=>{
 if(e.code==='KeyR'){if(!e.repeat)restart();return;}
 const dir={ArrowLeft:-1,ArrowRight:1,Space:0,KeyW:0}[e.code];
 if(dir===undefined)return;
 if(e.code==='Space'&&e.target instanceof HTMLButtonElement&&!e.repeat)return;
 e.preventDefault();if(!e.repeat)act(dir);
});
draw();
