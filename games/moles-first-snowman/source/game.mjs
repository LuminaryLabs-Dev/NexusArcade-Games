import {fresh,advance,feel,maxMoves} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene'),xs=[112,325,538],names=['Base','Torso','Head'];
let s=fresh();
function draw(){
 const cues=feel(s),ready=s.phase==='ready';
 $('tunnels').innerHTML=xs.map((x,i)=>`<g transform="translate(${x} 0)"><path d="M-58 264v-66q0-52 58-52t58 52v66" fill="#3b4c6c" stroke="${i===s.active?'#ffe1a9':'#839bb9'}" stroke-width="${i===s.active?4:2}"/><path d="M0 168v33m-8-17 8-16 8 16" stroke="#bed6e5" fill="none" stroke-width="3"/><text y="224">${names[i]}</text><text y="289">${cues[i]}</text></g>`).join('');
 $('mole').setAttribute('transform',`translate(${xs[s.active]} 252)`);
 if(s.show){
  let base=140;const shapes=s.snow.map((n,i)=>{
   if(!n)return '';const r=8+n*4.1,x=325+(s.last==='collapse'?i*24:0),y=base-r;base=y-r+4;
   return `<circle cx="${x}" cy="${y}" r="${r}" fill="#f2f8fa" stroke="#8ba7bd" stroke-width="2"/>`+(i===2?`<path d="M${x-4} ${y+r*.35}h10l-7 4Z" fill="#d98a57"/><circle cx="${x-4}" cy="${y-3}" r="2" fill="#3e4b66"/><circle cx="${x+4}" cy="${y-3}" r="2" fill="#3e4b66"/>`:'');
  }).join('');
  $('above').innerHTML=shapes+`<text x="113" y="49">Profile ${s.snow.join(' / ')}</text>`;
 }else $('above').innerHTML='<path d="M201 130q39-41 121-44 70 0 125 44" fill="#e3eaf2" stroke="#eaf4f8" stroke-width="2"/><text x="325" y="59">SURFACE OUT OF SIGHT</text>';
 $('status').textContent=({built:'It stands! The mole made a snowman.',collapse:'The upper snow was too heavy for its support.',budget:'Out of moves. Restart to try another approach.',wrong:'It isn’t the right shape. Look for three firm tunnels.',peek:s.braced?'Peeked.':'Profile revealed. Check the base support.',brace:'The rim is braced for one safe peek.',blocked:'That move is unavailable.'})[s.last]??(names[s.active]+': '+cues[s.active]+'.');
 $('readout').textContent=`${maxMoves-s.moves} moves left · ${s.stock} loose snow · ${s.peeked?'peek used':s.braced?'rim braced':'peek available'}`;
 for(const k of ['left','right','pack','release','peek','brace','present'])$(k).disabled=!ready;
 $('left').disabled=!ready||s.active===0;$('right').disabled=!ready||s.active===2;
 $('peek').disabled=!ready||s.peeked;$('brace').disabled=!ready||s.braced||s.peeked;
 Object.assign(scene.dataset,{phase:s.phase,moves:s.moves,stock:s.stock,active:s.active,peeked:s.peeked,visible:s.show,cues:cues.join(','),last:s.last});
}
function act(k){s=k==='restart'?fresh():advance(s,k);draw();}
for(const k of ['left','right','pack','release','peek','brace','present','restart'])$(k).onclick=()=>act(k);
document.addEventListener('keydown',e=>{
 const k={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'pack',ArrowDown:'release',KeyP:'peek',KeyB:'brace',Enter:'present',KeyR:'restart'}[e.code];
 if(!k||(e.code==='Enter'&&e.target instanceof HTMLButtonElement&&!e.repeat))return;
 e.preventDefault();if(!e.repeat)act(k);
});
draw();
