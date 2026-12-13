export function mountHive(T,root,cfg,notify,cabinet=false){
 const game=forage(cfg),{s,control,options}=game,stage=meadow(T,root,game);
 const bag=new AbortController(),held=new Set(),opt={signal:bag.signal};
 const hud=document.createElement('div'),panel=document.createElement('section');
 hud.style.cssText='position:absolute;inset:0;pointer-events:none;font:700 clamp(12px,1.4vw,20px) system-ui;color:#fffce8;display:grid;place-items:center';
 if(!cabinet)root.append(hud);
 let last=performance.now(),raf,signature='',audio,t=0,drag,actionId;
 const record='nexus-arcade:bumble-beez:honey-waltz:v1';
 try{s.best=Math.max(0,Number(localStorage.getItem(record))||0)}catch{}
 const detail=()=>{
  switch(s.mode){
   case 'title':return 'Fly to blooms. Fly home with pollen. Match three of a kind or collect all three types. Dash through rain. Bank '+cfg.target+' in five minutes. Grow at 3 and 7 deliveries.';
   case 'rig':return s.choice?['Fly faster and dash more often','Fastest flight. Sunlit flowers refresh dash.'][s.ranks[1]]:['Carry four flowers and reach farther','Carry five. All deliveries earn 25% extra.'][s.ranks[0]];
   case 'pause':return time(Math.ceil(300-s.t))+' left • '+s.trips+' trips • '+s.score+' honey';
   case 'settings':return 'A soft chime signals pollen. A falling note means rain. Reduced motion softens wingbeats and hides trails.';
   case 'end':return s.score+' honey • '+s.trips+' trips • '+s.sets+' sets • Best '+s.best+' • '+s.ranks.map((v,i)=>v?cfg.choices[i][v-1]:'').filter(Boolean).join(' + ');
  }
 };
 function cue(kind){
  if(kind==='end'){try{localStorage.setItem(record,String(s.best))}catch{}}
  if(!s.audio||!window.AudioContext)return;
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
  const notes={start:[294,440,587],bank:[494,740],star:[659,988,1319],miss:[138,86],guard:[262,196],lift:[262,392,523],splash:[156],upgrade:[330,440,554,659],select:[415],end:[587,494,440,587]};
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
 const box=(edge)=>{let el=document.createElement('div');el.style.cssText='position:absolute;'+edge+';background:#193b3aee;border-radius:12px;padding:.54em 1em;max-width:93%;text-align:center;font-variant-numeric:tabular-nums';hud.append(el);return el};
 const score=box('top:2%'),banner=box('bottom:3%');
 const pause=document.createElement('button');
 pause.style.cssText='pointer-events:auto;position:absolute;top:2%;right:2%;cursor:pointer;color:#fff;background:#193b3ae0;border:1px solid #fff8;border-radius:11px;padding:.62em .84em;font:inherit';
 score.style.maxWidth='76%';score.style.fontSize='clamp(10px,1.38vw,20px)';pause.textContent='Ⅱ';pause.setAttribute('aria-label','Pause');pause.onclick=()=>input('pause');hud.append(pause,panel);
 panel.style.cssText='pointer-events:auto;color:#fffdeb;background:linear-gradient(155deg,#285344fb,#102630fa);border:1px solid #87e1d2;box-shadow:0 14px 70px #04233c88;padding:clamp(12px,3vh,32px) clamp(18px,3.1vw,44px);border-radius:24px;width:min(420px,77%);text-align:left;max-height:71%;overflow:auto';
 function paint(){
  for(const kind of s.events.splice(0))cue(kind);
  const plays=s.mode==='run',rest=Math.ceil(120-s.rest),left=Math.ceil(300-s.t);
  const title={title:'Honey Waltz',rig:'Grow your hive',pause:'Intermission',settings:'Settings',end:s.score>=48000?'Royal harvest':s.score>=38000?'Golden hive':s.score>=cfg.target?'Queen of the pond':'Nightfall'}[s.mode];
  const isBreak=['pause','rig'].includes(s.mode)||s.mode==='settings'&&s.from==='pause';
  const line=isBreak?'Pause '+time(rest)+(rest<=10?' • resuming soon':''):s.score+' / '+cfg.target+'  ·  '+time(left)+'  ·  Pollen '+s.bag.length+'/'+game.capacity()+'  ·  '+(s.cool?'Dash '+Math.ceil(s.cool):'Dash ready');
  const tip=s.bag.length===game.capacity()?'Full • Return to hive':s.bag.length?s.bag.map(k=>cfg.names[k]).join(' + '):s.t<13?'Fly to a flower and back':cfg.phase[Math.min(4,Math.floor(s.t/60))]+' • Dash through rain';
  const hint=(s.t>=240?'DOUBLE  ·  ':'')+(s.flash?s.note:tip)+(s.bag.length?'   /   Home +'+game.worth().points:'');
  const menu=plays?null:{title,heading:title,detail:detail(),labels:options(),choice:s.choice};
  const sig=JSON.stringify([line,hint,menu]);if(signature===sig)return;signature=sig;
  notify(line,hint,menu);
  if(cabinet)return;
  score.textContent=line;pause.hidden=!plays;
  banner.textContent=plays?hint:matchMedia('(pointer:coarse)').matches?'Drag left side to steer • Tap right to dash':'WASD fly   /   Space to choose or dash   /   P pause';
  banner.style.backgroundColor=s.hit?'#832c25':s.boost?'#6f4400ed':'#193b3aee';
  panel.hidden=plays;
  if(plays){panel.replaceChildren();return}
  const tag=document.createElement('small');tag.textContent='BUMBLE BEEZ';tag.style.cssText='color:#79f6d5;font-size:.7em;letter-spacing:.21em';
  const h=document.createElement('h1');h.textContent=title;h.style.cssText='margin:.1em 0;font:italic 900 clamp(28px,5vw,67px)/1 system-ui;letter-spacing:-.06em;color:#fff1bc';
  const sub=document.createElement('p');sub.textContent=menu.detail;sub.style.cssText='font:500 .94em/1.42 system-ui;color:#d1ebf3;margin:.9em 0';
  panel.replaceChildren(tag,h,sub);
  menu.labels.forEach((name,i)=>{
   const b=document.createElement('button');b.textContent=name;b.style.cssText='cursor:pointer;width:100%;padding:.63em;margin:.15em auto;display:block;font:700 .94em system-ui;border-radius:11px;border:0;'+(s.choice===i?'background:#ffc450;color:#122440':'background:#336756;color:#ffffff');
   b.onclick=()=>{s.choice=i;input('go')};panel.append(b)
  })
 }
 const dirs={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,KeyW:-1,KeyS:1,ArrowUp:-1,ArrowDown:1};
 window.addEventListener('keydown',e=>{
  const k=e.code;if(!dirs[k]&&!['Space','Enter','KeyP','KeyR','Escape'].includes(k))return;
  if(k==='Escape')return;
  e.preventDefault();if(e.repeat)return;
  if(dirs[k]){if(s.mode==='run')held.add(k);else input(dirs[k]===1?'next':'prev')}
  else if(k==='KeyP'||cabinet&&k==='KeyR')input('pause');
  else if(k==='KeyR')input('restart');else input('go')
 },opt);
 window.addEventListener('keyup',e=>{held.delete(e.code);if(['Space','Enter'].includes(e.code))input('up')},opt);
 window.addEventListener('blur',()=>{held.clear();drag=null;if(s.mode==='run')input('pause')},opt);
 stage.canvas.onpointerdown=e=>{
  if(s.mode!=='run')return;
  const rect=stage.canvas.getBoundingClientRect();
  stage.canvas.setPointerCapture(e.pointerId);
  if(e.clientX>rect.left+.66*rect.width){actionId=e.pointerId;input('go')}
  else drag={id:e.pointerId,x:e.clientX,y:e.clientY,u:0,v:0}
 };
 stage.canvas.onpointermove=e=>{if(drag?.id===e.pointerId){drag.u=(e.clientX-drag.x)/42;drag.v=(e.clientY-drag.y)/42}};
 stage.canvas.onpointercancel=stage.canvas.onpointerup=e=>{if(e.pointerId===drag?.id)drag=null;if(e.pointerId===actionId){actionId=null;input('up')}};
 function restart(){held.clear();drag=null;input('restart')}
 let beat=-1;
 function frame(now){
  let x=drag?.u||0,z=drag?.v||0;
  for(const k of held)if(['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(k))x+=dirs[k];else z+=dirs[k];
  const dt=Math.max(0,(now-last)/1000);last=now;
  game.tick(dt,x,z);
  if(s.mode!=='run'){held.clear();drag=null}else{
   t+=dt;
   const pulse=Math.floor(s.t*(s.t<240?2.08:2.55));
   if(s.audio&&audio&&beat!==pulse){
    beat=pulse;
    const base=[196,146.83,164.81,130.81,196,164.81,146.83,146.83][Math.floor(beat/6)%8];
    const k=beat%6,v=audio.createGain(),o=audio.createOscillator(),at=audio.currentTime;
    o.frequency.value=base*[1,3,2.5,1.5,2,3][k];o.type=k%3?'sine':'triangle';
    v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(k%3?.012:.022,at+.028);v.gain.exponentialRampToValueAtTime(.0001,at+.52);
    o.connect(v);v.connect(audio.destination);o.start(at);o.stop(at+.55)
   }
  }
  paint();stage.draw(s.mode==='title'?now/1800:t);raf=requestAnimationFrame(frame)
 }
 frame(last);
 return {restart,dispose(){bag.abort();cancelAnimationFrame(raf);audio?.close();stage.dispose();hud.remove()}}
}
