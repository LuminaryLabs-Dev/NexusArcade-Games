const RULES = {
  'loose-change': { title:'Loose Change', goal:2000, seconds:300, controls:['Choose a marked aim point','Toss coin'], help:'Read the glowing cup before each toss. Bank a line for a larger payout; the bumper can redirect it.' },
  'inside-line': { title:'Inside Line', goal:1200, seconds:300, controls:['Low ledge','High ledge','Transfer','Land / Bail'], help:'Bank two starting lines, take the 300-point transfer, then build a final line. Bail loses unbanked points.' },
  'spill-kit': { title:'Spill Kit', goal:850, seconds:300, controls:['Drain A','Drain B','Drain C','Catch plate'], help:'Clear each drain once. Catch the plate before it falls to keep the clean-tray bonus.' },
  'third-bell': { title:'Third Bell', goal:1600, seconds:300, controls:['Ring Bell 1','Ring Bell 2','Ring Bell 3'], help:'Watch the lit bell and ring it. Good timing scores; every fifth perfect cue adds a streak bonus.' },
  'wet-paint': { title:'Wet Paint', goal:650, seconds:300, controls:['Tile 1–10','Exit bay'], help:'Paint each unique tile once, including the marked wet edge, then exit the bay for a clean-bay bonus.' },
};

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function createScoreSession(slug, saved=null, now=()=>Date.now()) {
  const rule=RULES[slug]; if(!rule) throw new Error('Unknown score game.');
  const state=saved?.schema===1&&saved.slug===slug?structuredClone(saved.state):{
    score:0,best:0,elapsed:0,wallElapsed:0,pauseUsed:0,status:'ready',paused:false,
    streak:0,combo:1,progress:0,round:1,unique:[],visited:[],banked:0,shots:0,aim:1,cue:0,career:0,unlocks:[],
    cleared:[],contactLog:[],trayReady:false,milestoneReached:false,event:'Ready',lastWall:now(),lastActive:now(),pauseStarted:null,backgroundPaused:false,
  };
  const emit=(kind,points=0,message='')=>{if(state.status!=='playing'||state.elapsed>=rule.seconds||state.wallElapsed>=420)return false;state.score+=points;state.career+=points;state.best=Math.max(state.best,state.score);state.event=message;state.lastAction=kind;return true};
  function progressUnlocks(){
    const earned=[];const add=(id,yes)=>{if(yes&&!state.unlocks.includes(id)){state.unlocks.push(id);earned.push(id);}};
    if(slug==='loose-change'){add('sliding-cup',state.career>=500);add('crossing-bumper',state.career>=1500);add('narrow-counter',state.career>=3000);}
    if(slug==='inside-line'){add('opposite-wall',state.career>=250);add('lit-transfer',state.career>=1000);add('tighter-bowl',state.career>=1800);}
    if(slug==='spill-kit'){add('crossed-channels',state.career>=250);add('narrow-rim',state.career>=550);add('mixed-challenge',state.career>=1000);}
    if(slug==='third-bell'){add('alternating-ropes',state.round>=2&&state.career>=400);add('crossing-ropes',state.round>=3&&state.career>=900);add('faster-cues',state.career>=2400);}
    if(slug==='wet-paint'){add('bay-two',state.round>=2&&state.score>=180);add('moving-buffer',state.round>=3&&state.score>=360);add('asymmetric-shop',state.career>=850);}
    if(earned.length)state.event+=` · Unlocked: ${earned.join(', ')}`;
  }
  function settle(t=now(),visible=true){
    if(state.status==='ready'){state.lastWall=t;return snapshot();}
    let delta=Math.max(0,(t-state.lastWall)/1000); state.lastWall=t; state.wallElapsed+=delta;
    if(state.paused){state.pauseUsed+=delta;if(state.pauseUsed>=120||state.wallElapsed>=420){state.paused=false;state.status=state.score>=rule.goal?'won':'lost';state.event=state.status==='won'?'Shift complete':'Shift ended';}}
    else if(state.status==='playing'){state.elapsed+=delta;if(state.elapsed>=rule.seconds||state.wallElapsed>=420){state.elapsed=Math.min(state.elapsed,rule.seconds);state.status=state.score>=rule.goal?'won':'lost';state.event=state.status==='won'?'Shift complete':'Time is up';}}
    if(!visible&&state.status==='playing'&&state.wallElapsed>=420){state.status=state.score>=rule.goal?'won':'lost';state.event='Wall-clock limit reached';}
    return snapshot();
  }
  function action(name,value){
    settle(); if(state.status!=='playing'||state.paused)return snapshot();
    if(name==='finish'){state.status=state.score>=rule.goal?'won':'lost';state.event=state.status==='won'?'Shift complete · objective cleared':'Shift ended · objective not reached';return snapshot();}
    switch(slug){
      case 'loose-change': {
        if(name==='aim'){state.aim=value;state.event=['Left cup','Bank rail','Jackpot cup'][value-1];break;}
        if(name==='toss'){
          if(state.shots>=10){state.event='Ten-shot round complete · restart to play again';break;}
          const n=state.shots++, aim=state.aim;
          // Bounded analytic collision at the scoring plane; this deliberately is not a claim of rigid-body physics.
          const targetLanes=[2,2,3,1,2,3,1,2,3,2],zones={1:{x:3,r:.48,name:'fixed pocket'},2:{x:0,r:.48,name:'bank cup'},3:{x:-3,r:.48,name:'sliding cup'}};
          const trajectoryX=({1:3,2:0,3:-3})[aim],zone=zones[targetLanes[n]],contact=Math.abs(trajectoryX-zone.x)<=zone.r;
          state.contactLog.push({shot:n+1,aim,target:zone.name,trajectoryX,targetX:zone.x,contact});
          if(contact){const base=aim===3?500:aim===2?250:100;const gained=base*state.combo;state.combo=clamp(state.combo+1,1,3);emit('coin-contact',gained,aim===3?`Jackpot bank · +${gained}`:aim===2?`Bank contact · +${gained}`:`Direct sink · +${gained}`);state.progress++;}
          else {state.combo=1;state.event='Miss · coin returned · multiplier reset';}
          if(state.score>=rule.goal&&!state.milestoneReached){state.milestoneReached=true;state.event='Counter clear · upgrade round still live';}
          if(state.shots>=10){state.status=state.score>=rule.goal?'won':'lost';state.event=state.status==='won'?'Ten-shot shift clear':'Ten shots · shift over';}
        } break;
      }
      case 'inside-line': {
        if(name==='bail'){state.progress=0;state.visited=[];state.banked=0;state.combo=1;state.event='Bail · unbanked line lost';break;}
        if(name==='trick'){
          if(value==='transfer'){
            if(state.progress!==0||state.score<1000||state.visited.includes('transfer')){state.event='Transfer locked · bank two starting lines first';break;}
            state.visited=['transfer'];state.progress=1;state.banked=300;state.combo=1;state.event='Transfer · +300 · build the final line';break;
          }
          const base={low:100,high:200}[value];if(state.visited.includes(value)){state.event='Same ledge · choose a different line';break;}const multiplier=state.combo;state.visited.push(value);state.progress++;state.banked+=base*multiplier;state.combo=clamp(state.combo+1,1,3);state.event=`${value} ledge · line ×${multiplier}`;break;
        }
        if(name==='land'){emit('bank',state.banked,'Line banked safely');state.progress=0;state.visited=[];state.banked=0;state.combo=1;if(state.score>=rule.goal&&!state.milestoneReached){state.milestoneReached=true;state.event='Bowl clear · tighter line still live';}}
        break;
      }
      case 'spill-kit': {
        if(name==='drain'){if(state.cleared.includes(value)||state.trayReady){state.event='Drain already cleared';break;}state.cleared.push(value);emit('clean-drain',100,`Drain ${value} cleared · +100`);state.progress++;if(state.cleared.length===3){state.trayReady=true;state.event='Three drains · catch for the clean-tray bonus or drop';}break;}
        if(name==='drop'){state.event='Plate dropped · clean-tray bonus lost';state.cleared=[];state.trayReady=false;state.round++;if(state.round>3){state.status=state.score>=rule.goal?'won':'lost';state.event='Final tray resolved · shift over';}break;}
        if(name==='catch'){if(state.trayReady){emit('clean-tray',75,'Rim catch · clean tray +75');state.cleared=[];state.trayReady=false;state.round++;if(state.round>3){state.status=state.score>=rule.goal?'won':'lost';state.event='Three trays complete';}}else state.event='Rim catch · plate saved';break;}break;
      }
      case 'third-bell': {
        if(name==='ring'){const expected=state.cue%3+1;if(Number(value)===expected){state.streak++;const bonus=state.streak===5?150:0;emit('perfect-cue',100+bonus,`Perfect · +${100+bonus}${bonus?' · fifth perfect bonus':''}`);}else{state.streak=0;emit('miss',0,`Miss · Bell ${expected} was lit`);}state.cue++;if(state.score>=rule.goal&&!state.milestoneReached){state.milestoneReached=true;state.event='Phrase clear · faster cues still ahead';}if(state.cue>=8){state.round++;state.cue=0;state.streak=0;state.event=`Phrase ${state.round-1} complete · next phrase`;}if(state.round>3){state.status=state.score>=rule.goal?'won':'lost';state.event='Three phrases complete';}break;}break;
      }
      case 'wet-paint': {
        if(name==='tile'){if(state.unique.includes(value)){state.event='Tile already painted · no repeat score';break;}state.unique.push(value);emit('tile',20,Number(value)===4?'Patterned wet edge · +20':'Fresh tile · +20');state.progress++;if(state.unique.length>=9)state.event='Nine tiles ready · exit the bay';break;}
        if(name==='exit'){if(state.unique.length<9){state.event='Need nine unique tiles before exit';break;}emit('bay-exit',100,'Clean bay exit · +100');state.round++;state.progress=0;state.unique=[];if(state.score>=rule.goal&&!state.milestoneReached){state.milestoneReached=true;state.event='Shop target reached · clear the final bay for the upgrade';}if(state.round>3){state.status=state.score>=rule.goal?'won':'lost';state.event='Three bays complete';}break;}break;
      }
    }
    if(state.score>=rule.goal&&!state.milestoneReached){state.milestoneReached=true;if(state.status==='playing')state.event='Clear milestone reached · upgrade play remains open';}
    progressUnlocks();
    return snapshot();
  }
  function start(){if(state.status==='ready'){state.status='playing';state.lastWall=now();state.event='Shift started';}return snapshot();}
  function pause(){settle();if(state.status!=='playing')return snapshot();state.paused=!state.paused;state.event=state.paused?'Paused · 120-second lease':'Back on shift';state.lastWall=now();return snapshot();}
  function restart(){Object.assign(state,{score:0,elapsed:0,wallElapsed:0,pauseUsed:0,status:'ready',paused:false,streak:0,combo:1,progress:0,round:1,unique:[],visited:[],banked:0,shots:0,aim:2,cue:0,cleared:[],trayReady:false,milestoneReached:false,event:'Ready',lastWall:now(),backgroundPaused:false});return snapshot();}
  function snapshot(){return structuredClone(state);}
  function save(){return {schema:1,slug,state:snapshot()};}
  function onVisibility(visible,t=now()){
    settle(t,visible);
    if(!visible&&state.status==='playing'&&!state.paused){state.paused=true;state.backgroundPaused=true;state.event='Backgrounded · clock continues';}
    else if(visible&&state.backgroundPaused&&state.status==='playing'){state.paused=false;state.backgroundPaused=false;state.lastWall=t;state.event='Back on shift';}
    return snapshot();
  }
  return {rule,state,snapshot,save,start,pause,restart,action,settle,onVisibility};
}

