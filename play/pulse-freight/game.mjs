import {starts,chutes,maxPulses,fresh,advance,preview} from './model.mjs';
const $=id=>document.getElementById(id), scene=$('scene'), x=n=>32+29*n;
const marks=['A','B','C'],colors=['#f5bc73','#9cddc9','#d8b4f0'];
let s=fresh();
const crate=(x,y,i)=>`<g transform="translate(${x} ${y})"><rect x="-12" y="-15" width="24" height="30" rx="3" fill="${colors[i]}" stroke="#fff0d8"/><text class="crate-letter" y="7">${marks[i]}</text></g>`;
function draw(){
 const p=preview(s),live=s.phase==='ready'&&s.pulses<maxPulses;
 const active=starts.findIndex((n,i)=>!s.out[i]&&n+s.offset===chutes[i]);
 $('belt').innerHTML=Array.from({length:24},(_,i)=>`<path d="M${x(i)} 100v14" stroke="${(i-s.offset+24)%3===0?'#ecd3a0':'#9a8396'}" stroke-width="2"/>`).join('');
 $('chutes').innerHTML=chutes.map((n,i)=>`<g transform="translate(${x(n)} 0)"><path d="M-12 130v80h24v-80m-12-7v-12" fill="#28232f" stroke="${colors[i]}" stroke-width="${i===active?4:2}"/><text y="233">${marks[i]}</text></g>`).join('');
 $('crates').innerHTML=starts.map((n,i)=>crate(x(s.out[i]?chutes[i]:n+s.offset),s.out[i]?190:150,i)).join('');
 $('ghosts').innerHTML=live?p.stops.map((n,i)=>n===null?'':`<g transform="translate(${x(n)} 69)"><rect x="-12" y="-15" width="24" height="30" rx="3" fill="#302531" stroke="${colors[i]}" stroke-dasharray="3 2"/><text y="7">${marks[i]}</text></g>`).join(''):'';
 $('status').textContent=s.phase==='won'?'All three crates delivered.':s.last==='overrun'?'Crate '+marks[s.crate]+' passed its chute. Restart.':s.last==='empty'?'No discharges left. Restart.':active!==-1?'Crate '+marks[active]+' is aligned. Unload it.':s.last==='misaligned'?'Nothing lined up. No discharge spent.':live&&p.overrun>=0?'That pulse would overrun crate '+marks[p.overrun]+'.':'Set a pulse, then check where the crates will stop.';
 $('readout').textContent=`Charge: ${s.charge} ${s.charge===1?"tooth":"teeth"} · ${maxPulses-s.pulses} discharges left · ${s.out.filter(Boolean).length}/3 delivered`;
 for(const k of ['less','more','pulse'])$(k).disabled=!live;
 $('unload').disabled=s.phase!=='ready';
 $('unload').classList.toggle('on-chute',active!==-1&&s.phase==='ready');
 Object.assign(scene.dataset,{phase:s.phase,offset:s.offset,pulses:s.pulses,charge:s.charge,out:s.out.map(Number).join(''),next:p.offset,last:s.last});
}
function act(k){s=k==='restart'?fresh():advance(s,k);draw();}
for(const k of ['less','more','pulse','unload','restart'])$(k).onclick=()=>act(k);
document.addEventListener('keydown',e=>{
 const k={ArrowLeft:'less',ArrowRight:'more',Space:'pulse',KeyE:'unload',KeyR:'restart'}[e.code];
 if(!k||(e.code==='Space'&&e.target instanceof HTMLButtonElement&&!e.repeat))return;
 e.preventDefault();if(!e.repeat)act(k);
});
draw();
