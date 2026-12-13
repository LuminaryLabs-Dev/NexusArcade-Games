import {rainTable} from './rain.mjs';
const button=document.getElementById('play');
button.disabled=true;
const loading=new AbortController();
window.addEventListener('pagehide',()=>loading.abort(),{once:true});
try{
async function read(url){
  const response=await fetch(new URL('../'+url,import.meta.url));
  if(!response.ok)throw Error('Missing '+url);
  return response.json();
}
const game=await read('game.nexus');
if(game.id!=='NXA-000012'||!game.scenes.includes(game.startScene))throw Error('Invalid Arboria package');
const world=await read(game.startScene);
if(world.id!=='arboria'||world.entry!=='src/main.mjs'||!game.assets.includes(world.entry))throw Error('Invalid planet scene');
const {boot}=await import('./main.mjs');
const rainPrices=await rainTable(world.rain,loading.signal);
loading.signal.throwIfAborted();
boot({...world,rainPrices},game.saveNamespace);
button.disabled=false;

}catch(error){
 if(!loading.signal.aborted){
   button.textContent='Scene unavailable · Reload';
   button.disabled=false;
   button.onclick=()=>location.reload();
   console.error(error);
 }
}
