import {mountGame,createPresentationDomain,ENGINE_PIN} from '../loose-change/engine.mjs';
import {mountScoreGame} from '../score-runtime/score-host.mjs';
const root=document.querySelector('#scene');
try{
 const response=await fetch('./scene.json.gz');
 if(!response.ok)throw Error('Scene file unavailable');
 const bytes=new Uint8Array(await response.arrayBuffer());
 const raw=bytes[0]===31&&bytes[1]===139
   ?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
   :new TextDecoder().decode(bytes);
 const scene=JSON.parse(raw);
 if(scene.title!=='Inside Line'||scene.engine?.ref!==ENGINE_PIN||scene.nativeScoreGame?.slug!=='inside-line'||scene.nativeScoreGame?.host!=='score-mechanic-host/1')throw Error('Wrong scene or Engine pin');
 root.replaceChildren();
 const handle=mountGame(root,scene,undefined,{autoStep:false});
 handle.game.pause();
 const engine=handle.game.engine;
 for(const kit of createPresentationDomain({output:{referenceAspect:16/9,frameMode:'contain',maximumPixelRatio:1.5}}))engine.installKit(kit);
 engine.n.presentation.configure({nativeSceneHost:'inside-line'});
 const resize=()=>engine.n.presentationOutput.setSurface({cssWidth:root.clientWidth,cssHeight:root.clientHeight,pixelRatio:devicePixelRatio||1});
 const observer=new ResizeObserver(resize);observer.observe(root);resize();
 const score=mountScoreGame(root,scene,'inside-line',{saveKey:'nexus-arcade-mechanic-save:inside-line:1',view:handle.view,engine});
 root.dataset.ready='true';
 if(new URLSearchParams(location.search).get('capture')==='1')globalThis.__arcadeCandidate={snapshot:score.snapshot};
}catch(e){
 const message=document.createElement('p');message.setAttribute('role','alert');message.textContent='Inside Line could not load. Reload to try again.';
 root.replaceChildren(message);console.error(e);
}
