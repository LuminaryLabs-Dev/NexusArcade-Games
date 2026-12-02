import {fresh,advance,maxPulses} from './model.mjs';
const $=id=>document.getElementById(id), scene=$('scene');
const colors={fine:'#f7cb8a',grit:'#dd9676',coarse:'#c9ae90'}, xs={coarse:80,fine:300,grit:520};
const deckX=x=>300+x*63, deckY={top:88,lower:170};
const bits={
 fine:'<g><circle cx="-5" r="3.5"/><circle cx="3" cy="-4" r="3"/><circle cx="8" cy="2" r="2.8"/></g>',
 grit:'<path d="M-9 4-8-4-2-10 5-7 10 2 4 7Z"/>',
 coarse:'<path d="M-19 3-14-12-5-18 11-16 20-6 18 2 8 8-9 8Z"/>',
};
const grain=(g,x,y)=>`<g data-grain="${g.kind}" transform="translate(${x} ${y})" fill="${colors[g.kind]}" stroke="#ffefd3" stroke-width="1.5">${bits[g.kind]}</g>`;
let s=fresh();
function draw(){
 const ready=s.phase==='ready', sorted=s.grains.filter(g=>g.deck==='bin').length, tilt=['left','level','right'][s.dir+1];
 $('frame').style.transform=`rotate(${s.dir*4}deg)`;
 $('on-decks').innerHTML=s.grains.filter(g=>g.deck!=='bin').map(g=>grain(g,deckX(g.x),deckY[g.deck]??205)).join('');
 $('bins').innerHTML=Object.entries(xs).map(([k,x])=>`<g transform="translate(${x} 0)"><path d="M-54 241l13 54h82l13-54" fill="#463a32" stroke="${colors[k]}" stroke-width="3"/><text y="319">${k.toUpperCase()}</text></g>`).join('');
 $('in-bins').innerHTML=s.grains.filter(g=>g.deck==='bin').map(g=>grain(g,xs[g.kind],278)).join('');
 $('status').textContent=s.phase==='won'?'Sample sorted. All three fractions are clean.':({crushed:'The knock crushed fines on the top deck.',spill:'The wrong lip spilled the sample.',empty:'No pulses left. Restart to try a different route.'})[s.last]??(sorted===2?'Free the coarse rock through the left lip.':s.grains.find(g=>g.kind==='fine').deck==='top'?'Free the fine grains with a tap before knocking.':'The lower screen lets fines through; route grit out the right lip.');
 $('readout').textContent=`Sieve: ${tilt} · ${maxPulses-s.pulses} pulses left · ${sorted}/3 fractions sorted`;
 for(const k of ['left','level','right','tap','knock'])$(k).disabled=!ready;
 for(const k of ['left','level','right'])$(k).setAttribute('aria-pressed',k===tilt);
 Object.assign(scene.dataset,{phase:s.phase,tilt,pulses:s.pulses,sorted,last:s.last,positions:s.grains.map(g=>g.deck+':'+g.x).join(',')});
}
function act(k){s=k==='restart'?fresh():advance(s,k);draw();}
for(const k of ['left','level','right','tap','knock','restart'])$(k).onclick=()=>act(k);
document.addEventListener('keydown',e=>{
 const k={ArrowLeft:'left',ArrowDown:'level',ArrowRight:'right',KeyZ:'tap',KeyX:'knock',KeyR:'restart'}[e.code];
 if(!k)return;e.preventDefault();if(!e.repeat)act(k);
});
draw();
