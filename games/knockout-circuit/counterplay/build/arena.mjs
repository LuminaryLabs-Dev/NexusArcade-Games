import * as T from './vendor/three/three.module.js';
import models from './fighters.mjs';

// World X is the simulation's X axis. The camera only tilts around this axis.
const up=new T.Vector3(0,1,0);
const unitBox=new T.BoxGeometry();
const piston=new T.CylinderGeometry(1,1,1,16);
const rgb=(hex)=>new T.Color(hex);
const group=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
};
function surface(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  paint(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function mesh(p,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;
}
function box(p,m,x,y,z,w,h,d){
  const o=mesh(p,unitBox,m,x,y,z);o.scale.set(w,h,d);return o;
}
function flat(c,opacity=1){
  return new T.MeshBasicMaterial({color:c,transparent:opacity<1,opacity,depthWrite:opacity===1});
}
function metal(c,roughness=.42,metalness=.36){
  return new T.MeshStandardMaterial({color:c,roughness,metalness});
}
function beam(o,a,b,r){
  o.position.lerpVectors(a,b,.5);
  o.scale.set(r,Math.max(.01,a.distanceTo(b)),r);
  o.quaternion.setFromUnitVectors(up,new T.Vector3().subVectors(b,a).normalize());
}
function horizontal(p,m,x,y,z,w,d){
  const o=mesh(p,new T.PlaneGeometry(w,d),m,x,y,z);o.rotation.x=-Math.PI/2;return o;
}

// A single painted mat keeps its markings in world space under both fighters.
function matTexture(){
  return surface(2048,1280,(a,w,h)=>{
    a.fillStyle='#192738';a.fillRect(0,0,w,h);
    const grad=a.createRadialGradient(1024,620,20,1024,620,1100);
    grad.addColorStop(0,'#415369');grad.addColorStop(1,'#121c2b');a.fillStyle=grad;a.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=128)for(let z=0;z<h;z+=128){
      a.strokeStyle='#070e193d';a.lineWidth=2;a.strokeRect(x,z,128,128);
      a.fillStyle='#050c183d';a.fillRect(x+7,z+7,5,5);
    }
    a.textAlign='center';a.textBaseline='middle';a.font='italic 1000 230px system-ui';
    a.fillStyle='#cceafa27';a.fillText('KC',1024,635);
    for(const r of [270,288,490]){
      a.beginPath();a.arc(1024,640,r,0,Math.PI*2);
      a.strokeStyle='#aad4ea38';a.lineWidth=r===288?14:4;a.stroke();
    }
    for(const side of [-1,1]){
      a.save();a.translate(1024,640);a.scale(side,1);
      a.fillStyle='#bfd9eb32';
      for(let k=0;k<3;k++){
        const x=600+k*55;
        a.beginPath();a.moveTo(x,0);a.lineTo(x+72,-122);a.lineTo(x+101,-122);
        a.lineTo(x+29,0);a.lineTo(x+101,122);a.lineTo(x+72,122);a.fill();
      }
      a.fillStyle=side<0?'#ffca39':'#ff6439';
      a.fillRect(944,-560,7,1120);
      for(let j=-8;j<9;j++)a.fillRect(910,j*64,36,5);
      a.restore();
    }
    a.fillStyle='#0c1825';a.fillRect(0,928,2048,246);
    for(let x=0;x<2048;x+=32){
      a.fillStyle=x%128?'#2c4356':'#56758a';a.fillRect(x,1020,2,x%128?15:42);
    }
    for(const y of [932,1166]){a.fillStyle='#45647d';a.fillRect(0,y,2048,3)}
    a.fillStyle='#ffd267';
    for(let x=0;x<2100;x+=56){
      a.beginPath();a.moveTo(x,1256);a.lineTo(x+18,1217);a.lineTo(x+46,1217);a.lineTo(x+28,1256);a.fill();
    }
  });
}
function stadium(scene){
  const dark=metal('#121b29'),steel=metal('#475666'),gold=metal('#db9423');
  const neon=flat('#9ceaff'),amber=flat('#ffb637'),black=flat('#09111c');
  const deck=horizontal(scene,new T.MeshStandardMaterial({map:matTexture(),roughness:.72}),480,0,0,1024,640);
  deck.receiveShadow=true;
  box(scene,dark,480,-49,0,1030,97,644);
  box(scene,steel,480,-12,324,1030,18,4);
  box(scene,amber,480,-30,326,1030,5,4);
  for(let j=0;j<12;j++)box(scene,dark,40+j*80,-12,328,6,17,6);

  const crowd=surface(2048,512,(a,w,h)=>{
    let seed=761;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    a.fillStyle='#070e19';a.fillRect(0,0,w,h);
    for(let r=0;r<14;r++){
      const y=r*38;
      for(let i=0;i<100;i++){
        const x=i*21+(r%2)*10;
        a.fillStyle=['#121e33','#192842','#223047','#283553'][Math.floor(rand()*4)];
        a.fillRect(x,y+9,18,23);a.fillRect(x+3,y+1,12,14);
        a.fillStyle=rand()>.93?'#fed376':rand()>.89?'#72ecf6':'#374765';
        a.fillRect(x+4,y+6,9,3);
      }
      if(r%4===2){a.fillStyle='#334862';a.fillRect(0,y+33,w,4)}
    }
  });
  const seats=mesh(scene,new T.PlaneGeometry(1650,390),new T.MeshBasicMaterial({map:crowd}),480,120,-610);
  seats.rotation.x=-.35;
  for(const x of [12,948]){
    const accent=x<480?amber:flat('#ff633a');
    box(scene,dark,x,94,-237,54,205,58);
    for(const y of [24,79,134,189]){
      box(scene,steel,x,y,-235,66,15,67);box(scene,accent,x,y+2,-200,63,4,4);
    }
    box(scene,accent,x,100,-201,6,174,3);
  }
  for(const y of [35,86,137]){
    box(scene,dark,480,y,-242,921,10,9);
    box(scene,y===137?amber:steel,480,y+3,-237,921,3,4);
  }
  for(const x of [102,858]){
    box(scene,dark,x,182,-465,36,370,30);
    box(scene,neon,x,182,-448,3,370,2);
    const bank=group(scene,x,195,-420);bank.rotation.z=x===102?.21:-.21;
    box(bank,dark,0,0,0,225,65,17);
    for(let k=-4;k<=4;k++)for(const y of [-12,12])box(bank,neon,k*23,y,10,18,16,5);
    const halo=surface(256,128,(a)=>{
      a.scale(2,1);const g=a.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'#b7eaff88');g.addColorStop(1,'#508cff00');a.fillStyle=g;a.fillRect(0,0,128,128);
    });
    mesh(bank,new T.PlaneGeometry(390,155),new T.MeshBasicMaterial({map:halo,blending:T.AdditiveBlending,transparent:true,depthWrite:false}),0,0,16);
  }
  const panel=group(scene,480,135,-475);
  box(panel,dark,0,0,0,420,116,26);
  box(panel,black,0,0,14,404,102,3);
  const banner=surface(1024,256,(a,w,h)=>{
    a.fillStyle='#091421';a.fillRect(0,0,w,h);
    a.textAlign='center';a.textBaseline='middle';
    a.fillStyle='#ffc344';a.font='italic 1000 112px system-ui';a.fillText('KNOCKOUT',505,84);
    a.font='900 49px system-ui';a.fillStyle='#92ddf4';a.fillText('C  I  R  C  U  I  T',514,188);
    for(let y=0;y<h;y+=7){a.fillStyle='#08182736';a.fillRect(0,y,w,2)}
    for(let j=0;j<5;j++)for(const x of [64,808]){a.fillStyle='#bd842a';a.fillRect(x+32*j,177,20,16)}
  });
  mesh(panel,new T.PlaneGeometry(380,95),new T.MeshBasicMaterial({map:banner}),0,0,18);
  for(const side of [-1,1]){
    box(panel,gold,side*210,0,1,7,118,25);
    box(panel,amber,side*210,0,16,4,112,4);
  }
  // Collapse repeated fixtures, retaining the actual lit 3D geometry.
  scene.updateMatrixWorld(true);
  const batches=new Map();
  scene.traverse(o=>{
    if(o.geometry!==unitBox)return;
    if(!batches.has(o.material))batches.set(o.material,[]);
    batches.get(o.material).push(o);
  });
  for(const [mat,list] of batches){
    const inst=new T.InstancedMesh(unitBox,mat,list.length);
    list.forEach((o,i)=>{inst.setMatrixAt(i,o.matrixWorld);o.removeFromParent()});scene.add(inst);
  }
}
const palettes={dark:'#172333',rubber:'#0b1018',steel:'#9bb4c8',glass:'#071528',eye:'#84ffff',lamp:'#fff5b9',joint:'#3c4c60'};
const clamp=(x)=>Math.min(1,Math.max(0,x));
export function attackReach(f){
  // Resolution consumes charged at tick 6. Warden only punches after a charge.
  const long=f.charged||f.windupTicks>0||(f.pattern==='charge'&&f.punchTicks>=6);
  return long?Math.max(f.range,164):f.range;
}
function strip(scene,side){
  const g=group(scene);g.scale.x=side?-1:1;
  const color=side?'#ff774c':'#ffda47';
  const ink=flat(color),wash=flat(color,.25),line=flat(color,.65);
  const bar=box(g,wash,.5,1,0,1,.5,37);
  const edge=box(g,ink,.5,1.6,0,1,.6,6);
  const cap=box(g,ink,1,2,0,3,1,55);
  const origin=box(g,ink,0,2,0,4,1,43);
  const guide=box(g,line,0,.7,0,2,.5,1);
  const marker=box(g,flat('#ffffff'),0,3,0,4,1,33);
  const chevrons=[];
  for(const offset of [0,16])for(const sign of [-1,1]){
    const arrow=box(g,ink,0,2,sign*10,22,1,4);arrow.rotation.y=sign*.98;
    chevrons.push({arrow,offset});
  }
  return (a,b,z,time)=>{
    g.visible=!a.dead&&!b.dead;if(!g.visible)return;
    const reach=attackReach(a),track=side?178:238;
    const distance=Math.abs(b.x-a.x);
    g.position.set(a.x,0,track);
    for(const o of [bar,edge]){o.scale.x=reach;o.position.x=reach/2}
    cap.position.x=reach;
    guide.position.z=(z-track)*.5;guide.scale.z=track-z;
    marker.position.x=distance;marker.visible=distance<=reach;
    const winding=a.windupTicks>0||a.tell>0;
    const hot=winding||a.punchTicks>=6;
    const pulse=winding?.5+.5*Math.sin(time*31):0;
    ink.color.set(color).lerp(rgb('#ffffff'),hot?.42+.47*pulse:0);
    wash.opacity=hot?.53+.28*pulse:distance<=reach?.41:.18;
    edge.scale.z=hot?12:5;origin.scale.z=hot?57:43;
    for(const {arrow,offset} of chevrons)arrow.position.x=reach-10-offset;
    g.name='Reach '+side;g.userData.end=a.x+g.scale.x*reach;
  };
}

