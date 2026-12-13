export function prism(cfg){
 const s={mode:'title',choice:0,audio:true,events:[],best:0,quiet:false};
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 function menu(mode){s.mode=mode;s.choice=0;s.held=false;s.charge=0}
 function event(kind,label){s.events.push(kind);if(label){s.note=label;s.flash=1.1}}
 function rand(n){
  s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;
  return Math.floor(n*s.seed/4294967296)
 }
 const wrap=i=>(i+12)%12;
 function init(){
  Object.assign(s,{seed:471,t:0,rest:0,wall:0,score:0,events:[],flash:0,lane:0,turn:0,power:0,chain:0,streak:0,heat:14,
   rows:0,tiles:0,miss:0,caught:0,waves:0,breaks:0,drops:[],pops:[],ball:null,swapped:false,over:false,ranks:[0,0],hit:0,
   curr:0,next:1,peak:0,grid:cfg.first.map(v=>Array.from(v,Number))});
  menu('run');event('start','Space • complete the rose trio')
 }
 init();menu('title');s.events=[];
 function steer(d){
  s.turn+=d;s.lane=wrap(s.lane+d);event('select')
 }
 // A connected component may straddle lane eleven and lane zero.
 function group(x,y,grid=s.grid){
  const c=grid[x][y];if(c==null)return [];
  let a=[[x,y]],seen=new Set([x+12*y]);
  for(let i=0;i<a.length;i++){
   const [p,q]=a[i];
   for(const [u,v] of [[wrap(p-1),q],[wrap(p+1),q],[p,q-1],[p,q+1]]){
    const k=u+v*12;
    if(v>=0&&grid[u][v]===c&&!seen.has(k)){seen.add(k);a.push([u,v])}
   }
  }
  return a
 }
 function predict(x,c){
  const g=s.grid.map(a=>a.slice());g[x].push(c);return group(x,g[x].length-1,g)
 }
 function reward(cells,depth){
  const value=Math.round(cells.length*100*(1+.1*(s.chain-1)+.5*depth)*(s.t>=240?2:1));
  s.tiles+=cells.length;s.score+=value;s.power=Math.min(12,s.power+Math.min(4,cells.length-1));
  for(const [x,y] of cells){s.pops.push({x,y,c:s.grid[x][y],life:.59});s.grid[x][y]=-1}
  for(let x=0;x<12;x++)s.grid[x]=s.grid[x].filter(v=>v>=0);
  if(cells.length>=4||depth>0){
   const x= cells[(cells.length/2)|0][0];
   s.drops.push({x,life:2.35,span:2.35})
  }
  return value
 }
 function refill(){
  for(const a of s.grid)a.unshift(rand(4));s.rows++;
 }
 function recover(){
  if(s.grid.some(a=>a.length>cfg.depth)){
   s.breaks++;s.hit=.7;s.chain=0;s.over=false;s.power=Math.max(0,s.power-3);
   for(const a of s.grid)if(a.length>4)a.splice(4);
   s.score=Math.max(0,s.score-950);event('miss','Overflow • shield reset −950')
  }
 }
 function settle(){
  const {x,c,wild}=s.ball;s.ball=null;
  const col=s.grid[x];col.push(c);
  let cells=group(x,col.length-1),total=0;
  if(wild)cells=col.map((v,y)=>[x,y]);
  if(cells.length>=3||wild){
   s.chain=Math.min(s.chain+1,5+s.ranks[0]*2);s.peak=Math.max(s.chain,s.peak);s.streak=6+s.ranks[0]*2;
   total=reward(cells,0);
   let combos=0,shifted=cells.slice();
   // Pull loose cells upward, then resolve any newly aligned sets.
   for(let depth=1;depth<12&&!wild;depth++){
    let found=[];
    for(const [i,start] of shifted){
     for(let j=start;j<s.grid[i].length;j++){
      const f=group(i,j);if(f.length>=3){found=f;break}
     }
     if(found.length)break
    }
    if(!found.length)break;
    shifted=shifted.concat(found);
    total+=reward(found,depth);combos++
   }
   s.waves+=combos;
   event(combos?'star':'bank',(wild?'Purge':combos?'Cascade ×'+(combos+1):'Clear '+cells.length)+'  +'+total);
  }else{
   s.miss++;s.chain=0;event('splash','Linked • add another '+cfg.names[c])
  }
  if(s.grid.reduce((n,a)=>n+a.length,0)<16){refill();refill();s.heat=Math.max(6,s.heat)}
  recover();
  if(s.tiles>=(s.ranks[0]+s.ranks[1]===0?34:100)&&s.ranks[0]+s.ranks[1]<2)menu('rig')
 }
 function launch(){
  if(s.ball)return;
  const x=s.lane;
  s.ball={x,c:s.curr,t:0,span:.33+.035*(8-s.grid[x].length),wild:s.over};
  if(s.over){s.power=0;s.over=false}
  s.curr=s.next;s.next=rand(4);s.swapped=false;event('lift')
 }
 function step(dt){
  s.t+=dt;
  for(const key of ['flash','hit','streak'])s[key]=Math.max(0,s[key]-dt);
  if(!s.streak)s.chain=0;
  for(const p of s.pops)p.life-=dt;s.pops=s.pops.filter(p=>p.life>0);
  for(const d of s.drops){
   d.life-=dt;
   if(d.life<=0){
    const delta=Math.abs(d.x-s.lane);
    if(Math.min(delta,12-delta)<=(s.ranks[1]?1:0)){
     s.caught++;s.score+=s.ranks[0]===2?600:300;s.power=Math.min(12,s.power+3);s.heat=Math.min(s.t>=240?8:16,s.heat+(s.ranks[1]===2?3:.7));event('guard','Caught • extra charge')
    }
   }
  }
  s.drops=s.drops.filter(d=>d.life>0);
  if(s.ball){s.ball.t+=dt;if(s.ball.t>=s.ball.span)settle()}
  s.heat-=dt;
  if(s.heat<=0&&!s.ball){
   refill();s.heat=14-Math.min(4,Math.floor(s.t/60))*1.75;event('select','New ring');recover()
  }
  if(s.t>=240&&s.t-dt<240){event('star','Whiteout • double points');s.heat=Math.min(7,s.heat)}
 }

 function options(){
  switch(s.mode){
   case 'title':return ['Play','Settings'];
   case 'settings':return [s.audio?'Mute sound':'Enable sound',s.quiet?'Full motion':'Reduce motion','Back'];
   case 'pause':return ['Resume','Settings','Restart','Exit to title'];
   case 'rig':return cfg.choices.map((b,i)=>b[s.ranks[i]]);
   case 'end':return ['Play again','Exit to title'];
   default:return []
  }
 }
 function control(k){
  if(k==='pause'){
   if(s.mode==='pause')menu('run');else if(s.mode==='run')menu('pause');else if(s.mode==='settings')menu(s.from);
   return
  }
  if(k==='restart'){init();return}
  if(s.mode==='run'){
   if(k==='left'||k==='right')steer(k==='left'?-1:1);
   if(k==='go')launch();
   if(k==='swap'&&!s.swapped){[s.curr,s.next]=[s.next,s.curr];s.swapped=true;event('select','Colors swapped')}
   if(k==='purge'){
    if(s.power===12){s.over=!s.over;event('star',s.over?'Purge armed':'Purge saved')}
    else event('select','Purge • '+s.power+' of 12')
   }
   return
  }
  const n=options().length;
  if(k==='next'||k==='prev'){s.choice=(s.choice+(k==='next'?1:n-1))%n;event('select');return}
  if(k!=='go')return;
  let i=s.choice;
  if(s.mode==='settings'){
   if(i===0)s.audio=!s.audio;else if(i===1)s.quiet=!s.quiet;else menu(s.from);
   event('select');return
  }
  if(s.mode==='rig'){
   const ability=options()[i];s.ranks[i]++;
   menu('run');event('upgrade',ability);return
  }
  if(s.mode==='end'){if(i===0)init();else{init();menu('title')}return}
  if(i===1){s.from=s.mode;menu('settings')}
  else if(i===3){init();menu('title')}
  else if(i===2||s.mode==='title')init();else menu('run')
 }
 function tick(dt){
  if(!['run','pause','rig','settings'].includes(s.mode)||s.mode==='settings'&&s.from==='title')return;
  let rem=clamp(dt,0,420-s.wall);s.wall+=rem;
  while(rem>1e-7&&s.t<300-1e-7){
   if(s.mode!=='run'){
    const n=Math.min(rem,120-s.rest);s.rest+=n;rem-=n;
    if(s.rest>=120-1e-7){if(s.mode==='rig')control('go');else menu('run')}
    continue
   }
   const sub=Math.min(1/60,rem,300-s.t);
   step(sub);rem-=sub
  }
  if(s.t>=300-1e-7||s.wall>=420-1e-7){
   s.t=300;s.best=Math.max(s.score,s.best);menu('end');event('end')
  }
 }
 return {s,control,init,options,predict,group,tick,cfg}
}
