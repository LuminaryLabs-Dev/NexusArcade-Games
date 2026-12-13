import {fresh,choose,band,canCatch,canPick,tossCatch,needed,pick,pop,step} from './model.mjs';
const $=id=>document.getElementById(id),scene=$('scene');
const jacks=Array.from({length:6},(_,i)=>{
 const b=document.createElement('button');b.type='button';b.className='jack';b.id='jack'+i;
 b.innerHTML='<b aria-hidden="true">✣</b><span>'+(i+1)+'</span>';
 b.addEventListener('click',()=>apply(pick(s,i)));$('board').append(b);return b;
});
let s=fresh(),prev=null,acc=0;
const status={early:'Too early. Wait until the ball is falling through the band.',late:'Too late. The ball fell below the catch band.',underfilled:'Good timing, but you didn’t pick up enough jacks.'};
function draw(){
 const open=canCatch(s),pickable=canPick(s),count=pop(s.mask),[lo,hi]=band(s);
 const y=h=>126-h*1.2;
 $('band').setAttribute('y',y(hi));$('band').setAttribute('height',(hi-lo)*1.2);$('band').setAttribute('stroke-width',open?'3':'1');
 $('ball').setAttribute('cy',y(s.h));$('ball').setAttribute('cx',s.phase==='ready'?320:Math.min(440,150+s.tick*3.1));
 $('cue').textContent=s.phase==='flight'?(open?'CATCH NOW':s.bounced?'On the rebound':'First flight'):s.phase==='won'?'Three clean catches':s.phase==='lost'?'Miss':'Ready';
 const message=s.phase==='won'?'All three turns cleared.':s.phase==='lost'?status[s.reason]+' Restart to retry.':s.phase==='ready'?(s.reason==='caught'?'Caught. Next turn: pick '+needed(s)+'.':'Choose a toss, then pick '+needed(s)+'.'):open?'Catch now.':count===needed(s)?'All jacks picked. Watch the ball.':s.bounced?'On the rebound. Keep scooping.':'Scoop the jacks before the ball comes back.';
 if($('status').textContent!==message)$('status').textContent=message;
 $('count').textContent='Turn '+(s.turn+1)+' / 3 · '+count+' / '+needed(s)+' jacks picked';
 for(const mode of ['low','high']){$(mode).disabled=s.phase!=='ready';$(mode).setAttribute('aria-pressed',s.mode===mode);}
 $('toss').textContent=s.phase==='flight'?'Catch':'Toss';$('toss').disabled=s.phase==='won'||s.phase==='lost';
 for(const [i,b] of jacks.entries()){
  const taken=!!(s.mask&(1<<i));b.dataset.picked=taken;
  b.setAttribute('aria-label',taken?'Jack '+(i+1)+', picked':'Pick jack '+(i+1));
  b.querySelector('b').textContent=taken?'✓':'✣';
 }
 Object.assign(scene.dataset,{ready:true,phase:s.phase,tick:s.tick,turn:s.turn,mode:s.mode,count,open,pickable,reason:s.reason,bounced:s.bounced});
}
function apply(next){if(next===s)return;s=next;draw();}
function action(){acc=0;apply(tossCatch(s));}
function restart(){acc=0;apply(fresh());}
for(const mode of ['low','high'])$(mode).addEventListener('click',()=>apply(choose(s,mode)));
$('toss').addEventListener('click',action);$('restart').addEventListener('click',restart);
document.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.key.toLowerCase()==='r'){restart();return;}
 if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();action();return;}
 if(/^[1-6]$/.test(e.key))apply(pick(s,Number(e.key)-1));
});
function frame(t){
 const before=s;
 if(prev!==null&&s.phase==='flight')acc+=Math.min(100,t-prev);prev=t;
 while(acc>=1000/60){acc-=1000/60;s=step(s);}
 if(s!==before)draw();requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{prev=null;acc=0;});
draw();requestAnimationFrame(frame);