function fighterRig(scene,f,index){
  const root=group(scene);root.name=f.name;root.scale.x=f.side?-1:1;
  const joints={},mats={};
  const body=group(root),head=group(body,0,122,0);
  const pos=new T.Vector3(),end=new T.Vector3();
  for(const [slot,c] of Object.entries({...palettes,paint:f.color,trim:f.trim})){
    mats[slot]=['eye','lamp'].includes(slot)?flat(c):metal(c,slot==='glass'?.17:.35,slot==='paint'?.21:.37);
  }
  for(const [name,batch] of Object.entries(models[index])){
    const joint=joints[name]=group(name==='head'?head:name==='body'||name.startsWith('shoulder')?body:root);
    if(name==='head')joint.position.y=-122;
    for(const [slot,[coords,ids]] of Object.entries(batch)){
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(coords.map(v=>v*.01),3));
      geom.setIndex(ids);geom.computeVertexNormals();
      const o=mesh(joint,geom,mats[slot]);o.castShadow=true;o.receiveShadow=true;
    }
  }
  const rods=[0,1].map(()=>[mats.dark,mats.steel,mats.joint].map(m=>{
    const o=mesh(root,piston,m);o.castShadow=true;return o;
  }));
  const under=surface(128,128,a=>{
    const g=a.createRadialGradient(64,64,1,64,64,64);
    g.addColorStop(0,'#000000ce');g.addColorStop(1,'#00000000');a.fillStyle=g;a.fillRect(0,0,128,128);
  });
  horizontal(root,new T.MeshBasicMaterial({map:under,transparent:true,depthWrite:false}),0,.45,0,154,120);
  let prev=f.x,stride=0,walk=0;
  function pose(a,b,time,phase,remaining){
    const delta=a.x-prev;prev=a.x;
    const close=clamp((126-Math.abs(a.x-b.x))/106);
    const z=(a.side?-1:1)*(12+close*56);
    root.position.set(a.x,0,z);
    if(Math.abs(delta)<36)stride+=delta*.066;
    walk+=(Math.abs(delta)>.05?1-walk:-walk)*.32;
    const fall=a.dead?clamp(1-remaining/75)*1.45:0;
    const recoil=clamp(a.hitTicks/12),load=clamp((29-a.windupTicks)/29)*(a.windupTicks?1:0);
    const punch=phase==='fight'?Math.sin(Math.PI*clamp(a.punchTicks/12)):0;
    const bob=2.2*Math.sin(time*(index===2?6:3.6)+index)+walk*3*Math.abs(Math.sin(stride));
    const sway=close*.33+recoil*.18+load*.11-punch*.05;
    root.rotation.z=(a.side?-1:1)*fall;
    root.position.y=fall*18;
    body.rotation.z=sway;
    body.position.set(50*Math.sin(sway),bob-6*load,0);
    head.rotation.z=-.45*sway+.025*Math.sin(time*4);
    head.rotation.y=.2+.06*Math.cos(time*3);
    for(const side of [-1,1]){
      const leg=joints['leg'+side];
      leg.position.set(walk*side*Math.sin(stride)*9,walk*Math.max(0,side*Math.cos(stride))*10,0);
    }
    mats.paint.emissive.set(a.hitTicks>8?'#ffd9ac':'#000000');
    mats.trim.emissive.set(a.braced||a.breakTicks>0?'#00eacf':a.tell>0||a.windupTicks?'#ff9823':'#251803');
    mats.trim.emissiveIntensity=a.braced||a.breakTicks>0?1.2:a.tell>0||a.windupTicks?.65+.35*Math.sin(time*36):.45;
    for(let k=0;k<2;k++){
      const lead=k===1;
      const hand=joints['hand'+k];
      const extension=lead?punch:0;
      const guard=(lead?37:56)-close*37-load*13;
      // The front of the glove reaches the strip cap at maximum extension.
      const limit=Math.min(attackReach(a),Math.abs(b.x-a.x)+close*26);
      const tip=limit-[19,22,17,24,18,23][index]-2;
      hand.position.set(guard+(tip-guard)*extension,(lead?84:108)+bob+extension*23+load*11,
        (lead?36:-30)*(1-extension)-z*extension);
      hand.rotation.z=lead?.14*(1-extension):.3;
      pos.set(lead?-17:23,104,lead?35:-32).applyMatrix4(body.matrix.makeRotationZ(sway)).add(body.position);
      end.copy(hand.position);end.x-=11;
      const half=pos.clone().lerp(end,.54);half.y-=15*(1-extension);
      beam(rods[k][0],pos,half,11);
      beam(rods[k][1],half,end,7);
      beam(rods[k][2],half,half.clone().lerp(end,.35),10);
    }
    return z;
  }
  return {root,pose,dispose(){
    root.removeFromParent();
    root.traverse(o=>{if(!o.isMesh)return;if(o.geometry!==piston)o.geometry.dispose();
      if(o.material.map){o.material.map.dispose();o.material.dispose()}});
    Object.values(mats).forEach(m=>m.dispose());
  }};
}
export function createArena(){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
  renderer.setSize(960,540,false);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();scene.background=rgb('#050b16');
  const camera=new T.OrthographicCamera(-480,480,270,-270,1,4000);
  camera.position.set(480,564,1400);camera.lookAt(480,132,0);
  scene.add(new T.HemisphereLight('#e6f5ff','#796679',1.7));
  const key=new T.DirectionalLight('#fff0cc',2.5);
  key.position.set(230,600,400);key.target.position.set(480,0,0);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-560,right:560,top:500,bottom:-500,near:1,far:1800});
  key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.65;key.shadow.bias=-.00022;
  scene.add(key,key.target);
  const back=new T.DirectionalLight('#8fdcff',3.4);back.position.set(0,3,-4);scene.add(back);
  stadium(scene);
  const tracks=[strip(scene,0),strip(scene,1)];
  let rigs=[],identity='';
  const canvas=renderer.domElement;
  canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
  return {
    draw(ctx,state,now){
      if(renderer.getContext().isContextLost())return false;
      const fighters=state.fighters,t=now/1000;
      const token=state.mode+':'+state.bossIndex;
      if(token!==identity){
        rigs.forEach(r=>r.dispose());identity=token;
        rigs=fighters.map((a,i)=>fighterRig(scene,a,i===0?0:state.mode==='campaign'?state.bossIndex+1:1));
      }
      fighters.forEach((a,i)=>{
        const z=rigs[i].pose(a,fighters[1-i],t,state.phase,state.roundOverTicks);
        tracks[i](a,fighters[1-i],z,t);
      });
      renderer.render(scene,camera);
      ctx.drawImage(canvas,0,0);return true;
    },
    dispose(){
      rigs.forEach(r=>r.dispose());
      scene.traverse(o=>{
        if(o.isInstancedMesh)o.dispose();
        o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();
      });
      key.shadow.dispose();renderer.dispose();
    }
  };
}
