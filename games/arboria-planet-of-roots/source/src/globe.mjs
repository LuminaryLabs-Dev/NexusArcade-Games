import {makeOverlay} from './cabinet.mjs';
import * as T from '../vendor/three/three.module.js';
import {createArboriaView as fallback} from './view.mjs';

const vec = a=>new T.Vector3(...a);
const up = vec([0,1,0]);
const clamp = T.MathUtils.clamp;
const palette = {oak:0x80df42,pine:0x15bd81,cherry:0xff75a0,willow:0xffc143};

export function createArboriaView(canvas,options){
  const context=canvas.getContext('webgl2',{antialias:true,alpha:false});
  if(!context){
    if(options.direct)throw Error('This scene requires WebGL 2');
    return fallback(canvas,options);
  }
  const renderer=new T.WebGLRenderer({canvas,context});
  canvas.dataset.renderer='webgl2';
  const overlay=options.embedded?makeOverlay(options.menu):null;
  const scene=new T.Scene(), planet=new T.Group(), camera=new T.PerspectiveCamera(40,1,.1,40);
  scene.add(planet);
  const sun=new T.DirectionalLight(0xffefd3,2.25);
  sun.position.set(-3,5,4);
  scene.add(sun,new T.HemisphereLight(0xbafaff,0x809eff,1.28));
  const rim=new T.DirectionalLight(0x63edff,2.6);
  rim.position.set(3,1,-3);
  scene.add(rim);
  scene.background=new T.Color(0x030c20);
  const stars=[];
  for(let i=0;i<2400;i++)stars.push(12*Math.sin(i*83.9),7*Math.sin(i*34.1),-4-i%9);
  scene.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),
    new T.PointsMaterial({color:0xa9e7ff,size:.024,transparent:true,opacity:.68})));
  const halo=new T.Mesh(new T.SphereGeometry(1.24,72,48),new T.ShaderMaterial({
    side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying float d; void main(){vec4 v=modelViewMatrix*vec4(position,1.);d=abs(dot(normalMatrix*normal,normalize(v.xyz)));gl_Position=projectionMatrix*v;}',
    fragmentShader:'varying float d; void main(){gl_FragColor=vec4(.09,.64,.93,smoothstep(.08,.68,d)*.68);}'
  }));
  scene.add(halo);
  const mesh=(geometry,color,parent=planet)=>{
    const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,flatShading:true}));
    parent.add(m);return m;
  };
  mesh(new T.IcosahedronGeometry(.963,5),0x083860);
  const cursor=new T.Mesh(new T.TorusGeometry(.084,.005,6,36),new T.MeshBasicMaterial({color:0xfff6a3}));
  planet.add(cursor);
  const drops=[];
  for(let i=0;i<220;i++){
    const x=1.36*Math.sin(i*36),y=(i%17)*.16-1.32,z=1.3*Math.cos(i*127);
    drops.push(x,y,z,x-.017,y-.068,z);
  }
  const rain=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(drops,3)),
    new T.LineBasicMaterial({color:0x9fefff,transparent:true,opacity:.73}));
  scene.add(rain);
  let tiles,colors,ranges=[],owners=[],normals=[],yaw=0,pitch=0,zoom=1,drag,prior='';
  const trees=new Map(),ray=new T.Raycaster();
  function terrain(cells){
    const points=[],rgb=[];
    normals=cells.map(c=>vec(c.normal));
    for(const c of cells){
      const n=normals[c.id],u=n.clone().cross(Math.abs(n.y)>.95?vec([1,0,0]):up).normalize(),v=n.clone().cross(u);
      const angle=p=>Math.atan2(v.dot(p),u.dot(p));
      const near=c.neighbors.map(i=>normals[i]).sort((a,b)=>angle(a)-angle(b));
      const ring=near.map((p,i)=>n.clone().add(p).add(near[(i+1)%near.length]).normalize());
      const start=points.length;
      function tri(a,b,d){
        points.push(...a.toArray(),...b.toArray(),...d.toArray());
        owners.push(c.id);
      }
      const radius=c.isWater?.982:1+.009*Math.sin(71*c.id);
      const cap=ring.map(p=>p.clone().lerp(n,.073).normalize().multiplyScalar(radius));
      const foot=ring.map(p=>p.clone().multiplyScalar(.957));
      for(let i=0;i<cap.length;i++){
        const j=(i+1)%cap.length;
        tri(n.clone().multiplyScalar(radius+.003),cap[i],cap[j]);
        tri(foot[i],foot[j],cap[i]);tri(cap[i],foot[j],cap[j]);
      }
      ranges.push([start,points.length]);
    }
    colors=new T.Float32BufferAttribute(new Float32Array(points.length),3);
    const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3)).setAttribute('color',colors);
    geo.computeVertexNormals();
    tiles=mesh(geo,0xffffff);tiles.material.vertexColors=true;
  }
  function grow(t){
    const g=new T.Group(),n=normals[t.cellId];
    planet.add(g);g.position.copy(n).multiplyScalar(.992);g.quaternion.setFromUnitVectors(up,n);
    mesh(new T.CylinderGeometry(.009,.016,.1,6),0x94482a,g).position.y=.05;
    for(let i=0;i<3;i++){
      const pine=t.species==='pine',gold=t.species==='willow';
      const leaf=mesh(pine?new T.ConeGeometry(.053-i*.011,.082,7):new T.DodecahedronGeometry(i?.033:.045),palette[t.species],g);
      leaf.position.set(pine?0:[0,-.029,.029][i],pine?.077+.033*i:i?.086:.12,i*.009);
      if(gold)leaf.scale.y=1.52;
      leaf.material.color.multiplyScalar([1.13,.72,.97][i]);
    }
    trees.set(t.cellId,g);return g;
  }
  function orient(){
    planet.rotation.set(pitch,-yaw,0);
    camera.position.z=Math.sqrt(1+Math.pow(1/(.69*Math.min(1,camera.aspect)*Math.tan(camera.fov*Math.PI/360)*zoom),2));
    camera.updateMatrixWorld();planet.updateMatrixWorld();
  }
  function hit(x,y){
    orient();ray.setFromCamera({x,y},camera);
    const h=ray.intersectObject(tiles,false)[0];
    return h?owners[h.faceIndex]:null;
  }
  function render(game,s=game.snapshot()){
    if(!tiles)terrain(s.cells);
    const signature=[s.selectedCell,s.unlockedCount,s.trees.length,Math.floor(s.elapsed*4),s.events.at(-1)?.type].join('/');
    if(signature!==prior){
      prior=signature;
      for(const c of s.cells){
        const frontier=c.neighbors.some(i=>s.cells[i].unlocked);
        const col=new T.Color(c.isWater?(c.unlocked?0x3aeaff:frontier?0x1dadd9:0x10509b):
          c.unlocked?0xffbf56:frontier?0x74b6a4:0x20566a);
        if(c.unlocked&&!c.isWater)col.lerp(new T.Color(0x48cc54),c.restoration);
        col.multiplyScalar(.86+.13*Math.cos(c.id*37)+.12*c.normal[1]);
        const [start,end]=ranges[c.id];
        for(let i=start;i<end;i+=3)col.toArray(colors.array,i);
      }
      colors.needsUpdate=true;
    }
    for(const [id,g] of trees)if(s.cells[id].treeId===null){
      planet.remove(g);trees.delete(id);g.children.forEach(m=>{m.geometry.dispose();m.material.dispose()});
    }
    const flow=s.events.findLast(e=>e.type==='water'&&e.nourished);
    const pulse=flow?Math.max(0,1-(s.elapsed-flow.at)/1.3):0;
    for(const t of s.trees){
      const g=trees.get(t.cellId)||grow(t);
      const wet=pulse>0&&flow.irrigated.includes(t.cellId)?pulse:0;
      g.scale.setScalar(.49+.51*t.growth+.08*wet);
      for(const part of g.children)part.material.emissive.setRGB(0,.54*wet,.8*wet);
    }
    const n=normals[s.selectedCell];
    cursor.position.copy(n).multiplyScalar(1.022);cursor.quaternion.setFromUnitVectors(vec([0,0,1]),n);
    cursor.scale.setScalar(1+.06*Math.sin(s.elapsed*5));
    sun.intensity=1.86+.62*Math.cos(s.elapsed*Math.PI/36);
    rain.visible=s.raining;rain.position.y=.25-(s.elapsed*1.6)%.5;
    orient();renderer.render(scene,camera);overlay?.(renderer,s);
  }
  function resize(){
    const {width:w,height:h}=canvas.getBoundingClientRect();
    if(!w||!h)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  function rotate(dx,dy){yaw+=dx;pitch=clamp(pitch+dy,-Math.PI/2,Math.PI/2)}
  function pick(x,y){
    const id=hit(x/canvas.clientWidth*2-1,1-y/canvas.clientHeight*2);
    if(id!==null)options.onSelect(id);return id;
  }
  const listen=(type,fn,opts)=>canvas.addEventListener(type,fn,{...opts,signal:options.signal});
  listen('pointerdown',e=>{
    if(!e.isPrimary)return;
    drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};canvas.setPointerCapture(e.pointerId);
  });
  listen('pointermove',e=>{
    if(!drag||!e.isPrimary)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>5)drag.moved=true;
    if(drag.moved){yaw=drag.yaw;pitch=drag.pitch;rotate(-dx*.006/zoom,dy*.006/zoom)}
  });
  listen('pointercancel',()=>drag=null);
  listen('pointerup',e=>{
    if(!drag||!e.isPrimary)return;
    const r=canvas.getBoundingClientRect();
    if(!drag.moved)pick(e.clientX-r.left,e.clientY-r.top);
    else options.onFocus(hit(0,0));
    drag=null;
  });
  listen('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.72,1.85)},{passive:false});
  return {render,resize,pick,rotate,
    zoomBy(delta){zoom=clamp(zoom*Math.exp(delta),.72,1.85)},
    dispose(){
      overlay?.dispose();
      const resources=new Set();
      scene.traverse(node=>{
        if(node.geometry)resources.add(node.geometry);
        for(const material of [node.material].flat().filter(Boolean)){
          resources.add(material);
          for(const value of Object.values(material))if(value?.isTexture)resources.add(value);
        }
      });
      for(const item of resources)item.dispose();
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss();
    },
    focusCenter(game){const id=hit(0,0);if(id!==null)game.select(id);return id},
    faceGrove(game,focus){
      const s=game.snapshot(),id=focus??s.startingCells[0],[x,y,z]=s.cells[id].normal;
      yaw=Math.atan2(x,z);pitch=Math.atan2(y,Math.hypot(x,z));zoom=1;drag=null;prior='';game.select(id);
    }};
}
