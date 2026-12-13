// Run only inside the inventory verified by the host. The player keeps its
// existing origin-local score table and sound / effects preferences.
export async function mount(container,{signal,cabinet=false}){
  signal.throwIfAborted();
  if(!container.isConnected||container.childNodes.length)throw Error('Empty mount required');
  async function read(name){
    const r=await fetch(new URL(name,import.meta.url),{signal,redirect:'error',cache:'no-store'});
    if(!r.ok)throw Error('Game data unavailable');
    return r.json();
  }
  const game=await read('game.nexus');
  if(game.id!=='NXA-000007'||game.version!=='0.2.0'||game.startScene!=='gates.json'||!game.scenes.includes(game.startScene))throw Error('Wrong game');
  const scene=await read(game.startScene);
  if(scene.entry!=='tide.html'||scene.session!=='session.mjs'||![scene.entry,scene.session].every(path=>game.assets.includes(path)))throw Error('Incomplete installation');
  const frame=document.createElement('iframe');
  frame.dataset.rift=cabinet?'cabinet':'web';frame.title='Rift Runner';
  frame.allow='autoplay; fullscreen; gamepad';frame.style.cssText='display:block;border:0;width:100%;height:100%';
  let timer,disposed=false;
  function dispose(){
    if(disposed)return;
    disposed=true;clearTimeout(timer);
    signal.removeEventListener('abort',dispose);
    frame.remove()
  }
  try{
    signal.throwIfAborted();
    const view=await new Promise((resolve,reject)=>{
      const cancel=()=>reject(new DOMException('Cancelled','AbortError'));
      signal.addEventListener('abort',cancel,{once:true});
      const until=performance.now()+16000;
      function poll(){
        if(signal.aborted)return;
        const api=frame.contentWindow?.RiftRunner;
        if(api?.canvas){signal.removeEventListener('abort',cancel);resolve(api);return}
        if(performance.now()>until){signal.removeEventListener('abort',cancel);reject(Error('Unable to start Rift Runner'));return}
        timer=setTimeout(poll,45)
      }
      frame.src=new URL(scene.entry,import.meta.url).href;
      container.append(frame);poll()
    });
    signal.throwIfAborted();signal.addEventListener('abort',dispose,{once:true});
    if(!cabinet)frame.focus();
    return {canvas:view.canvas,dispose,snapshot:()=>view.snapshot(),drive:pad=>{if(!disposed&&cabinet)view.drive(pad)}}
  }catch(error){dispose();throw error}
}
