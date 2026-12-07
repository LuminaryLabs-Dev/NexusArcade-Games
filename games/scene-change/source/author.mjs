import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const engineRoot=process.env.NEXUS_ENGINE_ROOT;
if(!engineRoot)throw Error('Set NEXUS_ENGINE_ROOT to the pinned Nexus Engine source checkout.');
const {SceneProject,newBinding}=await import(pathToFileURL(resolve(engineRoot,'kits/simulation/configured-scene-runtime-kit/project.js')));
const pass=Number(process.env.PASS||4),p=new SceneProject(),ids={};p.create('Scene Change');
p.updateMeta(m=>{m.world={id:'scene-change',name:'Backstage fly loft'};m.scenes[0].name='Last call for cues';Object.assign(m.settings.scene,{seconds:300,goal:4,bounds:7,mode:'proximity',rolling:false,jumping:false,gravity:18,acceleration:15,followCamera:false,ocean:false});});
const C={deck:[.167,.103,.052,1],floor:[.28,.20,.13,1],pads:[.97,.78,.43,1],side:[.15,.21,.23,1],bronze:[.76,.48,.20,1],gate:[.60,.13,.07,1],ink:[.046,.046,.061,1]};
for(const [id,baseColor] of Object.entries(C))p.execute([{id:'material.set',args:{id,content:{baseColor,roughness:.67}}}]);
const ob=(key,n,shape,t,s,m,b={})=>{const id=p.addObject(shape,null,{name:n,material:m,binding:b}),o=p.nodes().find(x=>x.id===id);p.editNode(id,{transform:{...o.transform,translation:t,scale:s}});ids[key]={id,t,s};return id;};
const b=(k,n,t,s,m,p)=>ob(k,n,'box',t,s,m,p);
b('base','Solid raised wooden stage',[0,-.26,0],[9.55,.52,10.5],'deck'); // nonrolling stage plane, not a horizontal wall
b('stage','Scene shift strip',[0,.004,-.35],[2.30,.014,8.10],'floor');
ob('actor','Brass cue trolley','sphere',[0,.40,3.92],[.76,.76,.76],'bronze',{identity:true,player:true,collider:false,speed:3.55});
const cam=ob('camera','Gallery box view','camera',[0,11.2,13.0],[1,1,1],null);
p.editNode(cam,{transform:p.nodes().find(o=>o.id===cam).transform},{...newBinding(),camera:true,fov:42});
for(const x of [-4.70,4.70])b('edge'+x,'Fly loft side rail',[x,.33,0],[.18,.66,10.48],'ink',{collider:true});
for(const z of [-5.19,5.19])b('wall'+z,'Theatre end rail',[0,.28,z],[9.6,.56,.17],'ink',{collider:true});
for(const x of [-1.22,1.22])b('wing'+x,'Fixed wing partition',[x,.54,-.66],[.16,1.08,5.35],'side',{collider:true});
for(const [i,x,z] of [[1,-3.52,1.19],[2,-2.46,-.33],[3,-3.54,-2.1],[4,-2.43,-3.55]]) {
 b('side'+i,'Backstage cue '+i,[x,.30,z],[.31,.31,.31],'pads',{collectible:true,points:1});
 b('inlay'+i,'Backstage cue inlay',[x,.014,z],[.82,.022,.46],'side');
}
for(const [i,x,z,w] of [[1,-3.88,.53,1.30],[2,-2.18,-1.09,1.63],[3,-3.91,-2.88,1.27]])b('baffle'+i,'Scene wagon '+i,[x,.32,z],[w,.64,.26],'side',{collider:true});
if(pass>=3)assert.equal(await p.importGLB(read('models/stagehouse.glb')),25);
const blank=p.nodes().find(x=>x.name==='Scenic flat blank');
for(const [i,z,period,pause] of [[1,.95,1.42,.93],[2,-1.48,1.57,.65]]){
 const t=[0,pass===1?2.42:.58,z],scale=[2.02,1.16,.28],binding={collider:true,movingPlatform:pass>=2,travel:[0,1.84,0],travelSeconds:period,pauseSeconds:pause};
 if(pass<3) {
  b('flat'+i,'Lifting scenery flat '+i,t,scale,'gate',binding);
  for(const x of [-1.15,1.15])b('post'+i+x,'Fly frame post',[x,1.4,z],[.14,2.8,.23],'floor');
 } else {
  const id=i===1?blank.id:p.duplicate(blank.id),o=p.nodes().find(x=>x.id===id);
  p.editNode(id,{name:'Lifting scenery flat '+i,transform:{...o.transform,translation:t}},{...newBinding(),...binding});
  ids['flat'+i]={id,t,s:scale};
 }
 for(let x=-.91;x<1.01;x+=.254)b('wait'+i+x,'Daylight wait-line stripe',[x,.018,z+.52],[.14,.030,.085],'pads');
 b('cue'+i,'Stage cue '+i,[0,.30,z-.86],[.48,.39,.42],'pads',{collectible:true,points:2});
}
b('finish','Callboard handoff strip',[0,.015,-4.31],[1.6,.033,.64],'bronze',{finish:true});
const scene={...p.gameData(),sceneFormat:'nexusengine.configured-scene/1',engine:{repository:'LuminaryLabs-Dev/NexusEngine',ref:'491677d17082ef5567eb3368b629e4f5b2468bfd'}};
write('generated/scene.json',JSON.stringify(scene));write('generated/scene-ids.json',JSON.stringify(ids,null,2));
write('generated/game.nexus',read('descriptor-base.nexus'));
