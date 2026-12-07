import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const engineRoot=process.env.NEXUS_ENGINE_ROOT;
if(!engineRoot)throw Error('Set NEXUS_ENGINE_ROOT to the pinned Nexus Engine source checkout.');
const {SceneProject,newBinding}=await import(pathToFileURL(resolve(engineRoot,'kits/simulation/configured-scene-runtime-kit/project.js')));
const pass=Number(process.env.PASS||3),p=new SceneProject(),ids={};p.create('Counterweight');
p.updateMeta(m=>{m.world={id:'counterweight',name:'Freight lift house'};m.scenes[0].name='From floor to roof';Object.assign(m.settings.scene,{seconds:300,goal:2,bounds:12,mode:'proximity',rolling:true,gravity:18,killY:-2.4,acceleration:10,jumping:false,followCamera:false,ocean:false});});
const palettes={frame:[.082,.103,.126,1],pad:[.33,.46,.48,1],floor:[.32,.22,.14,1],iron:[.15,.19,.21,1],staff:[.78,.71,.45,1],clear:[.53,.82,.63,1],play:[.91,.48,.115,1]};
for(const [id,baseColor] of Object.entries(palettes))p.execute([{id:'material.set',args:{id,content:{baseColor,roughness:.72}}}]);
function obj(key,name,kind,t,s,m,b={}){
 const id=p.addObject(kind,null,{material:m,name,binding:b}),old=p.nodes().find(n=>n.id===id);
 p.editNode(id,{transform:{...old.transform,translation:t,scale:s}});
 ids[key]={id,t,s};return id;
}
const box=(k,n,t,s,m,b)=>obj(k,n,'box',t,s,m,b);
const deck=(k,n,x,y,z,w,l)=>box(k,n,[x,y-.32,z],[w,.64,l],'floor',{collider:true});
deck('launch','Low dock',-1.85,0,4.02,2.18,3.04);
deck('middle','Maintenance gallery',0,1.28,.54,6.1,2.20);
deck('roof','Upper dispatch',1.64,2.59,-4.06,2.57,3.18);
const a=-1.85,b=1.64;
box('lift1','Stage 1 brass lift',[a,-.16,1.79],[1.67,.32,1.48],'pad',{collider:true,movingPlatform:true,travel:[0,1.28,0],travelSeconds:2.8,pauseSeconds:2.25});
box('lift2','Stage 2 brass lift',[b,1.12,-1.55],[1.67,.32,1.98],'pad',{collider:true,movingPlatform:true,travel:[0,1.31,0],travelSeconds:3.35,pauseSeconds:2.65});
obj('puck','Maintenance puck','sphere',[a,.285,4.00],[.54,.54,.54],'play',{identity:true,player:true,collider:false,speed:3.75});
const cam=obj('camera','Diagonal shaft camera','camera',pass>=3?[0,11.9,12.7]:[0,13.6,15],[1,1,1],null);
p.editNode(cam,{transform:p.nodes().find(o=>o.id===cam).transform},{...newBinding(),camera:true,fov:44});
for(const [key,x,y,z] of [['stamp1',a,1.56,.50],['stamp2',b,2.87,-3.55]])obj(key,'Inspection stamp '+key.slice(-1),'sphere',[x,y,z],[.44,.44,.44],'staff',{collectible:true,points:1});
box('checkpoint','Center gallery tie-down',[-.1,1.30,.46],[.84,.042,.84],'clear',{checkpoint:true});
box('finish','Operator roof socket',[b,2.62,-4.88],[1.42,.058,.86],'clear',{finish:true});
box('water','Black flooded shaft',[0,-1.93,-.25],[8.5,.12,12.4],'frame');
for(const [x,z,y,j] of [[a,1.79,.0,1],[b,-1.55,1.28,2]])for(const d of [-1,1]){
 box('tower'+j+d,'Lift guide post',[x+d*.95,y+.57,z],[.15,2.88,.24],'iron');
 if(pass>=2)for(const h of [0,1.29])box('mark'+j+d+h,'Dock-level witness',[x+d*.866,y+h+.06,z],[.096,.106,.34],'staff');
}
if(pass>=2)for(const [k,x,y,z] of [['one',a,.012,2.69],['two',b,1.294,-.46],['end',b,2.603,-4.65]])for(let i=-1;i<=1;i++)box('stripe'+k+i,'Approach grip',[x+i*.28,y,z],[.175,.024,.11],'staff');
if(pass>=3){
 const n=await p.importGLB(read('models/shaft-frontage.glb'));assert.equal(n,12);
}
const scene={...p.gameData(),sceneFormat:'nexusengine.configured-scene/1',engine:{repository:'LuminaryLabs-Dev/NexusEngine',ref:'491677d17082ef5567eb3368b629e4f5b2468bfd'}};
write('generated/scene.json',JSON.stringify(scene));
write('generated/scene-ids.json',JSON.stringify(ids,null,2));
const descriptor=JSON.parse(read('descriptor-base.nexus'));
descriptor.id='NXA-999908';descriptor.title='Counterweight';descriptor.saveNamespace='fixture-counterweight-local-only';
if('name' in descriptor)descriptor.name='Counterweight';if('slug' in descriptor)descriptor.slug='counterweight';
write('generated/game.nexus',JSON.stringify(descriptor,null,2)+'\n');
