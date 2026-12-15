// Compose a new evaluated scene from compatible Engine primitive records.
// No IO, registration, gameplay defaults from the source, or code execution.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {engineRef} from './project-package.mjs';
const copy=structuredClone;
const canonical=v=>!v||typeof v!=='object'?v:Array.isArray(v)?v.map(canonical):
 Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]));
const digest=p=>'sha256:'+createHash('sha256').update(JSON.stringify(canonical(p))).digest('hex');

export function compose(base,definition){
 const {slug,title,settings,templates,objects}=definition;
 assert.equal(base.engine.ref,engineRef);
 assert.equal(base.engine.repository,'LuminaryLabs-Dev/NexusEngine');
 assert.equal(base.sceneFormat,'nexusengine.configured-scene/1');
 assert.match(slug,/^[a-z0-9]+(-[a-z0-9]+)*$/);
 assert(title&&settings?.goal>0&&(settings.seconds==null||(Number.isFinite(settings.seconds)&&settings.seconds>0)));
 const source=base.packet,{hash,...body}=source;
 assert.equal(hash,digest(body),'Review a valid evaluated packet before selecting templates');
 const s=copy(base),p=s.packet;
 delete s.arcadeSession;
 s.title=s.sceneName=title;s.world={id:slug,name:title};s.settings=copy(settings);s.bindings=Object.create(null);
 delete p.hash;
 p.assembly.nodes=[];p.objects=[];p.presentation.objects=[];
 for(const k of ['animations','skins','images','shapes','rigs'])assert(!p[k]?.length,'Use native authoring for '+k);
 const ids=new Set(),materials=new Set(),meshes=new Set();
 let camera=0,players=0;
 for(const {id,kind,position,scale=[1,1,1],material,binding={}} of objects){
  assert.match(id,/^[a-z][a-z0-9-]*$/);assert(!ids.has(id),'Duplicate object');ids.add(id);
  for(const v of [position,scale])assert(v.length===3&&v.every(Number.isFinite));
  assert(scale.every(x=>x>0));
  const template=templates[kind];
  const n=copy(source.assembly.nodes.find(x=>x.id===template));
  assert(n&&!n.parent&&!n.skinId&&!n.rigId&&!n.shapeId,'Select an unparented static primitive');
  const o=copy(source.objects.find(x=>x.id===template));
  const [x,y,z]=position,[w,h,d]=scale;
  n.name=id;n.id=o.id=id;n.transform.translation=o.transform.position=[...position];
  n.transform.scale=o.transform.scale=[...scale];
  n.transform.rotation=o.transform.rotation=[0,0,0,1];
  n.worldMatrix=[w,0,0,0,0,h,0,0,0,0,d,0,x,y,z,1];
  if(kind==='camera'){
   assert(!n.meshId&&base.bindings[template].camera&&++camera===1);
   for(const a of [p.assembly,p.presentation]){
    const cam=a.cameras.find(t=>t.nodeId===template);assert(cam);
    a.cameras=[{...cam,nodeId:id}];
   }
  }else{
   assert(n.meshId&&n.materials.length===1&&source.materials.some(m=>m.id===material),'Select a single material mesh and valid material');
   const v=copy(source.presentation.objects.find(m=>m.id===template));
   v.id=v.transformId=id;v.materialId=o.material.descriptorId=material;
   n.materials=v.metadata.materialIds=[material];p.presentation.objects.push(v);
   materials.add(material);meshes.add(n.meshId);
  }
  const b={character:false,characterId:'',checkpoint:false,collectible:false,collider:false,controlEnabled:true,finish:false,fov:42,identity:false,movingPlatform:false,pauseSeconds:1,player:false,playerId:'',points:1,speed:4,travel:[0,0,0],travelSeconds:3,...copy(binding),camera:kind==='camera'};
  if(b.player){assert(kind!=='camera');players++;b.identity=true;b.playerId='player-'+id;b.characterId=id}
  s.bindings[id]=b;p.assembly.nodes.push(n);p.objects.push(o);
 }
 assert.equal(camera,1);if(settings.rolling)assert.equal(players,1);
 p.materials=p.materials.filter(m=>materials.has(m.id));
 for(const k of ['assets','meshes'])p[k]=p[k].filter(m=>meshes.has(m.id));
 p.source=p.source.filter(m=>materials.has(m.id)||meshes.has(m.id));
 p.hash=digest(p);return s;
}
