import {shifts,create,begin,vent,advance} from './model.mjs';
const by=id=>document.getElementById(id), set=(id,s)=>{if(by(id).textContent!==s)by(id).textContent=s;};
let s=create(), startAt=null, selected=s.queue[0].id, queueKey='';
let view=null;
try{const T=await import('../loose-change/three/three.module.js');view=makeView(T,by('machine'));}catch(e){by('boot-error').hidden=false;console.error(e);}
function makeView(T,canvas){
 const gl=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});gl.setClearColor('#262e35');gl.setPixelRatio(Math.min(devicePixelRatio,1.5));
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,3,-3,.1,55);
 camera.position.set(4.6,4.3,14);camera.lookAt(0,1.7,0);
 scene.add(new T.HemisphereLight('#eaf4ec','#575344',2.05));
 const sun=new T.DirectionalLight('#ffddad',2.5);sun.position.set(-4,7,7);scene.add(sun);
 function mesh(geo,color,x,y,z,parent=scene){
  const o=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.7}));o.position.set(x,y,z);parent.add(o);return o;
 }
 const box=(w,h,d,c,x,y,z,p)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,p);
 const disc=(r,t,c,x,y,z)=>{const o=mesh(new T.CylinderGeometry(r,r,t,40),c,x,y,z);o.rotation.x=Math.PI/2;return o;};
 box(7.25,.40,3.5,'#4c453c',0,-.25,-.1);
 box(6.55,.23,2.85,'#718084',0,.08,-.18);
 box(3.35,3.04,1.25,'#627574',-1.38,1.72,-.36);
 box(2.60,2.54,.10,'#96967e',-1.38,1.79,.31);
 disc(1.12,.16,'#302c29',-1.38,1.82,.43);
 disc(.985,.12,'#e3d8b5',-1.38,1.82,.51);
 const angle=t=>(225-270*t/100)*Math.PI/180;
 for(let i=0;i<=10;i++){
  const a=angle(i*10),r=.82;
  box(.12,.055,.04,i>=8?'#9b463b':'#423f34',-1.38+Math.cos(a)*r,1.82+Math.sin(a)*r,.59).rotation.z=a;
 }
 const hand=new T.Group();hand.position.set(-1.38,1.82,.67);scene.add(hand);
 box(.78,.04,.032,'#ad443c',.35,0,0,hand);disc(.075,.08,'#704c3a',-1.38,1.82,.68);
 box(1.75,.40,1.35,'#3d4c51',1.55,.46,.12);
 box(.24,2.75,.48,'#566974',2.47,1.58,-.10);
 box(1.66,.37,.75,'#68777b',1.76,2.86,.06);
 const chuck=mesh(new T.CylinderGeometry(.41,.41,.23,24),'#db9b51',1.45,.87,.16);
 const bit=mesh(new T.CylinderGeometry(.16,.07,.78,24),'#8e9992',1.45,2.25,.16);
 const ventLever=new T.Group();ventLever.position.set(2.96,1.17,.50);scene.add(ventLever);
 box(.09,.69,.09,'#c8995e',0,.33,0,ventLever);box(.24,.19,.22,'#e3854c',0,.70,0,ventLever);
 const lamp=disc(.13,.16,'#b5d499',1.94,2.85,.47);
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  gl.setSize(w,h,false);const half=Math.max(2.75,4.32*h/w);
  camera.left=-half*w/h;camera.right=-camera.left;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();paint(s,performance.now());
 }
 new ResizeObserver(resize).observe(canvas);resize();
 return paint;
 function paint(state,now){
  hand.rotation.z=angle(state.heat);const cutting=!!state.action?.job,cooling=!!state.action&&!cutting;
  bit.position.y=cutting?1.68+.16*Math.cos(now/180):2.25;
  chuck.rotation.y=cutting?now/100:0;
  ventLever.rotation.z=cooling?-.69:.24;
  lamp.material.emissive.set(cutting?'#ca7028':cooling?'#42b9b1':'#347351');lamp.material.emissiveIntensity=.72;
  gl.render(scene,camera);
 }
}
function sync(){
 if(startAt!==null)advance(s,performance.now()-startAt);
 const live=startAt!==null&&!s.ended;
 if(!s.queue.some(j=>j.id===selected))selected=s.queue[0]?.id??null;
 const job=s.queue.find(j=>j.id===selected);
 set('shift',shifts[s.index].name);set('heat',s.heat+' / 100');set('time',((shifts[s.index].capMs-s.t)/1000).toFixed(1));set('score',String(s.score));
 set('message',s.last);
 by('start').hidden=startAt!==null;by('restart').hidden=startAt===null;by('next').hidden=!s.ended||s.index!==0;
 by('cut').disabled=!live||!!s.action||!job;by('vent').disabled=!live||!!s.action||s.heat===0;
 set('hint',s.action?'Machine busy.' : !live ? (s.ended?'Shift complete.':'Start the shift to cut jobs.') : job ? (s.heat>=job.min&&s.heat<=job.max?'Selected job is in range.':'Selected job is out of range.') : 'No jobs left.');
 set('result',s.score+' points · '+s.good+' good · '+s.scrap+' scrap');by('result').hidden=!s.ended;
 const key=s.index+':'+s.queue.map(j=>j.id).join(',');
 if(key!==queueKey){
  queueKey=key;by('jobs').replaceChildren(...s.queue.map((j,i)=>{
   const b=document.createElement('button');b.type='button';b.dataset.job=j.id;b.textContent=(i+1)+' '+j.name;
   const line=document.createElement('small');line.textContent=j.min+'–'+j.max+' heat · '+j.ms/1000+'s · '+j.reward+' pts · +'+j.rise+' heat';b.append(line);
   b.onclick=()=>{selected=j.id;sync();};return b;
  }));
 }
 for(const b of by('jobs').children)b.setAttribute('aria-pressed',String(b.dataset.job===selected));
}
function start(index){s=create(index);selected=s.queue[0].id;startAt=performance.now();sync();}
by('start').onclick=()=>{start(s.index);by('cut').focus();};
by('restart').onclick=()=>{start(s.index);by('cut').focus();};
by('next').onclick=()=>{if(s.ended&&s.index===0){start(1);by('cut').focus();}};
by('cut').onclick=()=>{sync();if(startAt!==null&&!s.ended&&selected)begin(s,selected);sync();};
by('vent').onclick=()=>{sync();if(startAt!==null&&!s.ended)vent(s);sync();};
addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
 const k=e.key.toLowerCase();
 if(/^[1-6]$/.test(k)){const j=s.queue[Number(k)-1];if(j){selected=j.id;sync();}}
 else if(k===' '){if(startAt===null||(e.target instanceof HTMLButtonElement&&e.target!==by('cut')))return;e.preventDefault();by('cut').click();}
 else if(k==='v'){e.preventDefault();by('vent').click();}
});
let last=0;
function frame(now){requestAnimationFrame(frame);if(now-last<55)return;last=now;sync();view?.(s,now);}
sync();requestAnimationFrame(frame);document.documentElement.dataset.ready='true';
