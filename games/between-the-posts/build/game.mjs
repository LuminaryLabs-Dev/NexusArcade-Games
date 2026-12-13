import {fresh,select,sight,roll,hit,lateral,project,depths,yards} from './model.mjs';
const $=id=>document.getElementById(id), scene=$('scene'), numeric=x=>Number(x.toFixed(2));
let s=fresh(),animation=null,last=null;
const rowY=z=>112+10500/z;
const g=$('geometry'),marble=$('marble');
const grooves=Array.from({length:5},(_,i)=>{
 const b=document.createElement('button');b.id='groove'+i;b.textContent=i+1;b.setAttribute('aria-label','Groove '+(i+1));
 b.addEventListener('click',()=>change(select(s,i)));$('grooves').append(b);return b;
});
function change(state){if(animation||state===s)return;s=state;last=null;draw();}
function draw(){
 const p=(x,z)=>numeric(project(x,z,s.eye)), px=z=>p(lateral(s.lane,z),z), py=z=>numeric(rowY(z));
 const guides='<path d="M'+px(55)+' '+py(55)+'L'+px(202)+' '+py(202)+'" fill="none" stroke="#f9eab7" stroke-width="3" stroke-dasharray="7 5"/>';
 const planes=depths.map((z,r)=>{
  const y=py(z), h=r?38:74, x1=p(-.77*z,z),x2=p(.77*z,z);
  const objects=yards[s.yard][r].map((wx,i)=>{
   const x=p(wx,z),w=(r?13:10)*250/z;
   if(r)return '<g><rect x="'+(x-w)+'" y="'+(y-h)+'" width="'+2*w+'" height="'+h+'" rx="3" fill="#794e3b" stroke="#4e362c" stroke-width="2"/><path d="M'+x+' '+(y-h+7)+'v24" stroke="#d5a17b" stroke-width="2"/></g>';
   return '<g><path d="M'+(x-w)+' '+y+'V'+(y-h+18)+'q'+w+' -23 '+(2*w)+' 0V'+y+'Z" fill="#355b3e" stroke="#254732" stroke-width="2"/><path d="M'+x+' '+(y-4)+'c-12 -30 13 -23 0 -60" fill="none" stroke="#9eaf62" stroke-width="3"/><circle cx="'+(x-10)+'" cy="'+(y-27)+'" r="6" fill="#839a51"/><circle cx="'+(x+12)+'" cy="'+(y-47)+'" r="7" fill="#78954c"/></g>';
  }).join('');
  return '<g data-row="'+r+'"><path d="M'+x1+' '+y+'H'+x2+'" stroke="#425944" stroke-width="2"/>'+objects+'</g>';
 });
 g.innerHTML=guides+planes[1]+planes[0]+depths.map(z=>'<circle cx="'+px(z)+'" cy="'+(py(z)+5)+'" r="5" fill="none" stroke="#fff1b7" stroke-width="2"/>').join('');
 const z=animation?.z??last?.z;
 marble.style.display=z===undefined?'none':'';
 if(z!==undefined)marble.setAttribute('transform','translate('+px(z)+' '+(py(z)-7)+')');
 const busy=!!animation||s.phase!=='ready';
 $('leftview').setAttribute('aria-pressed',s.eye===0);$('rightview').setAttribute('aria-pressed',s.eye===1);
 for(const [i,b] of grooves.entries()){b.disabled=busy;b.setAttribute('aria-pressed',s.lane===i)}
 for(const id of ['leftview','rightview','roll'])$(id).disabled=busy;
 const reason=animation?'Rolling…':s.phase==='won'?'All three gardens cleared.':s.phase==='lost'?'Out of marbles. Restart to try again.':s.last?.kind==='vine'?'Hit a near vine. Try a different groove.':s.last?.kind==='post'?'Hit a rear post. Compare the other view.':s.last?.kind==='clear'?'Clear. Next garden.':'Sight along the dashed groove, then roll.';
 if($('status').textContent!==reason)$('status').textContent=reason;
 $('count').textContent='Garden '+(s.yard+1)+' / 3 · '+s.marbles+' marbles left';
 Object.assign(scene.dataset,{ready:true,phase:animation?'rolling':s.phase,eye:s.eye,lane:s.lane,yard:s.yard,marbles:s.marbles,last:s.last?.kind??'',lastZ:s.last?.z??'',nearMark:px(100),farMark:px(180)});
}
function start(){
 if(animation||s.phase!=='ready')return;
 animation={t:null,z:55,stop:hit(s.yard,s.lane)};last=null;draw();
}
function restart(){s=fresh();animation=null;last=null;draw();}
function frame(t){
 if(animation){
  animation.t??=t;
  animation.z=Math.min(animation.stop.z,55+(t-animation.t)*.36);
  if(animation.z>=animation.stop.z&&t-animation.t>(animation.stop.z-55)/.36+140){
   last=animation.stop.kind==='clear'?null:animation.stop;animation=null;s=roll(s);
  }
  draw();
 }
 requestAnimationFrame(frame);
}
$('leftview').addEventListener('click',()=>change(sight(s,0)));
$('rightview').addEventListener('click',()=>change(sight(s,1)));
$('roll').addEventListener('click',start);$('restart').addEventListener('click',restart);
document.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if(!['q','e','arrowleft','arrowright',' ','r','1','2','3','4','5'].includes(k)||(k===' '&&e.target instanceof HTMLButtonElement))return;
 e.preventDefault();if(e.repeat)return;
 if(k==='r')restart();else if(k===' ')start();else if(k==='q'||k==='e')change(sight(s,Number(k==='e')));else if(k.startsWith('arrow'))change(select(s,s.lane+(k==='arrowright'?1:-1)));else change(select(s,Number(k)-1));
});
draw();requestAnimationFrame(frame);
