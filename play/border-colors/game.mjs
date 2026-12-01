import * as T from '../loose-change/three/three.module.js';
import {palette,boards,borderStatus,won,createRun,select,assign,undo} from './rules.mjs';
const by=id=>document.getElementById(id), canvas=by('map');
const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setClearColor('#1b2c33');
const scene=new T.Scene(), group=new T.Group();scene.add(group);
const cam=new T.OrthographicCamera(-5,5,3,-3,.1,45);cam.position.set(0,12,2.8);cam.lookAt(0,0,0);
scene.add(new T.HemisphereLight('#fff2da','#535e63',2.25));
const lamp=new T.DirectionalLight('#fff2d2',2.3);lamp.position.set(-3,6,-1);scene.add(lamp);
const tileMat=(color)=>new T.MeshStandardMaterial({color,roughness:.72,metalness:.03});
const ray=new T.Raycaster(),point=new T.Vector2(),spacing=2.19;
let run=createRun(), tiles=[], badges=[], selection;
function xz(i){return [(i%3-1)*spacing,(Math.floor(i/3)-(boards[run.index].rows-1)/2)*spacing]}
function box(w,h,d,col,x,y,z){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),tileMat(col));m.position.set(x,y,z);group.add(m);return m;
}
function badge(w,h,x,y,z){
 const layer=document.createElement('canvas');layer.width=256;layer.height=Math.round(256*h/w);
 const tex=new T.CanvasTexture(layer);tex.colorSpace=T.SRGBColorSpace;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
 mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);group.add(mesh);return {layer,tex};
}
function label(b,text,bg,fg,size=41){
 const {layer,tex}=b,ctx=layer.getContext('2d'),w=layer.width,h=layer.height;
 ctx.clearRect(0,0,w,h);
 ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(0,0,w,h,24);ctx.fill();
 ctx.fillStyle=fg;ctx.font='bold '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h/2);
 tex.needsUpdate=true;
}
function clear(){
 for(const mesh of [...group.children]){mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();group.remove(mesh);}
}
function build(){
 clear();const b=boards[run.index];tiles=[];badges=[];
 box(7.21,.28,b.rows*spacing+.64,'#495450',0,-.25,0);
 box(6.98,.12,b.rows*spacing+.42,'#7f795b',0,-.065,0);
 for(let i=0;i<b.count;i++){
  const [x,z]=xz(i);const slab=box(1.97,.32,1.97,'#536469',x,.15,z);slab.userData.i=i;
  tiles.push({slab,tag:badge(1.20,.47,x,.33,z)});
 }
 selection=box(2.09,.22,2.09,'#ebdcaf',0,.083,0);
 for(const edge of b.borders){
  const [ax,az]=xz(edge.a),[bx,bz]=xz(edge.b);const x=(ax+bx)/2,z=(az+bz)/2;
  const foot=box(.62,.34,.61,'#172934',x,.28,z),lever=box(.68,.12,.47,'#b88a56',x,.55,z);
  badges.push({edge,foot,lever,tag:badge(.91,.43,x,.69,z)});
 }
 resize();update();
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 renderer.setSize(w,h,false);const a=w/h;
 const half=Math.max(4.0,3.82/a);
 cam.left=-half*a;cam.right=half*a;cam.bottom=-half;cam.top=half;cam.updateProjectionMatrix();draw();
}
function draw(){renderer.render(scene,cam)}
function update(){
 const b=boards[run.index], colors=run.colors, solved=won(b,colors), counts={open:0,conflict:0,locked:0};
 tiles.forEach(({slab,tag},i)=>{
  const p=palette[colors[i]];slab.material.color.set(p?.color??'#536469');
  label(tag,String.fromCharCode(65+i)+'  '+(p?.symbol??'○'),p?'#1a2930':'#243d45','#fff1d2',65);
 });
 const [x,z]=xz(run.selected);selection.position.set(x,.084,z);
 for(const {edge,lever,tag} of badges){
  const s=borderStatus(colors,edge);counts[s]++;
  lever.rotation.x=s==='conflict'?-.55:s==='open'?-.24:0;
  lever.material.color.set(s==='conflict'?'#df7163':s==='locked'?'#78cbaa':'#b88a56');
  label(tag,(edge.same?'=':'≠')+'  '+({open:'–',locked:'✓',conflict:'×'})[s],
   {open:'#293f47',locked:'#1b594b',conflict:'#8a372e'}[s],'#fff1da',64);
 }
 by('map-title').textContent=b.title;by('counter').textContent='Map '+(run.index+1)+' of '+boards.length;
 by('status').textContent=solved?'Map solved in '+run.moves+' moves! '+(run.index===0?'The next district is open.':'Both boards complete.'):
  'District '+String.fromCharCode(65+run.selected)+': '+(palette[colors[run.selected]]?.name??'unassigned')+' · '+counts.locked+'/'+b.borders.length+' satisfied · '+counts.conflict+' conflicts';
 by('undo').disabled=run.history.length===0;
 by('next').hidden=!solved||run.index===boards.length-1;
 canvas.dataset.selected=String(run.selected);canvas.dataset.conflicts=String(counts.conflict);
 canvas.dataset.assigned=String(colors.filter(c=>c!==null).length);canvas.dataset.solved=String(solved);canvas.dataset.board=String(run.index);
 const info=b.borders.filter(e=>e.a===run.selected||e.b===run.selected).map(e=>
  String.fromCharCode(65+(e.a===run.selected?e.b:e.a))+', '+(e.same?'match':'different')+', '+borderStatus(colors,e));
 canvas.setAttribute('aria-label','District '+String.fromCharCode(65+run.selected)+(info.length?'. Borders with '+info.join('; '):''));
 draw();
}
palette.forEach((p,i)=>{
 const button=document.createElement('button');button.textContent=(i+1)+'  '+p.symbol+'  '+p.name;button.style.background=p.color;
 button.addEventListener('click',()=>{assign(run,i);update();canvas.focus();});by('swatches').append(button);
});
by('undo').onclick=()=>{undo(run);update();canvas.focus();};
by('reset').onclick=()=>{run=createRun(run.index);build();canvas.focus();};
by('next').onclick=()=>{if(!won(boards[run.index],run.colors)||run.index>=boards.length-1)return;run=createRun(run.index+1);build();canvas.focus();};
canvas.addEventListener('pointerdown',e=>{
 const r=canvas.getBoundingClientRect();point.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
 ray.setFromCamera(point,cam);const hit=ray.intersectObjects(tiles.map(t=>t.slab),false)[0];
 if(hit){select(run,hit.object.userData.i);update();canvas.focus();}
});
canvas.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 const m=run.selected;
 if(e.key==='ArrowLeft')select(run,m%3===0?m:m-1);
 else if(e.key==='ArrowRight')select(run,m%3===2?m:m+1);
 else if(e.key==='ArrowUp')select(run,m-3);
 else if(e.key==='ArrowDown')select(run,m+3);
 else if(/^[1-3]$/.test(e.key))assign(run,Number(e.key)-1);
 else if(e.key.toLowerCase()==='z')undo(run);
 else return;
 e.preventDefault();update();
});
new ResizeObserver(resize).observe(canvas.parentElement);build();canvas.dataset.ready='true';
