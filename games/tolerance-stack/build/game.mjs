import {jobs,fresh,inspect,request,undo} from './model.mjs';
const $=id=>document.getElementById(id), parts=$('parts'), art=$('art'), bench=$('bench'), status=$('status');
const plus=x=>x>0?'+'+x:x===0?'0':'−'+Math.abs(x);
const letters='ABCDE';
let jobIndex=0,stack=fresh(),index=null,flip=false,message='',kind='';
const job=()=>jobs[jobIndex], solved=()=>stack.length===3;
const tile=[];
const rect=(x,y,w,h,attrs='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" '+attrs+'/>';
const path=(d,attrs)=>'<path d="'+d+'" '+attrs+'/>';
const stamp=(x,y,label,attrs='')=>'<text x="'+x+'" y="'+y+'" font-family="monospace" font-size="11" '+attrs+'>'+label+'</text>';
const icon=i=>'<svg viewBox="0 0 36 20" aria-hidden="true"><path d="M1 6L35 3V16L1 18Z" fill="#d5a16e" stroke="#ffcb88"/><circle cx="'+(8+i*4)+'" cy="11" r="2" fill="#583c2b"/></svg>';
for(let i=0;i<5;i++){
 const b=document.createElement('button');b.type='button';b.dataset.part=i;
 b.addEventListener('click',()=>choose(i));parts.append(b);tile.push(b);
}
function choose(i){
 if(solved()||stack.some(([j])=>i===j))return;
 if(index!==i){index=i;flip=false;}
 note('');render();
}
function note(value,flag=''){message=value;kind=flag;}
function turn(){if(index===null||solved())return;flip=!flip;note('');render();}
function seat(){
 if(index===null||solved())return;
 const r=request(job(),stack,index,flip);
 if(!r.ok){
  note(r.reason==='height'?'Rejected: at height '+r.h+', not '+job().height+'.':'Rejected: offset '+plus(r.x)+' is outside this guide.','reject');
  render();return;
 }
 stack=r.stack;index=null;flip=false;
 note(r.won?(jobIndex===jobs.length-1?'Both jobs passed. Restart to replay the dial head.':'Bench gauge passed. Try the dial head next.'):'Shim seated. Choose the next one.',r.won?'solved':'');
 render();
}
function takeBack(){
 if(!stack.length)return;
 const [i,f]=stack.at(-1);stack=undo(stack);index=i;flip=f;note('Shim lifted. Flip it or choose another.');render();
}
function reset(){
 stack=fresh();index=null;flip=false;note('');render();
}
function next(){if(!solved()||jobIndex>=jobs.length-1)return;jobIndex++;reset();}
$('turn').addEventListener('click',turn);$('seat').addEventListener('click',seat);$('undo').addEventListener('click',takeBack);$('restart').addEventListener('click',reset);$('next').addEventListener('click',next);
window.addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
 const k=e.key.toLowerCase();
 if(/^[1-5]$/.test(k)){e.preventDefault();choose(Number(k)-1);}
 else if(k==='f'){e.preventDefault();turn();}
 else if(k==='enter'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();seat();}
 else if(k==='backspace'){e.preventDefault();takeBack();}
 else if(k==='r'){e.preventDefault();reset();}
});
function draw(){
 const j=job(), actual=inspect(j,stack);
 const lo=j.bands[Math.min(2,stack.length)][0], hi=j.bands[Math.min(2,stack.length)][1];
 const preview=index===null||solved()?null:request(j,stack,index,flip);
 const base=181, mark=x=>225+11*x;
 let svg=path('M21 177V39H77M429 177V39H373','fill="none" stroke="#7f725b" stroke-width="4"')+
 rect(20,181,410,16,'fill="#574939" stroke="#b39b79"')+
 path('M225 28V181','stroke="#e9d7ad" stroke-width="1" stroke-dasharray="4 5" opacity=".8"')+
 stamp(225,209,'CENTERLINE','fill="#e0cba1" text-anchor="middle"')+
 stamp(19,29,'CLAMP','fill="#c8b999"')+
 stamp(431,29,'GUIDE','fill="#c8b999" text-anchor="end"');
 const ruler=base-j.height*12;
 svg+=path('M31 '+ruler+'H419','stroke="#bcb191" stroke-width="1" stroke-dasharray="3 8" opacity=".65"')+
      stamp(37,ruler-6,'HEIGHT '+j.height,'fill="#e1cba1"');
 let x=0,y=base;
 for(const [i,f] of stack){
  const [a,h]=j.parts[i], nx=x+a*(f?-1:1), nh=h*12;
  svg+=path('M'+(mark(x)-38)+' '+y+'H'+(mark(x)+38)+'L'+(mark(nx)+38)+' '+(y-nh)+'H'+(mark(nx)-38)+'Z','fill="url(#plate)" stroke="#f5c58e" stroke-width="1.25"');
  svg+=stamp((mark(x)+mark(nx))/2,y-nh/2+3,letters[i],'fill="#291a16" text-anchor="middle" font-weight="bold"');
  x=nx;y-=nh;
 }
 const py=Math.min(base-5,(preview?.h??actual.h)*-12+base);
 const offset=preview?.x??actual.x, probe=mark(offset);
 const guide=Math.max(49,py-18);
 const glow=solved()?'#dcea94':preview?(preview.ok?'#d7e39a':'#ff9c79'):'#e9d7ad';
 svg+=path('M'+(mark(lo)-5)+' '+guide+'H'+(mark(hi)+5),'fill="none" stroke="#dec289" stroke-width="8" opacity=".45" stroke-linecap="round"')+
      path('M'+(mark(lo)-5)+' '+guide+'H'+(mark(hi)+5),'fill="none" stroke="#ead3a6" stroke-width="1.5"')+
      path('M'+probe+' '+(guide-9)+'l-5 -8h10z','fill="'+glow+'"')+
      stamp(probe,guide-21,plus(offset),'fill="'+glow+'" text-anchor="middle"');
 if(preview){
  svg+=path('M'+(mark(x)-38)+' '+y+'H'+(mark(x)+38)+'L'+(probe+38)+' '+py+'H'+(probe-38)+'Z','fill="'+glow+'" fill-opacity=".16" stroke="'+glow+'" stroke-dasharray="4 3" stroke-width="1.4"');
 }
 art.innerHTML=svg;
 const band=lo===hi?plus(lo):plus(lo)+'…'+plus(hi);
 $('gauge').textContent=solved()?'Calibrated · center '+plus(actual.x)+' · height '+actual.h:
   'Guide '+band+' · '+(preview?'Preview '+plus(offset)+' / height '+preview.h:'Stack '+plus(actual.x)+' / height '+actual.h);
 bench.setAttribute('aria-label',$('gauge').textContent);
 Object.assign(bench.dataset,{ready:'true',job:String(jobIndex),depth:String(stack.length),offset:String(actual.x),height:String(actual.h),preview:preview?.reason??(preview?.ok?'fits':'none'),previewOffset:preview?.x??'',previewHeight:preview?.h??'',state:solved()?'solved':'playing'});
}
function render(){
 const j=job();
 $('job').textContent=j.name+' / '+(jobIndex+1)+' of '+jobs.length;
 $('goal').textContent='TARGET  '+plus(j.bands[2][0])+'  ·  H '+j.height;
 for(const [i,b] of tile.entries()){
  const [a,h]=j.parts[i], f=index===i&&flip, used=stack.some(([v])=>i===v);
  b.setAttribute('aria-pressed',String(index===i));b.disabled=used||solved();
  b.setAttribute('aria-label','Shim '+letters[i]+', offset '+(f?'minus ':'plus ')+a+', height '+h+(used?', seated':''));
  b.innerHTML=icon(i)+'<span>'+letters[i]+'</span><small>'+(used?'seated':plus(f?-a:a)+' / '+h)+'</small>';
 }
 $('turn').disabled=index===null||solved();$('seat').disabled=solved()||index===null;$('undo').disabled=!stack.length;
 $('next').hidden=!solved()||jobIndex===jobs.length-1;
 const n=message||(index===null?'Choose a shim to preview its fit.':'Previewing shim '+letters[index]+'. Flip or seat it.');
 if(status.textContent!==n)status.textContent=n;
 status.dataset.result=kind;
 draw();
}
render();
