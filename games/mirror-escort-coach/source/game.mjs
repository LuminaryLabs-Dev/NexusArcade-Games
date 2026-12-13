import {fresh,inspect,advance,mirrors,refuges,corners} from './model.mjs';
const $=id=>document.getElementById(id), scene=$('scene');
const screen=([x,y])=>[66+48*x,47+43*y];
const move=(pos,html)=>`<g transform="translate(${screen(pos).join(' ')})">${html}</g>`;
const angleNames=['slash','backslash','folded'], cornerNames=['East turn','Narrow pass','West turn'];
let s=fresh();
function draw(){
 const p=inspect(s),box=corners[Math.min(2,s.corner)],ready=s.phase==='ready';
 $('ray').setAttribute('d',p.path.map((n,i)=>(i?'L':'M')+screen(n).join(' ')).join(' '));
 $('ray').setAttribute('stroke',p.sight&&p.clear?'#f8d880':'#93bec1');
 $('wall').innerHTML=box.fold?'<path d="M181 167h20m18 0h20" stroke="#e9af7e" stroke-width="8" stroke-linecap="round"/><text x="210" y="134">NARROW</text>':'';
 $('refuges').innerHTML=refuges.map((q,i)=>move(q,`<circle r="17" fill="${i===s.guide?'#95e4c0':'#253c3f'}" stroke="#abd4b2" stroke-width="2"/>${i===s.guide?'<path d="M0-7v16m-6-6h12" stroke="#20372e" stroke-width="3"/><circle cy="-9" r="4" fill="#20372e"/>':''}<text y="34">${['West','South','East'][i]}</text>`)).join('');
 $('marker').innerHTML=move(box.marker,`<path d="M0-12 12 0 0 12-12 0Z" fill="#ed9b61" stroke="#ffe4a8" stroke-width="${p.marker>=0?3:1}"/>`);
 $('mirrors').innerHTML=mirrors.map((q,i)=>move(q,`<circle r="13" fill="#283e46" stroke="#b3cebd"/><path d="${['M-9 9 9-9','M-9-9 9 9','M-4-4h8v8h-8Z'][s.angles[i]]}" stroke="#fff2c4" stroke-width="3" fill="none"/><text x="-24" y="6">${'AB'[i]}</text>`)).join('');
 const terminal=s.phase==='won';
 $('coach').innerHTML=move(terminal?[0,0]:[1,1],`<rect x="-26" y="-13" width="42" height="26" rx="6" fill="#db9770" stroke="#fff1c9" stroke-width="2"/><path d="M8-8h12v16H8Z" fill="#203d46"/>${Array.from({length:s.corner},(_,i)=>`<circle cx="${-18+9*i}" cy="0" r="3" fill="#462f38"/>`).join('')}`);
 $('caption').textContent=terminal?'COACH CLEAR':cornerNames[s.corner].toUpperCase();
 $('status').textContent=terminal?'Courtyard clear. All three passengers aboard.':s.last==='clearance'?'Too narrow. Fold mirror B.':s.last==='blind'?'No sightline. Reach the diamond and then the guide.':p.sight&&p.clear?'Clear to drive.':p.sight?'Sightline is clear, but mirror B needs to fold.':'Adjust the mirrors and move the guide.';
 $('readout').textContent=`A: ${angleNames[s.angles[0]]} · B: ${angleNames[s.angles[1]]} · ${s.corner}/3 passengers`;
 $('a').disabled=$('b').disabled=$('drive').disabled=!ready;$('left').disabled=!ready||s.guide===0;$('right').disabled=!ready||s.guide===2;
 $('drive').classList.toggle('ok',ready&&p.sight&&p.clear);
 Object.assign(scene.dataset,{corner:s.corner,guide:s.guide,angles:s.angles.join(','),phase:s.phase,last:s.last,sight:p.sight,clear:p.clear});
}
function act(k){s=k==='restart'?fresh():advance(s,k);draw();}
for(const k of ['a','b','left','right','drive','restart'])$(k).onclick=()=>act(k);
document.addEventListener('keydown',e=>{
 const k={KeyA:'a',KeyB:'b',ArrowLeft:'left',ArrowRight:'right',Space:'drive',KeyR:'restart'}[e.code];
 if(!k||(e.code==='Space'&&e.target instanceof HTMLButtonElement&&!e.repeat))return;
 e.preventDefault();if(!e.repeat)act(k);
});
draw();
