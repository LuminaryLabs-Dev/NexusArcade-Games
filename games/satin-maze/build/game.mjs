import {map,w,h,cap,fresh,step} from './model.mjs';
const e=id=>document.getElementById(id),b=e('board'),arrows={N:'↑',S:'↓',W:'←',E:'→'},names={N:'up',S:'down',W:'left',E:'right'};
let s=fresh();
const cells=Array.from({length:w*h},(_,i)=>{const n=document.createElement('div');n.className='cell';n.id='tile'+i;b.append(n);return n;});
function draw(){
 const seen=new Set(s.revealed),live=['running','ready'].includes(s.phase);
 Object.assign(b.dataset,{x:s.x,y:s.y,actions:s.actions,brushes:s.brushes,phase:s.phase,last:s.last,tension:s.tension,revealed:seen.size});
 cells.forEach((n,i)=>{
  const x=i%w,y=(i/w)|0,t=map[y][x],wall=t==='#',exit=x===5&&y===2,current=x===s.x&&y===s.y,marked=seen.has(x+','+y);
  n.className='cell'+(wall?' wall':x===3?' seam':'')+(exit?' exit':'')+(current?' current':'');
  n.textContent=wall?'':marked?arrows[t]:'';
  if(exit){const q=document.createElement('span');q.className='mark';q.textContent='EXIT';n.append(q);}
  if(current){const q=document.createElement('span');q.className='bead';n.append(q);}
  n.setAttribute('aria-label',`Row ${y+1}, column ${x+1}: ${wall?'closed':marked?'grain '+names[t]:'grain untested'}${current?', bead':''}${exit?', exit':''}`);
 });
 e('meter').value=s.tension;e('read').textContent=`${s.tension}/9 · ${cap-s.actions} actions left`;
 e('brush').textContent=`Brush (${s.brushes})`;e('brush').disabled=!live||s.brushes===0;
 for(const k of Object.keys(arrows))e(k).disabled=!live;
 const tip={brushed:'Nearby grain revealed. The bead stayed put.',wall:'That way is closed. No action spent.',bunch:'The cloth bunched at the seam. Try following the grain around it.',opening:'The bead reached the opening with the fabric intact.',budget:'Out of actions. Look for a smoother route.'};
 e('status').textContent=tip[s.last]??(s.phase==='ready'?'Start by brushing or move with the first patch.':`This patch runs ${names[map[s.y][s.x]]}. With the grain loosens it; across or against adds tension.`);
}
function act(k){s=step(s,k);draw();}
e('brush').onclick=()=>act('brush');e('restart').onclick=()=>{s=fresh();draw();};
for(const k of Object.keys(arrows))e(k).onclick=()=>act(k);
const bind={arrowup:'N',arrowdown:'S',arrowleft:'W',arrowright:'E',' ':'brush'};
addEventListener('keydown',ev=>{const k=ev.key.toLowerCase();if(!(k in bind)&&k!=='r')return;ev.preventDefault();if(ev.repeat)return;if(k==='r')e('restart').click();else act(bind[k]);});
draw();
