
    (() => {
      const canvas = document.getElementById('game');
      const ctx = canvas.getContext('2d');
      const W = canvas.width, H = canvas.height;
      const lanes = [208, 292, 376], junctions = [260, 410, 560, 710], colors = ['#ff6c9b','#64e4ff','#ffd36a','#b595ff'];
      const labels = ['UP','STRAIGHT','DOWN'];
      const state = { phase:'title', score:0, combo:1, health:100, elapsed:0, spawn:0, selected:0, switches:[1,1,1,1], trains:[], sparks:[], last:0, nextId:1 };
      let raf = 0;
      const $ = (id) => document.getElementById(id);
      const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
      const rand = (a,b) => a + Math.random() * (b-a);
      function reset(){ state.phase='title';state.score=0;state.combo=1;state.health=100;state.elapsed=0;state.spawn=.35;state.selected=0;state.switches=[1,1,1,1];state.trains=[];state.sparks=[]; }
      function start(){ state.phase='playing';state.last=performance.now();$('modal').hidden=true;state.trains=[];state.elapsed=0;state.score=0;state.combo=1;state.health=100;state.spawn=.2; }
      function finish(reason){ state.phase='gameover'; $('modalTitle').textContent=reason==='time'?'Shift complete':'Station locked'; $('modalCopy').textContent=`Final score ${state.score.toLocaleString()} · Best combo ×${state.combo}. ${reason==='time'?'You kept the Moonline alive through the full shift.':'The station lost too much capacity. Reset the board and try a cleaner route.'}`; $('startBtn').textContent='Run it again';$('modal').hidden=false; }
      function pause(){ if(state.phase==='playing'){state.phase='paused';$('modalTitle').textContent='Shift paused';$('modalCopy').textContent='The trains are held in place. Reopen the board when you are ready.';$('startBtn').textContent='Resume shift';$('modal').hidden=false;}else if(state.phase==='paused'){state.phase='playing';$('modal').hidden=true;state.last=performance.now();} }
      function cycle(index){ if(state.phase!=='playing')return;state.switches[index]=(state.switches[index]+1)%3;state.selected=index; }
      function select(delta){state.selected=(state.selected+delta+4)%4;}
      function spawnTrain(){const lane=Math.floor(Math.random()*3),target=Math.floor(Math.random()*3);state.trains.push({id:state.nextId++,x:68,lane,target,speed:52+state.elapsed*.085+rand(-4,5),color:colors[target%colors.length],passed:[false,false,false,false],hit:false});}
      function damage(amount,x,y){state.health=clamp(state.health-amount,0,100);for(let i=0;i<12;i++)state.sparks.push({x,y,vx:rand(-65,65),vy:rand(-75,20),life:rand(.3,.8),color:'#ff718d'});}
      function scoreTrain(train,good){if(good){state.score+=100*state.combo;state.combo=clamp(state.combo+1,1,12);for(let i=0;i<14;i++)state.sparks.push({x:902,y:lanes[train.lane],vx:rand(-30,40),vy:rand(-45,45),life:rand(.4,.9),color:train.color});}else{state.combo=1;damage(12,900,lanes[train.lane]);}}
      function tick(dt){
        state.elapsed+=dt;state.spawn-=dt;
        if(state.spawn<=0){spawnTrain();state.spawn=clamp(1.7-state.elapsed*.0018,.72,1.7)+rand(0,.48);}
        for(const train of state.trains){train.x+=train.speed*dt;for(let i=0;i<junctions.length;i++){if(!train.passed[i]&&train.x>=junctions[i]){train.passed[i]=true;const mode=state.switches[i];if(mode===0&&train.lane>0)train.lane--;if(mode===2&&train.lane<2)train.lane++;}}}
        for(let i=0;i<state.trains.length;i++)for(let j=i+1;j<state.trains.length;j++){const a=state.trains[i],b=state.trains[j];if(!a.hit&&!b.hit&&a.lane===b.lane&&Math.abs(a.x-b.x)<30){a.hit=b.hit=true;damage(18,(a.x+b.x)/2,lanes[a.lane]);}}
        for(let i=state.trains.length-1;i>=0;i--){const train=state.trains[i];if(train.x>930){scoreTrain(train,train.lane===train.target);state.trains.splice(i,1);}}
        for(let i=state.sparks.length-1;i>=0;i--){const p=state.sparks[i];p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=100*dt;if(p.life<=0)state.sparks.splice(i,1);}
        if(state.health<=0)finish('health');else if(state.elapsed>=300)finish('time');
      }
      function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
      function draw(){
        ctx.clearRect(0,0,W,H);const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#101633');g.addColorStop(1,'#070817');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
        ctx.fillStyle='#242856';for(let i=0;i<26;i++){const x=(i*97+37)%W,y=35+(i*53)%155;ctx.globalAlpha=.28+(i%3)*.12;ctx.fillRect(x,y,2,2);}ctx.globalAlpha=1;
        ctx.fillStyle='#f4e5b5';ctx.font='700 12px system-ui';ctx.fillText('MOONLINE CENTRAL // LIVE ROUTING',24,28);ctx.fillStyle='#777ca8';ctx.font='11px system-ui';ctx.fillText('SELECT A JUNCTION · CHANGE THE FLOW · KEEP THE PLATFORM CLEAR',24,46);
        for(let i=0;i<3;i++){const y=lanes[i];ctx.strokeStyle='#373c70';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(42,y);ctx.lineTo(920,y);ctx.stroke();ctx.strokeStyle='#7c82bd';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(42,y-5);ctx.lineTo(920,y-5);ctx.moveTo(42,y+5);ctx.lineTo(920,y+5);ctx.stroke();for(let x=50;x<920;x+=32){ctx.strokeStyle='#171a3a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y-15);ctx.lineTo(x+10,y+15);ctx.stroke();}}
        for(let i=0;i<4;i++){const x=junctions[i],m=state.switches[i];ctx.strokeStyle=m===1?'#64e4ff':m===0?'#a595ff':'#ffd36a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x,lanes[1]);ctx.lineTo(x,m===0?lanes[0]:m===2?lanes[2]:lanes[1]);ctx.stroke();ctx.fillStyle='#10132b';ctx.strokeStyle=state.selected===i?'#f9f3df':'#4a4f88';ctx.lineWidth=state.selected===i?3:1;ctx.beginPath();ctx.arc(x,lanes[1],19,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle=state.selected===i?'#f9f3df':'#9aa0d5';ctx.font='700 11px system-ui';ctx.textAlign='center';ctx.fillText(String(i+1),x,lanes[1]+4);ctx.textAlign='left';}
        ctx.fillStyle='#1b1e3f';roundRect(904,150,38,276,9);ctx.fill();ctx.strokeStyle='#52588e';ctx.stroke();ctx.fillStyle='#e8d79e';ctx.font='700 10px system-ui';ctx.save();ctx.translate(930,139);ctx.rotate(-Math.PI/2);ctx.fillText('PLATFORMS',0,0);ctx.restore();
        for(const train of state.trains){const x=train.x,y=lanes[train.lane];ctx.shadowColor=train.color;ctx.shadowBlur=18;ctx.fillStyle=train.color;roundRect(x-21,y-15,42,30,8);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#f5f0db';roundRect(x-8,y-8,14,16,4);ctx.fill();ctx.fillStyle='#0b0d1e';ctx.beginPath();ctx.arc(x+13,y,3,0,Math.PI*2);ctx.fill();ctx.fillStyle=train.color;ctx.beginPath();ctx.arc(x-27,y,5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#0c0d1e';ctx.font='700 10px system-ui';ctx.fillText('→',x-5,y+4);ctx.strokeStyle=train.color;ctx.globalAlpha=.35;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-32,y);ctx.lineTo(x-75,y);ctx.stroke();ctx.globalAlpha=1;ctx.fillStyle='#f9f3df';ctx.font='700 10px system-ui';ctx.fillText(String(train.target+1),x-4,y-20);}
        for(const p of state.sparks){ctx.globalAlpha=clamp(p.life,0,1);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3);}ctx.globalAlpha=1;
        const prog=clamp(state.elapsed/300,0,1);ctx.fillStyle='#191d3d';ctx.fillRect(24,488,918,8);ctx.fillStyle='#ab8cff';ctx.fillRect(24,488,918*prog,8);ctx.fillStyle='#8c91bd';ctx.font='10px system-ui';ctx.fillText('SHIFT PROGRESS',24,514);ctx.fillText('DESTINATION LAMP = TARGET PLATFORM',730,514);
      }
      function updateUi(){ $('score').textContent=state.score.toLocaleString();$('combo').textContent=`×${state.combo}`;$('clock').textContent=`${Math.max(0,300-Math.floor(state.elapsed)/1|0)}`;const sec=Math.max(0,300-Math.floor(state.elapsed));$('clock').textContent=`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;$('health').textContent=`${Math.ceil(state.health)}%`;$('healthBar').style.width=`${state.health}%`;document.querySelectorAll('.switch-btn').forEach((button,i)=>{button.classList.toggle('selected',i===state.selected);button.querySelector('span').textContent=labels[state.switches[i]];});$('pauseBtn').textContent=state.phase==='paused'?'Resume':'Pause';}
      function frame(now){const dt=Math.min(.04,(now-state.last)/1000||0);state.last=now;if(state.phase==='playing')tick(dt);draw();updateUi();raf=requestAnimationFrame(frame);}
      document.querySelectorAll('.switch-btn').forEach((button)=>button.addEventListener('click',()=>{cycle(Number(button.dataset.switch));}));
      $('startBtn').addEventListener('click',()=>{if(state.phase==='paused')pause();else start();});$('pauseBtn').addEventListener('click',pause);$('restartBtn').addEventListener('click',()=>{reset();$('modalTitle').textContent='Moonline Express';$('modalCopy').textContent='Keep the night trains moving. Set each junction so every train reaches the platform shown on its headlamp.';$('startBtn').textContent='Start shift';$('modal').hidden=false;});
      window.addEventListener('keydown',(event)=>{if(['INPUT','BUTTON'].includes(document.activeElement.tagName)&&event.key!=='Escape')return;const key=event.key.toLowerCase();if(key>='1'&&key<='4'){cycle(Number(key)-1);return;}if(key==='arrowleft'||key==='a'){select(-1);return;}if(key==='arrowright'||key==='d'){select(1);return;}if(key==='arrowup'||key==='w'){if(state.phase==='playing'&&state.switches[state.selected]!==0)state.switches[state.selected]=0;return;}if(key==='arrowdown'||key==='s'){if(state.phase==='playing'&&state.switches[state.selected]!==2)state.switches[state.selected]=2;return;}if(key===' '||key==='enter'){event.preventDefault();cycle(state.selected);return;}if(key==='escape'||key==='p'){pause();}});
      reset();state.last=performance.now();raf=requestAnimationFrame(frame);window.MoonlineExpress={getState:()=>JSON.parse(JSON.stringify(state)),start,pause,cycle};
    })();
  