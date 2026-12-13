// Scoped to this reviewed package. Mount only through a host that has verified its bytes.
export async function mount(container,{signal,cabinet=false}){
 signal.throwIfAborted();
 if(!container.isConnected||container.childNodes.length)throw Error("Empty game container required");
 const base=new URL("./",import.meta.url);
 const json=async path=>{
  const r=await fetch(new URL(path,base),{signal,redirect:"error"});
  if(!r.ok)throw Error("Cannot load "+path);
  return r.json()
 };
 const d=await json("game.nexus");
 if(d.id!=="NXA-000006"||d.version!=="0.5.0"||d.startScene!=="circuit.json"||!d.scenes.includes(d.startScene))throw Error("Unexpected circuit");
 const scene=await json(d.startScene);
 if(scene.session!=="session.mjs"||scene.entry!=="index.html"||![scene.session,scene.entry].every(x=>d.assets.includes(x)))throw Error("Invalid circuit files");
 const frame=document.createElement("iframe"),canvas=document.createElement("canvas");
 canvas.width=960;canvas.height=540;
 const ctx=canvas.getContext("2d");
 frame.title="Knockout Circuit";frame.style.cssText="display:block;border:0;width:100%;height:100%";
 const entry=new URL("index.html",base);
 if(cabinet)entry.searchParams.set("cabinet","1");
 let disposed=false,timer,anim,motion,active;
 function dispose(){
  if(disposed)return;
  disposed=true;clearTimeout(timer);clearTimeout(motion);cancelAnimationFrame(anim);
  signal.removeEventListener("abort",dispose);frame.remove()
 }
 try{
  signal.throwIfAborted();
  await new Promise((resolve,reject)=>{
   const abort=()=>reject(new DOMException("Cancelled","AbortError"));
   const deadline=performance.now()+14000;
   signal.addEventListener("abort",abort,{once:true});
   function poll(){
    if(signal.aborted)return;
    if(frame.contentWindow?.KnockoutCircuit?.version==="0.5.0"){signal.removeEventListener("abort",abort);resolve();return}
    if(performance.now()>deadline){signal.removeEventListener("abort",abort);reject(Error("Startup timeout"));return}
    timer=setTimeout(poll,35)
   }
   frame.src=entry.href;container.append(frame);poll()
  });
  signal.throwIfAborted();signal.addEventListener("abort",dispose,{once:true});
  const w=frame.contentWindow,game=w.KnockoutCircuit;
  const surface=w.document.querySelector("#game"),hud=w.document.querySelector("#coach");
  function draw(){
   if(disposed)return;
   ctx.drawImage(surface,0,0,960,540);ctx.drawImage(hud,0,0,960,540);
   anim=requestAnimationFrame(draw)
  }
  if(cabinet)draw();else frame.focus();
  const emit=(code,down)=>w.dispatchEvent(new w.KeyboardEvent(down?"keydown":"keyup",{code,bubbles:true,cancelable:true}));
  function input(action,x=0,y=0){
   if(disposed)return;
   const mode=game.getUiState().mode;
   if(action==="rotate"||action==="move"){
    clearTimeout(motion);if(active)emit(active,false);
    active=Math.abs(x)>.2?(x<0?"KeyA":"KeyD"):Math.abs(y)>.2?(y<0?"ArrowUp":"ArrowDown"):null;
    if(!active)return;
    emit(active,true);motion=setTimeout(()=>{emit(active,false);active=null},mode==="campaign"?345:45);
   }else if(action==="primary"||action==="punch"){
    emit("Space",true);emit("Space",false);
    if(mode==="campaign"){
     game.setInput("punch",true);clearTimeout(timer);timer=setTimeout(()=>game.setInput("punch",false),190)
    }
   }else if(action==="pause"||action==="secondary"){
    const code=mode==="campaign"?"KeyP":"Enter";emit(code,true);emit(code,false)
   }
  }
  return {canvas:cabinet?canvas:surface,input,dispose,snapshot:()=>({...game.getUiState(),state:game.getState()})}
 }catch(e){dispose();throw e}
}
