import {w,h,limit,targets,fresh,pocket,pull} from './model.mjs';
const e=id=>document.getElementById(id),b=e('board'),targetAt=Object.fromEntries(Object.entries(targets).map(([k,v])=>[v,k]));
const controls={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
let s=fresh(),prior=null;
const live=()=>s.phase==='ready'||s.phase==='running';
const cells=Array.from({length:w*h},(_,i)=>{const n=document.createElement('button');n.id='cell'+i;n.onclick=()=>choose(i);b.append(n);return n;});
function groups(){const seen=new Set(),r=[];for(let i=0;i<s.board.length;i++)if(s.board[i]===''&&!seen.has(i)){r.push(i);pocket(s.board,i).forEach(j=>seen.add(j));}return r;}
function draw(){
 const selected=new Set(pocket(s.board,s.choice)),g=groups();
 const found=Object.entries(targets).filter(([k,v])=>s.board[v]===k).length;
 Object.assign(b.dataset,{tiles:s.board.map(x=>x||'_').join(''),choice:s.choice,moves:s.moves,phase:s.phase,last:s.last,groups:g.length});
 cells.forEach((n,i)=>{
  const v=s.board[i],target=targetAt[i],active=selected.has(i);
  n.className=(v?('ABC'.includes(v)?'tile-'+v:'neutral'):'hole')+(active?' selected':'')+(target?' target':'')+(target&&v===target?' matched':'');
  n.disabled=!!v||!live();n.textContent=v?'ABC'.includes(v)?v:'·':active?'◦':'';
  if(target){const tag=document.createElement('span');tag.className='tag';tag.textContent=target+' slot';n.append(tag);}
  n.setAttribute('aria-label',`${v?('ABC'.includes(v)?'Tile '+v:'Plain tile'):active?'Selected pocket':'Empty pocket'}, row ${Math.floor(i/w)+1}, column ${i%w+1}${target?', '+target+' target':''}`);
  if(v&&prior&&prior.indexOf(v)!==i&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const j=prior.indexOf(v),x=(j%w-i%w)*(n.offsetWidth+4),y=(Math.floor(j/w)-Math.floor(i/w))*(n.offsetHeight+4);n.animate([{transform:`translate(${x}px,${y}px)`,zIndex:2},{transform:'none',zIndex:2}],{duration:125,easing:'ease-out'});}
 });
 prior=null;
 const note=s.last==='pattern'?'All three tiles fit. Restart to try fewer pulls.':s.last==='budget'?'Out of pulls. Restart and try a different pocket.':s.last==='blocked'?'A wall blocked the whole pocket. No pull spent.':s.last==='merged'?'The pockets joined. They now move as one.':selected.size===1?'One hole selected.':selected.size+' connected holes selected.';
 e('status').textContent=`${found}/3 matched · ${limit-s.moves} pulls left. ${note}`;
 e('cycle').disabled=!live()||g.length<2;
 for(const k of Object.keys(controls))e(k).disabled=!live();
}
function choose(i){if(live()&&!s.board[i]){s={...s,choice:i,last:''};draw();}}
function cycle(){if(!live())return;const g=groups(),selected=pocket(s.board,s.choice),i=g.findIndex(j=>selected.includes(j));choose(g[(i+1)%g.length]);}
function move(k){
 if(!live())return;const n=groups().length;prior=s.board;const s2=pull(s,...controls[k]);s=s2;
 if(s.last===''&&groups().length<n)s={...s,last:'merged'};draw();
}
function restart(){s=fresh();prior=null;draw();}
for(const k of Object.keys(controls))e(k).onclick=()=>move(k);
e('cycle').onclick=cycle;e('restart').onclick=restart;
addEventListener('keydown',ev=>{const k=ev.key.toLowerCase();if(!['q','r','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return;ev.preventDefault();if(ev.repeat)return;if(k==='q')cycle();else if(k==='r')restart();else move(k.slice(5));});
draw();
