export function createSound(){
let ctx;
function enable(){
  if(!window.AudioContext)return;
  ctx??=new AudioContext();
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
}
function chime(type){
  if(!ctx)return;
  const notes={plant:[392,587,784],claim:[293,440],rain:[784,587,440,392],water:[660,880],mission:[392,494,587,784],reject:[147],start:[330,392,494,659]};
  notes[type]?.forEach((hz,i)=>{
    const at=ctx.currentTime+i*.067,o=ctx.createOscillator(),gain=ctx.createGain();
    o.frequency.value=hz;
    gain.gain.setValueAtTime(.001,at);
    gain.gain.exponentialRampToValueAtTime(.064,at+.012);
    gain.gain.exponentialRampToValueAtTime(.001,at+.37);
    o.connect(gain).connect(ctx.destination);o.start(at);o.stop(at+.4);
  });
}
  return {enable,chime,dispose(){if(ctx){ctx.close().catch(()=>{});ctx=null}}};
}
