import {trails,create,fit,step,available} from './model.mjs';
const by=id=>document.getElementById(id), canvas=by('scene');
let state=create(), anim=null, view=null, lastIndex=-1;
try{const T=await import('../loose-change/three/three.module.js');view=workshop(T);}catch(e){by('fallback').hidden=false;console.error(e);}
function workshop(T){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor('#355451');
 const scene=new T.Scene(),rocks=new T.Group(),cam=new T.OrthographicCamera(-7.6,7.6,3,-3,.1,80);scene.add(rocks);
 cam.position.set(0,7.2,17.5);cam.lookAt(0,-.13,0);
 scene.add(new T.HemisphereLight('#fff0ce','#537c71',2.0));
 const key=new T.DirectionalLight('#f6d39d',2.3);key.position.set(-6,8,4);scene.add(key);
 const center=x=>x-(trails[state.index].end/2);
 const mesh=(geo,color,x,y,z,parent=scene)=>{
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.8}));m.position.set(x,y,z);parent.add(m);return m;
 };
 const box=(w,h,d,col,x,y,z,p)=>mesh(new T.BoxGeometry(w,h,d),col,x,y,z,p);
 const marker=mesh(new T.RingGeometry(.236,.29,26),'#b6efd3',0,.27,.37);
 const rear=marker.clone();rear.material=marker.material.clone();scene.add(rear);
 for(const m of [marker,rear]){m.rotation.x=-Math.PI/2;m.material.emissiveIntensity=.4;}
 const actor=new T.Group();scene.add(actor);
 const hip=mesh(new T.SphereGeometry(.21,17,14),'#f1c489',0,.52,0,actor);
 const head=mesh(new T.SphereGeometry(.19,17,14),'#f2d59b',.19,.89,0,actor);
 const legs=[-.16,.16].map((x,i)=>{
  const limb=new T.Group();limb.position.set(x,.05,i?.08:-.08);actor.add(limb);
  box(.095,.57,.11,'#ebc58a',0,.26,0,limb);box(.24,.086,.18,'#df9c59',.05,.016,0,limb);return limb;
 });
 box(28,.21,13,'#264540',0,-2.07,0);
 function label(text,x,y,z){
  const layer=document.createElement('canvas');layer.width=192;layer.height=96;
  const ctx=layer.getContext('2d');ctx.fillStyle='#233c37';ctx.beginPath();ctx.roundRect(0,0,192,96,24);ctx.fill();
  ctx.fillStyle='#fff0c6';ctx.font='bold 69px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,96,50);
  const tex=new T.CanvasTexture(layer);tex.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(.78,.39),new T.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);rocks.add(m);
 }
 function build(){
  for(const m of [...rocks.children]){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();rocks.remove(m);}
  const t=trails[state.index];
  t.stones.forEach((x,i)=>{
   const j=center(x),k=(i%3)*.16;
   box(.87,.38+k,1.1,i%2?'#92846b':'#9b8d73',j,-.18-k/2,0,rocks);
   box(.87,.12,1.1,x===t.end?'#9fb57f':'#a2a080',j,.06,0,rocks);
   box(.73,.47,.91,'#665f57',j,-.58-k,0,rocks);
   label(t.imprints[x]?.join('/')??(x===t.end?'✓':String(x)),j,.43,.59);
  });
  lastIndex=state.index;
 }
 function paint(t){
  if(lastIndex!==state.index)build();
  const p=anim?Math.min(1,(t-anim.begin)/320):1, eased=p*p*(3-2*p);
  const x=anim?anim.from+(anim.to-anim.from)*eased:state.x;
  actor.position.set(center(x),anim?.fell?-1.9*p*p:Math.sin(p*Math.PI)*.4,.02);
  actor.visible=state.status!=='fell'||p<1;
  const n=state.stride??1,scale=1+.27*(n-1);
  hip.position.y=.52*scale;head.position.y=.88*scale;
  legs.forEach((l,i)=>{l.scale.y=scale;l.rotation.z=Math.sin(p*Math.PI)*(i?-.5:.5);});
  [marker,rear].forEach((m,i)=>{
   const to=state.x+n*(i?-1:1);m.visible=state.status==='walking'&&state.left>0&&p>=1;
   m.position.x=center(to);m.material.color.set(trails[state.index].stones.includes(to)?'#94efc9':'#e78875');m.material.emissive.copy(m.material.color);
  });
  renderer.render(scene,cam);
 }
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);const a=w/h,half=Math.max(2.5,7.65/a);cam.left=-a*half;cam.right=-cam.left;cam.top=half;cam.bottom=-half;cam.updateProjectionMatrix();
  paint(performance.now());
 }
 new ResizeObserver(resize).observe(canvas);resize();return paint;
}
function show(){
 const t=trails[state.index];by('trail').textContent=t.name+' · '+(state.index+1)+' / '+trails.length;
 by('step-readout').textContent='Stone '+state.x+' · '+(state.stride?'Stride '+state.stride+' · '+state.left+' left':'No stride');
 const f=available(state),possible=state.status==='walking'&&state.left>0;
 for(let i=1;i<=3;i++)by('fit'+i).disabled=!f.includes(i)||!['ready','walking'].includes(state.status);
 by('back').disabled=by('forward').disabled=!possible;
 by('next').hidden=!(state.status==='won'&&state.index===0);
 by('note').textContent=state.note;
 by('map').textContent='Stones: '+t.stones.join(' · ')+'. '+(f.length?'Fit here: '+f.join(' or ')+'. ': '')+(possible?'Next landings: '+(state.x-state.stride)+' or '+(state.x+state.stride)+'.':'');
 canvas.dataset.stone=state.x;canvas.dataset.state=state.status;canvas.dataset.left=state.left;canvas.dataset.trail=state.index;
}
function moving(){return anim&&performance.now()-anim.begin<320;}
function choose(i){if(moving())return;if(fit(state,i))show();}
function hop(dir){
 if(moving())return;
 const x=state.x,dist=state.stride;
 if(step(state,dir)){anim={from:x,to:x+dir*dist,begin:performance.now(),fell:state.status==='fell'};show();}
}
function retry(index=state.index){state=create(index);anim=null;show();view?.(performance.now());}
for(let i=1;i<=3;i++)by('fit'+i).onclick=()=>choose(i);
by('forward').onclick=()=>hop(1);by('back').onclick=()=>hop(-1);by('retry').onclick=()=>retry();
by('next').onclick=()=>{if(state.status==='won'&&state.index===0)retry(1);};
addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(/^[1-3]$/.test(e.key)){choose(+e.key);}
 else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();hop(e.key==='ArrowRight'?1:-1);}
 else if(e.key.toLowerCase()==='r'){retry();}
});
let last=0;function frame(t){requestAnimationFrame(frame);if(t-last>=40){last=t;view?.(t);}}
show();requestAnimationFrame(frame);canvas.dataset.ready='true';
