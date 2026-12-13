export function mountMarch(T,root,cfg,notify,cabinet=false){
 const {s,labels,key,roles,tick,branches}=pilgrimage(cfg),stage=garden(T,root,cfg);
 const bag=new AbortController(),held=new Set(),opt={signal:bag.signal};
 const hud=document.createElement('div');
 hud.style.cssText='position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;font:600 clamp(12px,1.5vw,20px) system-ui;color:#ffdfbf';
 if(!cabinet)root.append(hud);
 let last=performance.now(),raf,signature='',audio,t=0,drag;
 const detail=()=>{
  switch(s.mode){
   case 'title':return 'Steal fire from three crypts. Return to the blue well. More flames draw faster pursuit. Step through red seals.';
   case 'role':return ['Heal with every offering','Recover Raven Step faster','Banish nearby ghosts on every step'][s.choice];
   case 'rites':return s.choice?['Widen the circle that stuns hunters','Banish every hunter inside the ring'][s.ranks[1]]:['Travel further and recharge faster','Master the longest and fastest step'][s.ranks[0]];
   case 'pause':return roles[s.role]+' · '+s.score+' points';
   case 'options':return 'Ritual bells and pursuit warnings';
   case 'result':return s.score+' points · '+s.visits+' offerings · '+roles[s.role]+' · '+s.ranks.map((v,i)=>v?branches[i][v-1]:'').filter(Boolean).join(' + ');
  }
 };
 function cue(event){
  if(!s.chimes||!window.AudioContext)return;
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
  const notes={warn:[165,146],bank:[392,587,784],steal:[659,988],hit:[146,98],step:[294],rite:[330,440,554],start:[220,330,440],end:[523,392,330,262],banish:[880]};
  for(const [i,hz] of (notes[event.kind]||[]).entries()){
   const o=audio.createOscillator(),v=audio.createGain(),at=audio.currentTime+i*.095;
   o.type=event.kind==='hit'?'triangle':'sine';o.frequency.setValueAtTime(hz,at);
   v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(.054,at+.012);v.gain.exponentialRampToValueAtTime(.0001,at+.56);
   o.connect(v);v.connect(audio.destination);o.start(at);o.stop(at+.6)
  }
 }
 function input(action){key(action);if(s.mode!=='run')held.clear();paint()}
 const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 function paint(){
  for(const event of s.events.splice(0))cue(event);
  const plays=s.mode==='run',rest=Math.ceil(120-(s.pause||0)),left=Math.ceil(300-(s.t||0));
  const heading={title:'Blood Maiden',role:'Choose your path',rites:'Choose a rite',pause:'Intermission',options:'Settings',result:s.score>=cfg.target?'Crown of embers':'Dawn at the well'}[s.mode];
  const isBreak=s.mode==='pause'||s.mode==='rites'||s.mode==='options'&&s.prior==='pause';
  const line=isBreak?'Pause '+time(rest)+(rest<=10?' • resuming soon':''):(s.score||0)+' / '+cfg.target+'   •   '+time(left)+'   •   '+('♥'.repeat(s.hp||4));
  const hint=plays?(s.t>=240?'DOUBLE  ·  ':'')+(s.seals.some(a=>a.age<1.04)?'Evade red seals • use Raven Step':s.hint?s.tip:cfg.realms[s.realm]+'   •   '+s.carry.length+' flames')+'   /   '+(s.charge?'Step '+s.charge.toFixed(1):'Step ready'):'';
  const menu=plays?null:{title:heading,detail:detail(),labels:labels(),choice:s.choice};
  const sig=JSON.stringify([menu,line,hint]);if(signature===sig)return;signature=sig;
  notify(line,hint,menu);
  if(cabinet)return;
  const bar=(text,top)=>{const b=document.createElement('div');b.textContent=text;b.style.cssText='position:absolute;'+top+':2%;max-width:92%;text-align:center;background:#100a19ea;border:1px solid #83624c;padding:.45em 1em;letter-spacing:.05em';hud.append(b)};
  hud.replaceChildren();bar(line,'top');
  if(plays){bar(hint,'bottom');return}
  const panel=document.createElement('section');
  panel.style.cssText='background:linear-gradient(#291420fa,#100b17fa);border:1px solid #b88c60;box-shadow:0 0 0 5px #170d17,0 20px 100px #09050deb;padding:2.8vh 4vw;text-align:center;width:min(420px,75%);pointer-events:auto;max-height:74%;overflow:auto';
  const tag=document.createElement('small');tag.textContent='✦   THE RAVEN WELL   ✦';tag.style.cssText='letter-spacing:.24em;color:#e5a665;font-size:.67em';
  const h=document.createElement('h1');h.textContent=heading;h.style.cssText='font:normal clamp(24px,4.2vw,54px) Georgia;color:#ffe4c3;margin:1vh 0';
  const sub=document.createElement('p');sub.textContent=menu.detail;sub.style.cssText='font:normal 0.91em/1.45 Georgia;color:#dbc2bd;min-height:2.7em;margin:1vh auto 2.4vh';
  panel.append(tag,h,sub);
  menu.labels.forEach((name,i)=>{
   const b=document.createElement('button');b.textContent=name;b.style.cssText='cursor:pointer;width:100%;padding:1.1vh;margin:.42vh auto;display:block;font:600 1em Georgia;letter-spacing:.05em;color:#fff2dc;border:1px solid '+(s.choice===i?'#f7bf80;background:#942a43':'#654652;background:#251421');
   b.onclick=()=>{s.choice=i;input('act')};panel.append(b)
  });
  hud.append(panel);bar('Arrows to move  ·  Space to step or choose  ·  P to pause','bottom')
 }
 const directions={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
 window.addEventListener('keydown',e=>{
  const k=e.code;if(!directions[k]&&!['Space','Enter','KeyP','KeyR'].includes(k))return;
  e.preventDefault();if(e.repeat)return;
  if(directions[k]){if(s.mode==='run')held.add(k);else input(directions[k].reduce((a,b)=>a+b)>0?'next':'prev')}
  else if(k==='KeyP'||cabinet&&k==='KeyR')input('pause');
  else if(k==='KeyR')restart();else input('act')
 },opt);
 window.addEventListener('keyup',e=>held.delete(e.code),opt);
 window.addEventListener('blur',()=>{held.clear();drag=null;if(s.mode==='run')input('pause')},opt);
 stage.canvas.onpointerdown=e=>{
  if(s.mode!=='run')return;
  const rect=stage.canvas.getBoundingClientRect();
  if(e.clientX>rect.left+.67*rect.width){input(e.clientY<rect.top+rect.height*.18?'pause':'act');return}
  stage.canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,z:e.clientY,u:0,v:0}
 };
 stage.canvas.onpointermove=e=>{if(drag?.id===e.pointerId){drag.u=e.clientX-drag.x;drag.v=e.clientY-drag.z}};
 stage.canvas.onpointercancel=stage.canvas.onpointerup=e=>{if(e.pointerId===drag?.id)drag=null};
 function restart(){if(s.role==null)return;s.mode='role';s.choice=s.role;held.clear();drag=null;input('act')}
 function frame(now){
  let x=0,z=0;
  for(const code of held){x+=directions[code][0];z+=directions[code][1]}
  if(drag&&Math.hypot(drag.u,drag.v)>8){x=drag.u;z=drag.v}
  const delta=Math.max(0,(now-last)/1000);last=now;
  tick(delta,x,z);if(s.mode!=='run')held.clear();if(s.mode==='run')t+=delta;
  paint();stage.draw(s,t);raf=requestAnimationFrame(frame)
 }
 frame(last);
 return {restart,dispose(){bag.abort();cancelAnimationFrame(raf);audio?.close();stage.dispose();hud.remove()}}
}
