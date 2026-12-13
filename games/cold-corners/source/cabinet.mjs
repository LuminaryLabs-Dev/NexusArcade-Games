// Render the current accessible game state into a cabinet surface. Website
// players keep the original DOM. Only the underlying game's controls mutate it.
export function connectBoard(title){
 title=title.split(' | ')[0];
 const screen=document.createElement('canvas');
 screen.hidden=true;screen.width=960;screen.height=540;
 screen.setAttribute('aria-hidden','true');document.body.append(screen);
 const c=screen.getContext('2d',{alpha:false}),get=id=>document.getElementById(id);
 const buttons=()=>[...document.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length);
 const clean=x=>(x||'').trim().replace(/\s+/g,' ');
 const read=b=>clean(b?.getAttribute('aria-label')||b?.innerText||b?.textContent);
 const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 function label(text,x,y,size,max,color='#fff2df',align='left'){
  c.fillStyle=color;c.font='600 '+size+'px system-ui';c.textAlign=align;c.fillText(text,x,y,max)
 }
 let cursor=0,dirty=true,frame;
 function grid(el,columns,x,y,w,h,selected){
  const items=[...el.children],dx=w/columns,dy=h/Math.ceil(items.length/columns);
  items.forEach((b,i)=>{
   const l=x+(i%columns)*dx,t=y+Math.floor(i/columns)*dy,s=getComputedStyle(b);
   const marked=b.matches('[aria-pressed=true],.selected,.preview,.current');
   fill(l,t,dx-4,dy-4,b===selected?'#50ffe5':marked?'#ffbf4d':b.hasAttribute('data-reach')?'#9fda6e':s.borderTopColor);
   let bg=s.backgroundColor;if(bg==='rgba(0, 0, 0, 0)')bg='#52435d';
   fill(l+3,t+3,dx-10,dy-10,bg);
   const mid=l+(dx-4)/2,baseline=t+dy/2;
   let lines=b.innerText.trim().split(/\n+/).filter(Boolean);
   if(el.id==='grid'||el.id==='shelves')lines=read(b).split(/, /);
   if(el.id==='board'&&columns===6)lines=[(b.matches('.current')?'● ':'')+clean(b.innerText)];
   if(b.matches('.witness')||el.id==='witnesses')lines=[clean(b.innerText)];
   if(!lines.length&&b.matches('.hole'))lines=['○'];
   const size=Math.max(12,Math.min(25,dy/(lines.length+1)));
   lines.slice(0,4).forEach((v,j)=>label(v,mid,baseline+(j-(lines.length-1)/2+.32)*size,size,dx-18,s.color,'center'));
   if(b===selected)fill(l+4,t+dy-10,dx-12,5,'#50ffe5');
  })
 }
 function draw(){
  const all=buttons();cursor=(cursor+all.length)%Math.max(1,all.length);
  const current=all[cursor];
  fill(0,0,960,540,'#111932');label(title,22,35,25,380,'#ffcc86');
  label('Stick: choose    A: select    B: next    Hold B + stick: move',432,34,17,501,'#99f4ed');
  if(get('tray')){
   grid(get('tray'),5,26,61,912,113,current);
   const witnesses=[...get('witnesses').querySelectorAll('button')];
   witnesses.forEach((b,i)=>{
    const step=226/Math.ceil(witnesses.length/2),y=184+step*Math.floor(i/2),x=26+458*(i%2);
    fill(x,y,448,step-4,b===current?'#126c70':b.matches('[aria-pressed=true]')?'#78475d':'#273455');
    label(clean(b.innerText),x+12,y+step/2+4,18,422);
   })
  }else if(get('table')){
   label('Print bed',54,70,20,350);label('Target proof',522,70,20,350);
   grid(get('paper'),4,54,85,380,320,current);grid(get('target'),4,522,85,380,320,current)
  }else if(get('shelves')){
   grid(get('shelves'),3,33,60,898,283,current);grid(get('orders'),3,33,353,898,66,current)
  }else if(get('grid')){
   grid(get('grid'),4,33,60,898,246,current);grid(get('rack'),3,33,316,898,97,current)
  }else grid(get('board'),get('brush')?6:5,144,52,680,359,current);
  const info=['read','step','next','count','status','result','meter'].map(k=>clean(get(k)?.innerText)).filter(Boolean);
  label(info.join('  ·  '),26,447,19,906);
  fill(22,463,916,61,'#234362');
  label('◀   '+(cursor+1)+' / '+all.length+'     '+(read(current)||current?.id||'')+'   ▶',480,501,23,873,'#98fff1','center');
  if(!screen.dataset.live)screen.dataset.live='true'
 }
 const observer=new MutationObserver(()=>{dirty=true});
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true});
 function tick(){if(dirty){dirty=false;draw()}frame=requestAnimationFrame(tick)}
 tick();
 let held=false,moved=false;
 const dirs={KeyA:'ArrowLeft',KeyW:'ArrowUp',KeyD:'ArrowRight',KeyS:'ArrowDown'};
 function input(e){
  if(e.isTrusted||!(e.code in dirs||['Enter','Space'].includes(e.code)))return;
  e.stopImmediatePropagation();
  const down=e.type==='keydown';
  const opts=buttons(),n=Math.max(1,opts.length);
  if(e.code==='Enter'){
   if(down){held=true;moved=false}
   else{if(held&&!moved)cursor=(cursor+1)%n;held=false}
  }else if(down&&e.code==='Space'){
   const b=opts[cursor];b?.click();cursor=Math.max(0,buttons().indexOf(b))
  }else if(down&&held){
   moved=true;const key=dirs[e.code];
   for(const type of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(type,{key,code:key,bubbles:true,cancelable:true}))
  }else if(down)cursor=(cursor+n+(['KeyA','KeyW'].includes(e.code)?-1:1))%n;
  dirty=true
 }
 for(const ev of ['keydown','keyup'])window.addEventListener(ev,input,true);
 window.addEventListener('pagehide',()=>{observer.disconnect();cancelAnimationFrame(frame);for(const ev of ['keydown','keyup'])window.removeEventListener(ev,input,true);screen.remove()},{once:true})
}
