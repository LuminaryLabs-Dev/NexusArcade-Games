import {initial,action,cells,target} from './model.mjs';
const $=id=>document.getElementById(id),table=$('table'),marks=['','/','\\','×'],inkNames=['blank','amber','blue','amber and blue'];
const make=root=>Array.from({length:16},(_,i)=>{const t=document.createElement('span');t.className='tile';$(root).append(t);return t});
const paper=make('paper'),proof=make('target'),keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',q:'rotate',c:'swap',a:'dry',' ':'stamp',r:'restart'};
let s=initial();const notes={edge:'The stencil can’t leave the paper.',misprint:'Wrong registration. The ink missed the proof pattern.',smear:'The wet layers smeared. Dry the first stamp before overlapping it.',matched:'Both inks match the proof. Print complete.',printed:'First ink printed. Move the sheet to the drying rack.',dry:'Dry and ready for the next ink.','already dry':'The sheet is already dry.',used:'This ink is already on the sheet.'};
function tile(t,num,preview){t.textContent=marks[num];t.dataset.ink=num;t.setAttribute('aria-label',inkNames[num]+(preview?', in stencil':''));t.classList.toggle('preview',preview);}
function draw(){
 const live=['running','ready'].includes(s.phase),preview=new Set(live?cells(s.ink,s.r,s.x,s.y):[]);
 Object.assign(table.dataset,{phase:s.phase,last:s.last,wet:String(s.wet),palette:s.ink,angle:s.r,x:s.x,y:s.y,used:s.used});
 paper.forEach((t,i)=>tile(t,s.paper[i],preview.has(i)));
 $('meter').textContent=`Stencil: ${s.ink?'Blue':'Amber'} · Sheet: ${s.wet?'wet':'dry'} · Inks printed: ${Number(!!(s.used&1))+Number(!!(s.used&2))}/2`;
 $('status').textContent=notes[s.last]??'Move or rotate until the outline fits one ink in the proof.';
 for(const id of Object.values(keys))if(id!=='restart')$(id).disabled=!live;
}
function play(id){s=id==='restart'?initial():action(s,id);draw();}
addEventListener('keydown',e=>{const id=keys[e.key.length===1?e.key.toLowerCase():e.key];if(id&&!(e.target.tagName==='BUTTON'&&e.key===' ')){e.preventDefault();if(!e.repeat)play(id);}});
for(const id of Object.values(keys))$(id).addEventListener('click',()=>play(id));
proof.forEach((t,i)=>tile(t,target[i],false));draw();
