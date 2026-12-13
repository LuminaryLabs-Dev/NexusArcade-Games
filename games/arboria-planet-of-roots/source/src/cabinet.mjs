// The rooftop screen receives the game canvas only. Composite the essentials
// inside the same WebGL framebuffer so they survive stream capture.
import * as T from '../vendor/three/three.module.js';
export const embedded=window.frameElement?.classList.contains('arcade-game')===true;
export const tools=['Find soil','Next tree','Water','Rain','Pause'];

export function makeOverlay(menu){
  const canvas=document.createElement('canvas');
  canvas.width=960;canvas.height=540;
  const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,2);
  camera.position.z=1;
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map,transparent:true,depthTest:false,depthWrite:false})));
  function label(text,y,size=24,color='#fff'){
    ctx.font='bold '+size+'px system-ui';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(text,480,y,915);
  }
  let prior='';
  const draw=(renderer,s)=>{
    const c=s.cells[s.selectedCell],tree=s.species[s.selectedSpecies];
    const task=c.unlocked?(c.isWater?'Ocean':c.treeId!==null?'Occupied':'Plant '+tree.name+' · '+tree.cost):c.neighbors.some(i=>s.cells[i].unlocked)?'Claim · 15':'Out of reach';
    const key=[menu.index,task,s.mode,s.score,Math.ceil(s.remaining),s.energy,s.missionIndex,tree.name,s.raining,s.events.at(-1)?.message].join('|');
    if(key!==prior){
      prior=key;ctx.clearRect(0,0,960,540);ctx.fillStyle='#041426ed';
      ctx.fillRect(0,0,960,78);ctx.fillRect(0,458,960,82);
      if(s.mode==='play'){
        label('ARBORIA    /    '+Math.ceil(s.remaining)+'s     ·     '+s.energy+' sun     ·     '+s.score+' pts     ·     '+s.trees.length+' trees',31,24,'#aeffda');
        label(s.currentMission?.label??'Complete',64,23);
        if(menu.index===-1){
          label(task+'     /     '+tree.name+(s.raining?'     ·     RAIN':''),489,24,'#ffda77');
          label('Stick   Rotate        A   Act        B   Tools',523);
        }else{
          label('‹   '+(menu.index===3?'Rain · '+s.rainCost+' sun':tools[menu.index])+'   ›',490,27,'#ffda77');
          label('Stick   Choose        A   Use        B   Back',523);
        }
        const event=s.events.at(-1);
        if(event&&event.type!=='start'&&s.elapsed-event.at<1.7){
          ctx.fillStyle='#061c32e6';ctx.fillRect(0,399,960,45);label(event.message,430,22);
        }
      }else{
        label('ARBORIA    /    PLANET OF ROOTS',52,34,'#aeffda');
        label(s.mode==='title'?'Plant on gold. Expand onto mint. Connect different species.':s.mode==='pause'?'Restoration paused':(s.resultReason==='mastery'?'Planet restored':'Time expired')+'   ·   '+s.score+' points',490);
        label('A   '+({title:'Start',pause:'Resume',result:'Play again'})[s.mode],524,25,'#ffda77');
      }
      map.needsUpdate=true;
    }
    renderer.autoClear=false;renderer.render(scene,camera);renderer.autoClear=true;
  };
  draw.dispose=()=>{
    map.dispose();
    scene.children[0].geometry.dispose();
    scene.children[0].material.dispose();
  };
  return draw;
}
