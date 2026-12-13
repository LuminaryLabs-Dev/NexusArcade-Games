// Call once per frame, after the world renderer has consumed the same simulation tick.
export function drawCue(ctx,state,mode,cabinet,choice,labels,paused){
  const [left,right]=state.fighters;
  const box=(x,y,w,h,color='#081114e8')=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,9);ctx.fill();
  };
  const type=(copy,x,y,size,color='#ffedb0',align='center')=>{
    ctx.font='900 '+size+'px system-ui,sans-serif';ctx.fillStyle=color;
    ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(copy,x,y);
  };
  ctx.save();
  ctx.setTransform(ctx.canvas.width/960,0,0,ctx.canvas.height/540,0,0);
  if(cabinet&&mode!=='campaign'){
    box(0,0,960,540,'#080a10bf');
    type('KNOCKOUT CIRCUIT',480,82,40);
    type(labels.title,480,160,27,'#fff');
    labels.options.forEach((text,i)=>{
      const selected=i===choice;
      box(220,212+i*68,520,54,selected?'#ffd35b':'#071016');
      type(text,480,240+i*68,23,selected?'#141314':'#e4efe6')
    });
    type('STICK  Select     A  Confirm',480,466,21,'#fbf9dc')
  }
  if(mode==='campaign'){
    if(cabinet){
      box(15,12,930,77);
      for(const [i,f] of state.fighters.entries()){
        const x=i?595:35;
        type(f.name.toUpperCase(),x,40,20,'#fff','left');
        box(x,60,330,10,'#36424c');
        box(x,60,330*f.hp/f.maxHp,10,i?'#fe764c':'#ffde56')
      }
      type((state.bossIndex+1)+' / 5',480,51,23);
    }
    const brace=left.braced,ready=left.breakTicks>0;
    const danger=right.tell>0||right.windupTicks>0||right.punchTicks>6;
    let cue,fill='#142625e6',ink='#f3ffc9';
    if(paused){cue=cabinet?'PAUSED   ·   B TO RESUME':'PAUSED   ·   PRESS P OR TAP RESUME'}
    else if(state.phase==='countdown')cue='TAP LEFT ON THE FLASH TO BLOCK';
    else if(state.phase==='roundover')cue=state.winner===0?'KNOCKOUT':'DOWN';
    else if(brace){cue='BRACED';fill='#8bfff2';ink='#082533'}
    else if(danger){cue='◀  TAP LEFT  ·  BLOCK';fill='#ffb142';ink='#180f12'}
    else if(ready){cue='COUNTER   ·   PUNCH NOW';fill='#76ffe0';ink='#09212a'}
    else if(state.bossIndex>1){cue='ARMORED   ·   BLOCK TO BREAK GUARD'}
    else if(right.x-left.x>left.range)cue='MOVE RIGHT TO GET IN RANGE';
    else cue=cabinet?'A   ·   PUNCH':'PUNCH';
    ctx.font='900 20px system-ui,sans-serif';
    const width=Math.max(160,ctx.measureText(cue).width+42);
    box(480-width/2,465,width,47,fill);
    type(cue,480,489,20,ink);
    if(ready&&!danger&&!paused&&!brace&&state.phase==='fight')box(480-width/2,515,width*left.breakTicks/76,4,'#76ffe0');
  }
  ctx.restore();
}
