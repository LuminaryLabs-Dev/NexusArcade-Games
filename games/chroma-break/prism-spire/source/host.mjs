export function mountPrism(T,root,cfg,notify,cabinet=false){
 const game=prism(cfg),{s,control,options}=game,stage=spire(T,root,game);
 const bag=new AbortController(),held=new Set(),opt={signal:bag.signal};
 const hud=document.createElement('div'),panel=document.createElement('section');
 hud.style.cssText='position:absolute;inset:0;pointer-events:none;font:700 clamp(12px,1.4vw,20px) system-ui;color:#fffce8;display:grid;place-items:center';
 if(!cabinet)root.append(hud);
 let last=performance.now(),raf,signature='',audio,t=0,drag,actionId;
 const record='nexus-arcade:chroma-break:prism-spire:v1';
 try{s.best=Math.max(0,Number(localStorage.getItem(record))||0)}catch{}
 const detail=()=>{
  switch(s.mode){
   case 'title':return 'Turn the spire and launch into the center lane. Connect three matching symbols to clear them. Catch falling diamonds for charge. Reach '+cfg.target+' in five minutes.';
   case 'rig':return s.choice?['Catch diamonds one lane to either side','Catches delay new rings for three seconds'][s.ranks[1]]:['Longer streaks with higher bonuses','Max chain of nine. Double catch points.'][s.ranks[0]];
   case 'pause':return time(Math.ceil(300-s.t))+' left • '+s.tiles+' cleared • '+s.score+' points';
   case 'settings':return 'Symbols distinguish colors. Reduce motion for instant turns and shorter trails.';
   case 'end':return [s.score+' points',s.tiles+' cleared',s.waves+' cascades','Best '+s.best,...s.ranks.map((v,i)=>v?cfg.choices[i][v-1]:'')].filter(Boolean).join(' • ');
  }
 };
 function cue(kind){
  if(kind==='end'){try{localStorage.setItem(record,String(s.best))}catch{}}
  if(!s.audio||!window.AudioContext)return;
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
  const notes={start:[220,330,440,554],bank:[330,494,659],star:[659,988,1319],miss:[138,86],guard:[262,196],lift:[262,392,523],splash:[156],upgrade:[330,440,554,659],select:[415],end:[440,554,659,880]};
  for(const [i,hz] of (notes[kind]||[]).entries()){
   const o=audio.createOscillator(),v=audio.createGain(),at=audio.currentTime+i*.075;
   o.type=['miss','splash'].includes(kind)?'triangle':'sine';o.frequency.setValueAtTime(hz,at);
   if(kind==='lift')o.frequency.exponentialRampToValueAtTime(hz*1.96,at+.18);
   v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(.052,at+.012);v.gain.exponentialRampToValueAtTime(.0001,at+.51);
   o.connect(v);v.connect(audio.destination);o.start(at);o.stop(at+.53)
  }
 }
 function input(k){control(k);paint()}
 const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 const box=(edge)=>{let el=document.createElement('div');el.style.cssText='position:absolute;'+edge+';background:#141331ee;border-radius:12px;padding:.54em 1em;max-width:93%;text-align:center;font-variant-numeric:tabular-nums';hud.append(el);return el};
 const score=box('top:2%'),banner=box('bottom:3%');
 const pause=document.createElement('button');
 pause.style.cssText='pointer-events:auto;position:absolute;top:2%;right:2%;cursor:pointer;color:#fff;background:#141331e0;border:1px solid #fff8;border-radius:11px;padding:.62em .84em;font:inherit';
 score.style.maxWidth='76%';score.style.fontSize='clamp(10px,1.38vw,20px)';pause.textContent='Ⅱ';pause.setAttribute('aria-label','Pause');pause.onclick=()=>input('pause');hud.append(pause,panel);
 panel.style.cssText='pointer-events:auto;color:#fffdeb;background:linear-gradient(155deg,#30245ffb,#100e27fa);border:1px solid #8d82e8;box-shadow:0 14px 70px #04233c88;padding:clamp(12px,3vh,32px) clamp(18px,3.1vw,44px);border-radius:24px;width:min(420px,77%);text-align:left;max-height:71%;overflow:auto';
 function paint(){
  for(const kind of s.events.splice(0))cue(kind);
  const plays=s.mode==='run',rest=Math.ceil(120-s.rest),left=Math.ceil(300-s.t);
  const title={title:'Prism Spire',rig:'Choose a circuit',pause:'Intermission',settings:'Settings',end:s.score>=cfg.target?'Prism mastered':'Signal lost'}[s.mode];
  const isBreak=['pause','rig'].includes(s.mode)||s.mode==='settings'&&s.from==='pause';
  const line=isBreak?'Pause '+time(rest)+(rest<=10?' • resuming soon':''):s.score+' / '+cfg.target+'  ·  '+time(left)+'  ·  Lane '+(s.lane+1)+'  ·  '+s.tiles+' clear';
  const tip=matchMedia('(pointer:coarse)').matches?'Swipe to turn or tap sides • Center to launch • ↑ swap • ↓ purge':'← → Turn   /   Space launch   /   ↑ Swap   /   ↓ Purge';
  const hint=(s.t>=240?'DOUBLE • ':'')+(s.flash?s.note:s.heat<2.5?'New ring incoming':s.drops.length?'Catch the falling diamond':cabinet?cfg.phase[Math.min(4,Math.floor(s.t/60))]+' • ↑ swap ↓ purge':tip);
  const menu=plays?null:{title,heading:title,detail:detail(),labels:options(),choice:s.choice};
  const sig=JSON.stringify([line,hint,menu]);if(signature===sig)return;signature=sig;
  notify(line,hint,menu);
  if(cabinet)return;
  score.textContent=line;pause.hidden=!plays;
  banner.textContent=tip;
  if(plays)banner.textContent=hint;
  banner.style.backgroundColor=s.hit?'#8b2442':'#141331ee';
  panel.hidden=plays;
  if(plays){if(panel.childNodes.length)panel.replaceChildren();return}
  const tag=document.createElement('small');tag.textContent='CHROMA BREAK';tag.style.cssText='color:#7cf3ff;font-size:.7em;letter-spacing:.21em';
  const h=document.createElement('h1');h.textContent=title;h.style.cssText='margin:.1em 0;font:italic 900 clamp(28px,5vw,67px)/1 system-ui;letter-spacing:-.06em;color:#ffe4f3';
  const sub=document.createElement('p');sub.textContent=menu.detail;sub.style.cssText='font:500 .94em/1.42 system-ui;color:#d1ebf3;margin:.9em 0';
  panel.replaceChildren(tag,h,sub);
  menu.labels.forEach((name,i)=>{
   const b=document.createElement('button');b.textContent=name;b.style.cssText='cursor:pointer;width:100%;padding:.63em;margin:.15em auto;display:block;font:700 .94em system-ui;border-radius:11px;border:0;'+(s.choice===i?'background:#51e4ff;color:#122440':'background:#413677;color:#ffffff');
   b.onclick=()=>{s.choice=i;input('go')};panel.append(b)
  })
 }
 let repeat=0;const dirs={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,KeyW:-1,KeyS:1,ArrowUp:-1,ArrowDown:1};
 window.addEventListener('keydown',e=>{
  const k=e.code;if(!dirs[k]&&!['Space','Enter','KeyP','KeyR','Escape'].includes(k))return;
  if(k==='Escape')return;
  e.preventDefault();if(e.repeat)return;
  if(dirs[k]){if(s.mode==='run'){
    if(['KeyW','ArrowUp','KeyS','ArrowDown'].includes(k))input(dirs[k]<0?'swap':'purge');
    else {held.add(k);repeat=.34;input(dirs[k]<0?'left':'right')}
   }else input(dirs[k]===1?'next':'prev')}
  else if(k==='KeyP'||cabinet&&k==='KeyR')input('pause');
  else if(k==='KeyR')input('restart');else input('go')
 },opt);
 window.addEventListener('keyup',e=>{held.delete(e.code);if(['Space','Enter'].includes(e.code))input('up')},opt);
 window.addEventListener('blur',()=>{held.clear();drag=null;if(s.mode==='run')input('pause')},opt);
 stage.canvas.onpointerdown=e=>{
  if(s.mode!=='run')return;
  const rect=stage.canvas.getBoundingClientRect(),w=Math.min(rect.width,rect.height*16/9);
  stage.canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,u:(e.clientX-rect.left-rect.width/2)/w,moved:false}
 };
 stage.canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId||s.mode!=='run')return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dy)>36&&Math.abs(dy)>Math.abs(dx)){input(dy<0?'swap':'purge');drag=null;return}
  if(Math.abs(dx)>32){input(dx>0?'right':'left');drag.x=e.clientX;drag.moved=true}
 };
 stage.canvas.onpointercancel=()=>{drag=null};
 stage.canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  if(!drag.moved&&s.mode==='run')input(Math.abs(drag.u)<.205?'go':drag.u<0?'left':'right');
  drag=null
 };
 function restart(){held.clear();drag=null;input('restart')}
 let beat=-1;
 function frame(now){
  const dt=Math.max(0,(now-last)/1000);last=now;
  if(held.size&&s.mode==='run'){
   repeat-=dt;
   if(repeat<=0){repeat=.112;control(dirs[[...held].at(-1)]<0?'left':'right')}
  }
  game.tick(dt);
  if(s.mode!=='run'){held.clear();drag=null}else{
   t+=dt;
   const pulse=Math.floor(s.t*(s.t<240?3.33:4));
   if(s.audio&&audio&&beat!==pulse){
    beat=pulse;
    const base=[110,146.83,164.81,130.81,110,130.81,164.81,98][Math.floor(beat/8)%8];
    const k=beat%8,v=audio.createGain(),o=audio.createOscillator(),at=audio.currentTime;
    o.frequency.value=base*[1,2,3,4,1,3,6,3][k];o.type=k%4?'sine':'triangle';
    v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(k%4?.012:.022,at+.028);v.gain.exponentialRampToValueAtTime(.0001,at+.52);
    o.connect(v);v.connect(audio.destination);o.start(at);o.stop(at+.55)
   }
  }
  paint();stage.draw(s.mode==='title'?now/1800:t);raf=requestAnimationFrame(frame)
 }
 frame(last);
 return {restart,dispose(){bag.abort();cancelAnimationFrame(raf);audio?.close();stage.dispose();hud.remove()}}
}
