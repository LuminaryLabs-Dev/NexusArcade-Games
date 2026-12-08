import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {SceneProject,newBinding} from "./engine/kits/simulation/configured-scene-runtime-kit/project.js";
const p=new SceneProject();p.create("Skip Current");
p.updateMeta(m=>{
 m.world={id:"skip-current",name:"Storm relay across a flooded workshop"};
 m.scenes[0].name="Two storm gaps";
 Object.assign(m.settings.scene,{seconds:95,goal:2,bounds:10,mode:"proximity",rolling:true,jumping:true,jumpSpeed:6.25,gravity:16,acceleration:16,followCamera:false,ocean:false,killY:-2.1});
});
const palettes={floor:[.20,.32,.34,1],wash:[.035,.12,.18,1],white:[.92,.91,.70,1],mint:[.24,.87,.69,1],amber:[1,.49,.085,1],black:[.09,.13,.15,1],red:[.55,.15,.11,1]};
for(const [id,baseColor] of Object.entries(palettes))p.execute([{id:"material.set",args:{id,content:{baseColor,roughness:.62}}}]);
let ids={};
function o(key,name,kind,t,s,m,b={}){
 const id=p.addObject(kind,null,{material:m,name,binding:b});
 const node=p.nodes().find(o=>o.id===id);
 p.editNode(id,{transform:{...node.transform,translation:t,scale:s}});ids[key]={id,t,s};return id;
}
const box=(k,n,t,s,m,b)=>o(k,n,"box",t,s,m,b);
function floor(k,x,z,w,d){box(k,k,[x,-.25,z],[w,.5,d],"floor",{collider:true});}
floor("Start dock",0,4.58,3.2,2.84);floor("Relay dock",0,.42,3.2,2.56);floor("Exit dock",0,-4.50,3.2,3.3);
box("water","Flooded trough",[0,-1.95,-.22],[8.75,.09,13],"wash");
for(const z of [3.22,1.63,-.75,-2.91]){
 for(const x of [-.82,0,.82])box("stripe"+x+z,"Raised lip stripe",[x,.032,z],[.34,.059,.13],"white");
}
o("player","Amber storm courier","sphere",[0,.29,4.56],[.55,.55,.55],"amber",{player:true,identity:true,speed:4.25});
const camera=o("camera","Centered dock camera","camera",[0,11.6,13.8],[1,1,1],null);
p.editNode(camera,{transform:p.nodes().find(x=>x.id===camera).transform},{...newBinding(),camera:true,fov:48});
for(const [n,z,y] of [[1,2.46,1.35],[2,-1.87,1.39]]){
 o("relay"+n,"High relay "+n,"sphere",[0,y,z],[.57,.57,.57],"amber",{collectible:true,points:1});
 for(const x of [-1.10,1.10])box("outline"+n+x,"Gap light",[x,0,z],[.08,.08,.80],"mint");
}
box("anchor","Relay recovery pad",[0,.03,.32],[1.35,.06,1.16],"mint",{checkpoint:true});
for(const x of [-.5,.5])box("anchorpost"+x,"Recovery twin rail",[x,.041,.32],[.078,.032,.88],"white");
box("exit","Dry transmission ring",[0,.045,-5.25],[1.95,.09,1.08],"mint",{finish:true});
if(process.env.FINISH_ART==="1"){assert.equal(await p.importGLB(read("models/skip-current-relay-arch.glb")),7);}
const scene={...p.gameData(),sceneFormat:"nexusengine.configured-scene/1",engine:{repository:"LuminaryLabs-Dev/NexusEngine",ref:"491677d17082ef5567eb3368b629e4f5b2468bfd"}};
write("build/scene.json",JSON.stringify(scene));write("review/scene-ids.json",JSON.stringify(ids));
const d={"schemaVersion": 1, "id": "NXA-000025", "version": "0.1.0", "scenes": ["scene.json"], "startScene": "scene.json", "assets": [], "inputActions": ["move-up", "move-down", "move-left", "move-right", "jump", "restart"], "saveNamespace": "nexus-arcade-skip-current", "requiredCapabilities": ["configured-scene"], "title": "Skip Current"};write("build/game.nexus",JSON.stringify(d,null,2)+"\n");
