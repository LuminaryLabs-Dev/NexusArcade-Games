// Mirror the game's live SVG board only in the existing offscreen cabinet.
// Keep the document and its own simulation authoritative. Native website play
// has no canvas copy, input translation, extra timers or external dependencies.
export function connectBoard(title) {
  const board=[...document.querySelectorAll('svg')].filter(el=>el.viewBox.baseVal.width>0)
    .sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0];
  if (!board || document.querySelector('canvas')) return;
  const {width:w,height:h}=board.viewBox.baseVal;
  const screen=document.createElement('canvas');
  screen.width=960;screen.height=540;screen.hidden=true;
  screen.setAttribute('aria-hidden','true');
  document.body.append(screen);
  const c=screen.getContext('2d',{alpha:false});
  let latest='',pending=false,frame=0,stop=false,dirty=true,menu=false,cursor=0,showActions=false;
  const observer=new MutationObserver(()=>{dirty=true});
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true});
  const box=(x,y,width,height,color)=>{c.fillStyle=color;c.fillRect(x,y,width,height)};
  function label(line,x,y,size,color,max){
    c.font='600 '+size+'px system-ui';c.fillStyle=color;c.textAlign='left';c.fillText(line,x,y,max)
  }
  const clean=v=>(v||'').trim().replace(/\s+/g,' ');
  const actions=()=>[...document.querySelectorAll('button:not(:disabled)')].filter(a=>a.getClientRects().length);
  const choices=()=>actions().map(a=>clean(a.innerText)||a.getAttribute('aria-label')||a.id);
  const status=()=>[...new Set([...document.querySelectorAll('#phase,#status,#timer,#score,#message,#feedback,[role="status"]')].filter(a=>a.getClientRects().length).map(a=>clean(a.textContent)).filter(Boolean))].join('  ·  ');
  function paint(img){
    box(0,0,960,540,'#111b2a');
    label(title,22,32,23,'#fcdda9',380);
    label('Stick: move     A: space     B: enter     Hold B + stick: actions',420,31,17,'#b7dcca',520);
    const scale=Math.min(954/w,406/h),x=(960-w*scale)/2,y=249-h*scale/2;
    const bg=getComputedStyle(board).backgroundColor;
    box(x,y,w*scale,h*scale,bg==='rgba(0, 0, 0, 0)'?getComputedStyle(document.body).backgroundColor:bg);
    c.drawImage(img,x,y,w*scale,h*scale);
    let line=status()||clean(document.querySelector('main p,p')?.textContent);
    label(line.slice(0,88),20,488,21,'#fcfbef',920);
    label(line.length>88?line.slice(88,184):choices().join('   /   ').slice(0,120),20,522,18,'#9bdad3',920);
    if(showActions){
      const opts=choices();box(160,215,640,104,'#0c1c2fee');
      label(opts.length?('◀    '+opts[cursor%opts.length]+'    ▶'):'No actions available',192,257,23,'#ffe3ad',556);
      label('A to select   ·   Release B to return',192,297,18,'#b4ffe4',530)
    }
    if(!screen.dataset.live)screen.dataset.live='true';
  }
  const styles=[...document.querySelectorAll('style')].map(t=>t.textContent).join('\n');
  function capture(){
    if(!dirty||pending||stop)return;
    dirty=false;
    const svg=board.cloneNode(true);
    svg.querySelectorAll('script,foreignObject,image').forEach(n=>n.remove());
    const scale=Math.min(960/w,414/h);
    svg.setAttribute('width',String(Math.round(w*scale)));
    svg.setAttribute('height',String(Math.round(h*scale)));
    svg.style.cssText='width:'+Math.round(w*scale)+'px;height:'+Math.round(h*scale)+'px;border:none;max-width:none';
    const style=document.createElementNS('http://www.w3.org/2000/svg','style');
    style.textContent=styles;svg.prepend(style);
    const xml=new XMLSerializer().serializeToString(svg);
    const key=xml+status()+showActions+cursor+choices().join('|');
    if(key===latest)return;
    const img=new Image();pending=true;
    const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml;charset=utf-8'}));
    img.onload=()=>{try{if(!stop){paint(img);latest=key}}finally{URL.revokeObjectURL(url);pending=false}};
    img.onerror=()=>{pending=false;URL.revokeObjectURL(url)};
    img.src=url;
  }
  let prior=-100;
  function tick(t){
    if(stop)return;
    if(t-prior>=48){capture();prior=t}
    frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick);
  const dirs={KeyA:'ArrowLeft',KeyD:'ArrowRight',KeyW:'ArrowUp',KeyS:'ArrowDown'};
  const translated=new Set();
  let sending=false;
  function send(type,key){
    sending=true;
    try{document.body.dispatchEvent(new KeyboardEvent(type,{code:key,key:key==='Space'?' ':key,bubbles:true,cancelable:true}))}
    finally{sending=false}
  }
  function input(e){
    if(sending||e.isTrusted)return;
    const down=e.type==='keydown';
    if(e.code==='Enter'){
      e.stopImmediatePropagation();
      if(down){menu=true;showActions=false;cursor=0}
      else if(menu){
        if(!showActions){send('keydown','Enter');send('keyup','Enter')}
        menu=false;showActions=false;dirty=true
      }
    }else if(menu&&(dirs[e.code]||e.code==='Space')){
      e.stopImmediatePropagation();
      if(!down){
        if(translated.delete(e.code))send('keyup',dirs[e.code]);
        return
      }
      const opts=actions(),n=Math.max(1,opts.length);
      if(e.code==='Space')opts[cursor%n]?.click();
      else cursor=(cursor+(['KeyA','KeyW'].includes(e.code)?-1:1)+n)%n;
      showActions=true;dirty=true
    }else if(e.code==='Space'){
      e.stopImmediatePropagation();
      send(e.type,'Space')
    }else if(dirs[e.code]){
      e.stopImmediatePropagation();
      if(down)translated.add(e.code);else translated.delete(e.code);
      send(e.type,dirs[e.code])
    }
  }
  for(const event of ['keydown','keyup'])window.addEventListener(event,input,true);
  window.addEventListener('pagehide',()=>{
    stop=true;observer.disconnect();cancelAnimationFrame(frame);
    for(const event of ['keydown','keyup'])window.removeEventListener(event,input,true);
    screen.remove()
  },{once:true});
}
