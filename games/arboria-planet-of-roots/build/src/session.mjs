// For a host that has already verified this package and granted module execution.
// Scope the UI, controls, save adapter and renderer to one mounted scene.
import {boot} from './main.mjs';
import {rainTable} from './rain.mjs';
const active=new WeakSet();
export async function mount(container,{signal,records,cabinet=false}){
  signal.throwIfAborted();
  if(active.has(container)||!container.isConnected||container.childNodes.length)throw Error('Scene needs an empty mount');
  if(typeof records?.read!=='function'||typeof records?.set!=='function')throw Error('Missing records adapter');
  active.add(container);
  const host=document.createElement('div');
  const root=host.attachShadow({mode:'closed'});
  let session,closed=false;
  function dispose(){
    if(closed)return;
    closed=true;
    signal.removeEventListener('abort',dispose);
    try{session?.dispose()}finally{host.remove();active.delete(container)}
  }
  signal.addEventListener('abort',dispose,{once:true});
  async function read(path){
    const response=await fetch(new URL('../'+path,import.meta.url),{signal});
    if(!response.ok)throw Error('Missing scene file '+path);
    return response.text();
  }
  try{
    const game=JSON.parse(await read('game.nexus'));
    if(game.id!=='NXA-000012'||game.version!=='0.2.2'||game.startScene!=='scenes/planet.json'||
       !game.scenes.includes(game.startScene)||game.saveNamespace!=='nexus-arcade:arboria-planet-of-roots:records:v1'||
       !['src/session.mjs','src/main.mjs','styles.css','index.html','scenes/rain.camel'].every(p=>game.assets.includes(p)))
      throw Error('Incompatible package');
    const world=JSON.parse(await read(game.startScene));
    if(world.id!=='arboria'||world.entry!=='src/main.mjs'||world.session!=='src/session.mjs')throw Error('Incompatible scene');
    const [css,html,rainPrices]=await Promise.all([read('styles.css'),read('index.html'),rainTable(world.rain,signal)]);
    signal.throwIfAborted();
    if(!container.isConnected||container.childNodes.length)throw Error('Scene destination changed');
    const ui=new DOMParser().parseFromString(html,'text/html').querySelector('main.app');
    if(!ui||ui.querySelector('script,iframe,object,embed'))throw Error('Invalid interface');
    const style=document.createElement('style');
    style.textContent=css.replaceAll(':root',':host').replaceAll('html,body',':host')
      .replaceAll('@media(max-','@container(max-').replaceAll('vw','cqw').replaceAll('vh','cqh')+
      ':host{display:block;container-type:size}.app{min-height:0}';
    if(cabinet)style.textContent+='.app>:not(canvas){display:none!important}';
    root.append(style,ui);
    container.append(host);
    session=boot({...world,rainPrices},game.saveNamespace,{root,embedded:cabinet,records});
    return {canvas:session.canvas,input:session.input,snapshot:session.snapshot,dispose};
  }catch(error){dispose();throw error}
}
