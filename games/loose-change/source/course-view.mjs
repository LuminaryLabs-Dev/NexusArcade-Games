import * as T from './three/three.module.js';
import {L,random,ROADS,section} from './world.mjs';
import {bakeRoads} from './road-mesh.mjs';
const pal=[
 ['#a94861','#f6a588','#4de8d1','#22162d','#3b2839'],
 ['#23666c','#73e1d2','#ffc276','#121f35','#233049'],
 ['#514379','#d89aff','#87e3ea','#1c1735','#352952'],
 ['#8d4a3f','#ffc68b','#42d9d4','#241c35','#4d2d3b'],
];
function material(col,glow=0){const m=new T.MeshStandardMaterial({color:col,roughness:.49,metalness:.13,side:T.DoubleSide});if(glow){m.emissive.set(col);m.emissiveIntensity=glow;}return m;}
export const position=(q,u=0,h=0)=>new T.Vector3(...section(q,u,h));
const quad=(buf,a,b,c,d)=>buf.push(...a,...b,...c,...a,...c,...d);
const mats={main:[material('#526079'),material('#4ff8db',.43)],low:[material('#654953'),material('#ff9473',.35)],switch:[material('#534760'),material('#eb7bc3',.28)],bank:[material('#334c63'),material('#63beff',.36)],aircut:[material('#58516e'),material('#daceff',.43)],connector:[material('#3c4e65'),material('#81e7df',.3)]};
const stripe=material('#f7c372',.2);
const exitMark=new T.MeshBasicMaterial({color:'#ffedbc',side:T.DoubleSide,toneMapped:false});
const exitBacking=new T.MeshBasicMaterial({color:'#20232a',side:T.DoubleSide,toneMapped:false});
// Direction comes from the transfer itself; incoming-only links never paint
// their destination. Place each triangle in the road's banked coordinates.
export function exitStencils(r,i){
 const marks=[];
 for(const link of r.chunk(i).links){
  const side=Math.sign(ROADS.indexOf(link.to)-ROADS.indexOf(link.from));
  for(const lead of [16,10,4]){
   const s=link.a-lead;
   if(s<2||[-1.3,0,1.3].some(d=>r.sample(s+d,link.from).void))continue;
   marks.push({s,path:link.from,side,lead,id:link.id});
  }
 }
 return marks;
}
export function buildDistrictView(root,r,assets,{showExitStencils=false}={}){
 const live=new Map();let origin=0,maxResident=0;
 const palettes=pal.map(([deck,shoulder,rim,ground,shade])=>({
  deck:material(deck),alternate:material(rim),side:material(shoulder),rail:material(rim,.26),ground:material(ground),shade:material(shade),return:material('#fdc376',.23)}));
 const geoGround=new T.BoxGeometry(1,1,1),zaxis=new T.Vector3(0,1,0);
 function bake(i){
  const cfg=r.chunk(i),m=palettes[cfg.theme],g=new T.Group(),base=i*L;g.position.z=-base+origin;g.userData.chunk=i;g.userData.district=cfg.district;
  const guideRail=[];
  function p(u,path,offset,h=0){const q=r.sample(base+u,path),v=position(q,offset,h);v.z+=base;return v.toArray();}
  for(const v of bakeRoads(r,i)){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v.positions,3));
   if(v.normals)geo.setAttribute('normal',new T.Float32BufferAttribute(v.normals,3));else geo.computeVertexNormals();
   const road=mats[v.style];
   g.add(new T.Mesh(geo,v.kind==='deck'?road[0]:v.kind==='rail'?road[1]:v.kind==='stripe'?stripe:m.side));
  }
  // Convex return bumper, visibly offset into the adjacent return pocket, not on the carrier's line.
  for(let j=0;j<18;j++){
   const f=j/18,h=(j+1)/18,s=cfg.sign,A=p(cfg.returnAt+.82*Math.sin(f*Math.PI),'main',s*(.78+f*3.6),.18+Math.sin(f*Math.PI)*.40),B=p(cfg.returnAt+.82*Math.sin(h*Math.PI),'main',s*(.78+h*3.6),.18+Math.sin(h*Math.PI)*.40);
   quad(guideRail,A,B,[B[0],B[1]+.23,B[2]],[A[0],A[1]+.23,A[2]]);
  }
  const mesh=(positions,mat)=>{if(!positions.length)return;const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.computeVertexNormals();g.add(new T.Mesh(geo,mat));};
  mesh(guideRail,m.return);
  if(showExitStencils){
   const border=[],fill=[];
   for(const {s,path,side} of exitStencils(r,i)){
    const at=(ds,du,h)=>p(s-base+ds,path,side*(.96+du),h);
    quad(border,at(-1.33,-.7,.046),at(-1.33,.70,.046),at(1.33,.70,.046),at(1.33,-.70,.046));
    // The arrow has a visible tail and head, so it reads without relying on color.
    quad(fill,at(-.29,-.52,.062),at(-.29,.1,.062),at(.29,.1,.062),at(.29,-.52,.062));
    fill.push(...at(-.99,.02,.063),...at(.99,.02,.063),...at(0,.57,.063));
   }
   mesh(border,exitBacking);mesh(fill,exitMark);
  }

  const floor=new T.Mesh(geoGround,m.ground);floor.position.set(0,1,-L/2);floor.scale.set(166,3,L);g.add(floor);
  const instances=new Map();
  const add=(name,x,y,z,sx=1,sy=1,sz=1,ry=0)=>{
   if(!instances.has(name))instances.set(name,[]);
   instances.get(name).push(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(zaxis,ry),new T.Vector3(sx,sy,sz)));
  };
  const track=(name,u,path,off,h=0)=>{const q=r.sample(base+u,path),v=position(q,off,h);add(name,v.x,v.y,v.z+base,1,1,1,-Math.atan(q.dx));};
  track('Launch lip marker',cfg.takeoff-.21,'aircut',0,.07);
  track('Landing marker',cfg.takeoff+cfg.gap+.34,'aircut',0,.065);
  const links=cfg.links;
  for(const link of links){
   const sign=Math.sign(ROADS.indexOf(link.to)-ROADS.indexOf(link.from));
   const local=link.a-base,q=r.sample(link.a,link.from);
   for(const d of [-4,-2,.15])track('Merge bracket',local+d,link.from,sign*(q.w+.18),.14);
  }
  track('Return rail brace',cfg.returnAt,'main',cfg.sign*3.25,.32);track('Landing marker',cfg.dockAt,'main',0,.04);
  for(let u=4;u<L;u+=19)for(const id of ROADS){
   const row=r.sample(base+u,id);if(row.void)continue;
   const height=row.y-3,v=position(row,0,-.27);add('Stanchion',v.x,v.y-height/2,v.z+base,id==='main'?1.45:.82,height,1);
  }
  for(let j=0;j<7;j++){
   const u=8+21*j+random(r.seed,i,'building'+j)*4,row=r.sample(base+u),side=j%2?1:-1;
   const sweep=[-6,-3,0,3,6].flatMap(off=>ROADS.map(path=>r.sample(base+u+off,path).x));
   const margin=10+random(r.seed,i,'side'+j)*14;
   const x=side>0?Math.max(...sweep)+margin:Math.min(...sweep)-margin,h=14+random(r.seed,i,'height'+j)*31;
   if(cfg.theme===0&&j%2===1){add('Sugar landmark',x,14+row.y*.5,-u,1.5,2.3,1.5);add('Sugar cap',x,19.5+row.y*.5,-u,1.5,1.2,1.5);}
   else{
    add('Tower module',x,h/2+1,-u,1+cfg.landmark,h,1.09);
    add('Tower collar',x,h*.63,-u,1.08+cfg.landmark,.8,1.10);add('Neon crown',x,h+.6,-u,1.11+cfg.landmark,1,1.12);
   }
   if(cfg.theme===2&&j%3===0&&u>25){add('Canopy panel',row.x,row.y+15.3,-u,1.19,1,1.2);add('Crest light',row.x,row.y+15.12,-u-2.1);}
  }
  for(let j=0;j<6;j++){const x=(j%2?1:-1)*(52+Math.floor(j/2)*18);add('Tower module',x,7,-L*.92,3.4,13,2.1);add('Neon crown',x,13.8,-L*.92,2.9,1,2.02);}
  for(const [key,a] of instances){const o=assets.get(key);if(!o)throw Error('Missing Blender object '+key);
   const obj=new T.InstancedMesh(o.geometry.clone(),o.material,a.length);a.forEach((m,k)=>obj.setMatrixAt(k,m));obj.instanceMatrix.needsUpdate=true;g.add(obj);}
  root.add(g);return g;
 }
 function update(s,other=[]){
  const i=Math.floor(s/L),newOrigin=(Math.floor(i/4)*4)*L;
  if(newOrigin!==origin){origin=newOrigin;for(const [k,g] of live)g.position.z=-k*L+origin;}
  const want=new Set();for(let k=Math.max(0,i-1);k<=i+4;k++)want.add(k);
  for(const n of other)if(Number.isFinite(n))want.add(Math.floor(n/L));
  for(const [k,g] of live)if(!want.has(k)){root.remove(g);g.traverse(o=>{if(o.geometry&&o.geometry!==geoGround)o.geometry.dispose();});live.delete(k);}
  for(const k of want)if(!live.has(k))live.set(k,bake(k));
  maxResident=Math.max(maxResident,live.size);return origin;
 }
 return {update,resident:()=>live.size,max:()=>maxResident,chunks:()=>[...live.keys()]};
}