export function mountScoreGame(root,scene,slug,{saveKey='',view=null,effectsToggle=null}={}){
 const rule=RULES[slug];if(!rule||scene.nativeScoreGame?.slug!==slug||scene.nativeScoreGame?.host!=='nexus-arcade-score-host/1')throw new Error('Score scene metadata does not match the trusted host.');
 let saved=null;try{saved=saveKey?JSON.parse(localStorage.getItem(saveKey)||'null'):null;}catch{saved=null;}const game=createScoreSession(slug,saved);
 const el=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;};
 const panel=el('section','score-panel','');panel.setAttribute('aria-label',`${rule.title} game controls`);
 const hud=el('div','score-hud','');const score=el('strong','score-value','Score 0');const clock=el('span','score-clock','5:00');const event=el('p','score-event',rule.help);event.setAttribute('aria-live','polite');hud.append(score,clock,event);
 const actions=el('div','score-actions','');const footer=el('div','score-footer','');const start=el('button','score-button primary','Start shift');const pause=el('button','score-button','Pause');const finish=el('button','score-button','Finish shift');const restart=el('button','score-button','Restart');const replay=el('button','score-button','Replay view');const lowCost=el('button','score-button','Low-cost effects: off');const visualCues=el('span','score-cues','Visual cues · sound off');footer.append(start,pause,finish,restart,replay,lowCost,visualCues);
 panel.append(hud,actions,footer);root.append(panel);
 let handle=null; const render=()=>{const s=game.settle();score.textContent=`Score ${s.score} · Best ${s.best} · Career ${s.career||0}`;const left=Math.max(0,300-Math.floor(s.elapsed));clock.textContent=`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;let cue=s.event;if(s.status==='playing'&&slug==='third-bell')cue=`Bell ${s.cue%3+1} is lit · ${s.event}`;if(s.status==='playing'&&slug==='loose-change')cue=`Next parcel · ${['Direct sink','Bank rail','Jackpot cup'][[0,1,2,0,1,2,0,1,2,1][s.shots]??0]} · ${s.event}`;event.textContent=cue+(s.status==='playing'?` · Round ${s.round} · ${s.progress} moves`:s.status==='won'?' · CLEAR':s.status==='lost'?' · SHIFT OVER':'');panel.dataset.status=s.status;panel.dataset.paused=String(s.paused);pause.textContent=s.paused?'Resume':'Pause';start.textContent=s.status==='ready'?'Start shift':s.status==='won'?'Shift cleared':s.status==='lost'?'Shift over':'Shift running';finish.textContent=s.milestoneReached?'Finish shift · clear reached':'Finish shift';finish.disabled=s.status!=='playing';for(const b of actions.querySelectorAll('button')){const action=b.dataset.action,value=b.dataset.value;b.setAttribute('aria-pressed',String((slug==='loose-change'&&action==='aim'&&Number(value)===s.aim)||(slug==='third-bell'&&action==='ring'&&Number(value)===s.cue%3+1)||(slug==='wet-paint'&&action==='tile'&&s.unique.includes(Number(value)))));if(slug==='wet-paint'&&action==='tile'&&s.unique.includes(Number(value)))b.dataset.painted='true';}};
 let animation=0, replayMode=false, reduced=false;
 const cameraProfiles={
   'loose-change':{play:[-8,5,9],replay:[0,14,.01]},
   'inside-line':{play:[0,5,11],replay:[0,15,.01]},
   'spill-kit':{play:[0,14,.01],replay:[10,5,11]},
   'third-bell':{play:[0,4,12],replay:[0,12,10]},
   'wet-paint':{play:[9,10,11],replay:[0,16,.01]},
 };
 const setCamera=()=>{const camera=view?.camera,profile=cameraProfiles[slug];if(!camera||!profile)return;const position=profile[replayMode?'replay':'play'];camera.position.set(...position);camera.up.set(0,1,0);if(Math.abs(position[1])>10&&Math.abs(position[0])<.1&&Math.abs(position[2])<.1)camera.up.set(0,0,-1);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);replay.textContent=replayMode?'Play view':'Replay view';replay.setAttribute('aria-pressed',String(replayMode));};
 const animateCoin=()=>{const objectId=scene.packet?.assembly?.nodes?.find(node=>node.name==='Coin')?.id;const coin=view?.objects?.find(object=>object.userData?.id===objectId);if(!coin)return;cancelAnimationFrame(animation);const start=coin.position.clone(),end=new (coin.position.constructor)(-3,.55,0),destination=({1:[3,.55,-2],2:[0,.55,-2],3:[-3,.55,-2]})[game.state.aim];end.set(...destination);const begun=performance.now();const move=now=>{const t=Math.min(1,(now-begun)/420);coin.position.lerpVectors(start,end,t);coin.updateMatrixWorld(true);if(t<1)animation=requestAnimationFrame(move);else{const settleBack=performance.now();const back=now=>{const x=Math.min(1,(now-settleBack)/260);coin.position.lerpVectors(end,start,x);coin.updateMatrixWorld(true);if(x<1)animation=requestAnimationFrame(back);};animation=requestAnimationFrame(back);}};animation=requestAnimationFrame(move);};
 const add=(label,fn)=>{const b=el('button','score-button',label);const [actionName,actionValue]=fn();b.dataset.action=actionName;b.dataset.value=actionValue??'';b.addEventListener('click',()=>{if(game.state.status==='ready')game.start();game.action(actionName,actionValue);if(slug==='loose-change'&&actionName==='toss')animateCoin();render();});actions.append(b);};
 if(slug==='loose-change'){for(const [i,label] of ['Direct sink','Bank rail','Jackpot cup'].entries())add(label,()=>['aim',i+1]);add('Toss coin',()=>['toss']);}
 if(slug==='inside-line'){for(const k of ['low','high'])add(`${k[0].toUpperCase()+k.slice(1)} ledge`,()=>['trick',k]);add('Transfer',()=>['trick','transfer']);add('Land / bank',()=>['land']);add('Bail',()=>['bail']);}
 if(slug==='spill-kit'){for(const n of [1,2,3])add(`Clear drain ${n}`,()=>['drain',n]);add('Catch plate',()=>['catch']);add('Drop plate',()=>['drop']);}
 if(slug==='third-bell'){for(const n of [1,2,3])add(`Ring bell ${n}`,()=>['ring',n]);}
 if(slug==='wet-paint'){for(let n=1;n<=10;n++)add(n===4?'Wet edge tile 4':`Paint tile ${n}`,()=>['tile',n]);add('Exit bay',()=>['exit']);}
 setCamera(); replay.addEventListener('click',()=>{replayMode=!replayMode;setCamera();});lowCost.addEventListener('click',()=>{effectsToggle?.click();reduced=!reduced;lowCost.textContent=`Low-cost effects: ${reduced?'on':'off'}`;lowCost.setAttribute('aria-pressed',String(reduced));});
 start.addEventListener('click',()=>{game.start();render();});pause.addEventListener('click',()=>{game.pause();render();});finish.addEventListener('click',()=>{game.action('finish');render();});restart.addEventListener('click',()=>{game.restart();render();});
 const key=(e)=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Escape','KeyW','KeyA','KeyS','KeyD'].includes(e.key)||e.code==='Space'){e.stopImmediatePropagation();if(e.code==='Space'){e.preventDefault();game.start();if(slug==='loose-change')game.action('toss');else if(slug==='third-bell')game.action('ring',game.state.cue%3+1);render();}}};window.addEventListener('keydown',key,true);
 const visibility=()=>{game.onVisibility(!document.hidden);render();};document.addEventListener('visibilitychange',visibility);const timer=setInterval(()=>{render();if(saveKey)localStorage.setItem(saveKey,JSON.stringify(game.save()));},250);
 render();
 return {game,dispose(){clearInterval(timer);cancelAnimationFrame(animation);window.removeEventListener('keydown',key,true);document.removeEventListener('visibilitychange',visibility);handle?.dispose();if(saveKey)localStorage.setItem(saveKey,JSON.stringify(game.save()));panel.remove();}};
}
