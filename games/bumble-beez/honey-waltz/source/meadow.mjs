export function meadow(T,root,game){
 const {s,cfg}=game,scene=new T.Scene(),cam=new T.OrthographicCamera(-15,15,8.4375,-8.4375,.1,100);
 cam.position.set(0,25,15);cam.lookAt(0,0,0);
 const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),canvas=r.domElement;
 r.setSize(1280,720,false);canvas.style.cssText='width:100%;height:100%;object-fit:contain;display:block;background:#103339;touch-action:none';root.replaceChildren(canvas);
 scene.background=new T.Color(0x148a95);
 const key=new T.DirectionalLight(0xffe3a5,2.04);key.position.set(-7,11,3);
 const fill=new T.HemisphereLight(0xfff9df,0x79526c,2.1);scene.add(fill,key);
 const g={dot:new T.SphereGeometry(.5,12,9),gem:new T.IcosahedronGeometry(.5,0),pad:new T.CylinderGeometry(.5,.42,1,26),box:new T.BoxGeometry(),ring:new T.TorusGeometry(1,.034,6,48),hex:new T.CylinderGeometry(.5,.5,1,6),cone:new T.ConeGeometry(.5,1,9)};
 const materials=new Map(),tau=Math.PI*2;
 function group(parent=scene,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
 function put(p,k,c,x,y,z,w,h=w,d=w){
  if(!materials.has(c))materials.set(c,c[0]==='!'?new T.MeshBasicMaterial({color:c.slice(1)}):new T.MeshStandardMaterial({color:c,roughness:.77}));
  const o=new T.Mesh(g[k],materials.get(c));o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o
 }
 function ring(p,x,y,z,c,size){const o=put(p,'ring',c,x,y,z,size);o.rotation.x=Math.PI/2;return o}
 function pack(p){
  p.updateMatrixWorld(true);const m=new Map();
  p.traverse(o=>{if(o.isMesh){const id=o.geometry.uuid+o.material.uuid;if(!m.has(id))m.set(id,[]);m.get(id).push(o)}});
  const inv=p.matrixWorld.clone().invert();p.clear();
  for(const a of m.values()){
   const b=new T.InstancedMesh(a[0].geometry,a[0].material,a.length);
   a.forEach((o,i)=>b.setMatrixAt(i,o.matrixWorld.clone().premultiply(inv)));p.add(b)
  }
 }
 let seed=416;
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const shore=group(),shimmers=[];
 const water=new T.ShaderMaterial({
 uniforms:{time:{value:0},dusk:{value:0}},
 vertexShader:'varying vec2 p; void main(){p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:[
  'varying vec2 p;uniform float time;uniform float dusk;',
  'void main(){float t=time*.46;vec2 a=p*vec2(29.,39.);',
  'float u=sin(a.x*.68+a.y*.49+t)+cos(a.y*.39+t)+sin(a.x*.5-t);',
  'float l=sin(a.y*1.8+u+t*.6)+sin(a.x*.9-u*.56-t)+.6*cos(a.y*.7+a.x*.9-t);',
  'vec3 c=mix(vec3(.042,.36,.51),vec3(.105,.66,.67),smoothstep(-2.7,2.4,u));',
  'c+=vec3(.14,.25,.19)*smoothstep(1.68,2.75,l);',
  'c+=vec3(.3,.36,.25)*smoothstep(2.34,2.6,l);',
  'gl_FragColor=vec4(mix(c,c*vec3(.86,.62,.81)+vec3(.18,.015,.065),dusk),1.);}'
 ].join(' ')});
 const pond=new T.Mesh(new T.BoxGeometry(1,1,1),water);pond.scale.set(36,.1,27);pond.position.y=-.69;scene.add(pond);
 for(let i=0;i<80;i++){
  const x=32*rnd()-16,z=22*rnd()-11;
  put(shore,'dot',i%3?'#48c8ca':'#2294a7',x,-.606,z,.45+rnd()*1.55,.045,.08+rnd()*.21)
 }
 for(let i=0;i<24;i++)shimmers.push(put(scene,'gem','!#fff7cf',30*rnd()-15,-.57,20*rnd()-10,.12));
 function island(x,z,w,d){
  put(shore,'pad','#4dd5c3',x+.04,-.59,z+.13,w+.58,.14,d+.58);
  put(shore,'pad','#145e62',x+.08,-.51,z+.16,w+.4,.16,d+.4);
  put(shore,'pad','#805638',x,-.4,z,w,.54,d);
  put(shore,'pad','#86bc4b',x,-.135,z,w+.06,.33,d+.06);
  put(shore,'pad','#b4d657',x,.018,z,w*.81,.066,d*.81)
 }
 island(0,0,5.4,4.9);
 for(const f of s.flowers){
  island(f.x,f.z,3.84,3.5);
  for(let j=0;j<10;j++){
   const a=j*2.4,rho=1.19+rnd()*.48;
   const x=f.x+Math.cos(a)*rho,z=f.z+Math.sin(a)*rho*.91;
   put(shore,'cone',j%2?'#68a932':'#417e49',x,.17,z,.22,.35+.49*rnd(),.17).rotation.z=.48*Math.sin(a);
   if(j%3===0)put(shore,'dot',j%2?'#fffad5':'#ffb537',x,.33,z,.17)
  }
 }
 for(let i=0;i<70;i++){
  const x=30*rnd()-15,z=(6.6+rnd()*4)*(i%2?-1:1);
  const v=.8+rnd()*2.2;
  put(shore,'dot','#17665e',x,-.25,z,v,.4,v*.95);
  const o=put(shore,'dot',i%3?'#33905c':'#58aa46',x,-.13,z,v*.9,.35,v*.87);
  if(i%3===0)for(let j=0;j<5;j++)put(shore,'dot','#ffa098',x+.3*Math.cos(j*1.256),.13,z+.3*Math.sin(j*1.256),.41,.46,.41)
 }
 for(const side of [-1,1])for(let i=0;i<12;i++){
  const x=(14.7+rnd())*side,z=i*1.55-8.5;
  put(shore,'pad','#2d6e58',x,.2,z,2,1.6,1.8);
  for(let j=0;j<8;j++)put(shore,'cone',j%2?'#7eb752':'#427d40',x+rnd()-.5,1.15,z+rnd()-.5,.45,1.6*rnd()+.4,.45).rotation.z=rnd()-.5
 }
 const home=group(shore);
 put(home,'pad','#74412b',0,.21,0,2.98,.4,2.59);
 for(let i=0;i<5;i++)put(home,'dot',i%2?'#ffb122':'#ffcd3e',0,.58+i*.37,0,2.62-.073*i*i,.86,2.32-.063*i*i);
 put(home,'dot','#593021',0,.98,1.01,.76,.92,.37);
 put(home,'box','#db8142',0,.66,1.36,1.13,.13,.61);
 for(let j=0;j<3;j++)put(home,'dot','#579c32',.28*(j-1),2.49,0,.43,.2,.8).rotation.y=j;
 pack(shore);
 const halo=ring(scene,0,.14,0,'!#fffda7',1.91);
 const colors=['#fff3be','#ff554a','#9c64ff'],petals=[9,5,6],sun=ring(scene,0,.37,0,'!#ffe567',1.45);
 const blooms=s.flowers.map(f=>{
  const k=f.type,obj=group(scene,f.x,.16,f.z);
  put(obj,'dot','#518139',.16,.11,-.16,2.39,.21,2.15);
  for(let j=0;j<5;j++){
   const a=tau/5*j;
   put(obj,'dot',j%2?'#61a843':'#457f40',Math.sin(a)*.85,.18,Math.cos(a)*.85,.48,.22,1.24).rotation.y=a
  }
  for(let i=0;i<petals[k];i++){
   const a=i*tau/petals[k];
   const p=put(obj,k===2?'gem':'dot',colors[k],.69*Math.sin(a),.52,.69*Math.cos(a),[.48,1.18,.96][k],k===1?.67:.38,1.31);
   p.rotation.order='YXZ';p.rotation.y=a;p.rotation.x=-.31
  }
  put(obj,'pad','#bc6421',0,.62,0,1.12,.36,1.12);
  put(obj,'dot','#ffc128',0,.8,0,.99,.47,.99);
  for(let i=0;i<6;i++)put(obj,'gem','!#ffee66',.31*Math.cos(i*1.047),1,.31*Math.sin(i*1.047),.14);
  pack(obj);return obj
 });
 const cells=Array.from({length:12},(_,i)=>{
  const a=i*tau/12;
  return put(scene,'hex','!#ffbd22',Math.sin(a)*2,.39,Math.cos(a)*1.87,.54,.31,.54)
 });
 const gold=put(scene,'gem','!#fff873',0,2,0,.55,.92,.55);
 const bee=group(),shadow=put(scene,'dot','#275c55',0,.14,0,1.25,.05,.84);
 const wings=[];
 for(let k=0;k<5;k++)put(bee,'dot',k%2?'#392332':'#ffb20e',0,0,.46-k*.24,.9-.042*(k-1.7)**2,.86-.04*(k-1.7)**2,.62);
 put(bee,'dot','#ffcf45',0,.045,.57,.98,.94,.89);
 for(const i of [-1,1]){
  put(bee,'dot','#291d32',.27*i,.17,.92,.16,.27,.16);
  put(bee,'dot','!#ffffff',.27*i,.225,.99,.055);
  put(bee,'dot','#42293d',.26*i,.6,.67,.057,.55,.057).rotation.z=-.43*i;
  put(bee,'dot','#573447',.37*i,.84,.67,.19);
  const w=group(bee,.17*i,.3,-.17);wings.push(w);
  put(w,'dot','#cdfffb',i*.52,0,-.13,1.23,.14,.65).rotation.y=i*.43;
  put(w,'dot','#9edbea',i*.32,0,-.49,.78,.13,.48).rotation.y=i*.54
 }
 const bag=Array.from({length:5},()=>put(scene,'hex','#ffe584',0,2,0,.43,.32,.43));
 const trail=Array.from({length:19},()=>put(scene,'gem','!#fff5a0',0,2,0,.14));
 const clouds=Array.from({length:3},()=>{
  const p=group();ring(p,0,.31,0,'!#9defff',1.43);
  for(let i=0;i<5;i++)put(p,'dot',i%2?'#425883':'#6681a6',.56*i-1.12,2.35+.45*Math.sin(i*.81),-.7,1.34,1.13,1.09);
  for(let i=0;i<10;i++)put(p,'box','!#acfcff',rnd()*2.4-1.2,1,rnd()*.77-.3,.038,.46,.038);
  return p
 });
 const sparks=Array.from({length:26},()=>put(scene,'gem','!#ffdf38',0,1,0,.19));
 let old=0;
 function draw(t){
  const v=s.quiet?0:t,dt=Math.max(0,Math.min(.1,t-old));old=t;
  const late=Math.max(0,Math.min(1,(s.t-195)/70));key.color.setRGB(1,.82-.34*late,.5-.24*late);fill.intensity=2.1-late*.57;
  key.position.x=-7+late*15;water.uniforms.time.value=v;water.uniforms.dusk.value=late;
  cells.forEach((o,i)=>o.visible=(i+1)*cfg.target<=12*s.score);
  for(let i=0;i<shimmers.length;i++)shimmers[i].scale.setScalar(.27*Math.max(.04,Math.sin(i*2+v*2)));
  const n=Math.floor(s.t/12)*7%12,focus=s.flowers[n];
  gold.position.set(focus.x,2.05+.19*Math.sin(v*4),focus.z);gold.rotation.y=v*2;gold.visible=sun.visible=!focus.rest;
  sun.position.set(focus.x,.3,focus.z);sun.scale.setScalar(1.5+.1*Math.cos(v*4));
  blooms.forEach((o,i)=>{const f=s.flowers[i];o.scale.setScalar(f.rest?.22+.32*(1-f.rest/9):1);o.rotation.y=.14*Math.sin(v+i)});
  halo.scale.setScalar(1.91+(s.bag.length?.18*Math.sin(v*7):0));
  bee.position.set(s.x,1.65+.11*Math.sin(v*5)+(s.boost?.7:0),s.z);
  if(s.mode==='title'){
   bee.position.set(8.95+Math.sin(v)*1.2,2.7+.36*Math.sin(v*2),Math.cos(v)*1.07);bee.scale.setScalar(2.15);shadow.visible=false
  }else{bee.scale.setScalar(1);shadow.visible=true}
  bee.rotation.y=s.mode==='title'?-.93+.21*Math.sin(v):Math.atan2(s.dx,s.dz);bee.rotation.x=.023*Math.hypot(s.vx,s.vz);bee.visible=!s.hit||s.quiet||Math.floor(t*9)%3!==0;
  wings[0].rotation.z=-.43-.46*Math.sin(v*42);wings[1].rotation.z=-wings[0].rotation.z;
  shadow.position.set(s.x,.135,s.z);
  bag.forEach((b,i)=>{b.visible=i<s.bag.length;if(!b.visible)return;
   b.material=materials.get(colors[s.bag[i]]);const a=t*2+i*tau/s.bag.length;
   b.position.set(s.x+Math.cos(a)*1.25,1.64,s.z+Math.sin(a)*1.25)
  });
  clouds.forEach((o,i)=>{const c=s.clouds[i];o.visible=!!c;if(c){o.position.set(c.x,0,c.z);for(let j=6;j<16;j++)o.children[j].position.y=2.35-((t*3.9+j*.79)%2.2)}});
  sparks.forEach((o,i)=>{o.visible=s.burst>0;if(!o.visible)return;const a=i*2.4,d=(1-s.burst)*(i%3+2);o.position.set(Math.cos(a)*d,2+Math.sin((1-s.burst)*3.14)*2,Math.sin(a)*d);o.scale.setScalar(.38*s.burst)});
  for(let i=trail.length-1;i>=0;i--){const o=trail[i],q=i?trail[i-1].position:bee.position;o.position.lerp(q,1-Math.exp(-dt*27));o.scale.setScalar((s.boost?.38:.15)*(1-i/20));o.visible=!s.quiet}
  r.render(scene,cam)
 }
 return {draw,canvas,dispose(){scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()});for(const m of materials.values())m.dispose();for(const o of Object.values(g))o.dispose();water.dispose();pond.geometry.dispose();r.dispose();canvas.remove()}}
}
