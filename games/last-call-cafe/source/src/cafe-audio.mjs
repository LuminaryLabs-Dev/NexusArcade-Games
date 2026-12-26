// Original score is decoded once and looped sample-accurately; no network service.
export function createCafeAudio(){
 let ctx=null,master,music,filter,track=null,pending=null,muted=false,active=false,exterior=false,paused=false,events=0,lastError=null,preset=0;
 function gain(){
  if(!ctx)return;const at=ctx.currentTime;
  master.gain.setTargetAtTime(muted?0:.78,at,.08);
  music.gain.setTargetAtTime(!active?.0:(paused?.10:exterior?.25:.63)*[1,.42,0][preset],at,.24);
  filter.frequency.setTargetAtTime(exterior?1040:6700,at,.21);
 }
 async function unlock(){
  try{
   if(!ctx){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    ctx=new Audio();master=ctx.createGain();music=ctx.createGain();filter=ctx.createBiquadFilter();
    filter.type='lowpass';filter.Q.value=.14;music.gain.value=0;music.connect(filter);filter.connect(master);master.connect(ctx.destination);gain();
   }
   if(ctx.state==='suspended')await ctx.resume();
   if(!track&&!pending){
    const uri=new URL('../audio/lights-across-the-lane.ogg',import.meta.url);
    pending=fetch(uri).then(r=>{if(!r.ok)throw Error('Score not available');return r.arrayBuffer();}).then(x=>ctx.decodeAudioData(x)).then(buffer=>{
     track=ctx.createBufferSource();track.buffer=buffer;track.loop=true;track.connect(music);track.start();gain();
    }).catch(e=>{lastError=String(e.message||e);pending=null;});
   }
  }catch(e){lastError=String(e.message||e);}
 }
 function tap(kind){
  if(!ctx||ctx.state!=='running')return;
  const seq={open:[[287,.07,.12],[434,.16,.075]],prep:[[181,.11,.075],[435,.06,.035]],wrong:[[92,.08,.10]],serve:[[330,.10,.10],[445,.20,.11],[602,.27,.09]],bell:[[811,.22,.11],[1211,.21,.07],[1619,.28,.03]],rail:[[137,.14,.055]],railReady:[[992,.08,.065]],upgrade:[[292,.10,.08],[387,.17,.07],[537,.25,.06]],close:[[294,.32,.08],[352,.45,.07],[586,.60,.04]],door:[[140,.23,.055],[236,.15,.033]]}[kind];
  if(!seq)return;events++;
  for(const [f,t,n] of seq){const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime;
   o.type=kind==='wrong'?'triangle':'sine';o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(f*.96,at+t*.75);
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(n,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+t);
   o.connect(g).connect(master);o.start(at);o.stop(at+t+.035);
  }
 }
 return {unlock,tap,cycleLevel(v){preset=v;gain();},
  mix(v){if(v.active===active&&v.exterior===exterior&&v.paused===paused)return;({active,exterior,paused}=v);gain();},
  mute(v){muted=v;gain();},
  snapshot(){return {state:ctx?.state??'locked',loop:Boolean(track?.loop),seconds:track?.buffer.duration??0,events,muted,preset,exterior,error:lastError};},
  close(){if(ctx&&ctx.state!=='closed')void ctx.close();}};
}
