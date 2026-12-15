// Yard units are the original track coordinates. Z is height, positive Y faces the operator.
const CS=.685, SN=Math.sqrt(1-CS*CS), EYE=3380;
const vertex=`
attribute vec3 position, tint;
attribute vec2 uv;
uniform vec4 lens;
varying vec3 color;
varying vec2 tex;
void main(){
 vec3 p=position-vec3(550.,353.,0.);
 float x=p.x*lens.z-p.y*lens.w, y=p.y*lens.z+p.x*lens.w;
 float forward=y*CS+p.z*SN;
 float w=1.-forward/EYE;
 gl_Position=vec4(x*lens.x, (p.z*CS-y*SN)*lens.y, -forward/1700., w);
 tex=uv; color=tint;
}`.replaceAll('CS',String(CS)).replaceAll('SN',String(SN)).replaceAll('EYE',EYE.toFixed(1));
const frag=`
precision highp float;
uniform sampler2D signs;
varying vec3 color;
varying vec2 tex;
void main(){
 float alpha=tex.x<0.?1.:texture2D(signs,tex).a;
 if(alpha<.08) discard;
 gl_FragColor=vec4(color,alpha);
}`;
const shades=new Map();
function rgb(c){
 if(!shades.has(c)){const n=parseInt(c.slice(1),16);shades.set(c,[(n>>16)/255,((n>>8)&255)/255,(n&255)/255])}
 return shades.get(c);
}
export function project(lens,x,y,z){
 const [sx,sy,ca,sa]=lens,dx=x-550,dy=y-353,b=dy*ca+dx*sa,inv=1/(1-(b*CS+z*SN)/EYE);
 return [(1+(dx*ca-dy*sa)*sx*inv)/2,(1+(b*SN-z*CS)*sy*inv)/2];
}
const pt=(x,y,z)=>[x,y,z];
export class Mesh {
 constructor(){this.data=[]}
 clear(){this.data.length=0}
 face(a,b,c,d,col,k=1,uv=null){
  const [r,g,v]=rgb(col),out=this.data;
  const add=(p,i,j)=>out.push(p[0],p[1],p[2],r*k,g*k,v*k,uv?uv[i]:-1,uv?uv[j]:-1);
  add(a,0,1);add(b,2,1);add(c,2,3);
  if(d){add(a,0,1);add(c,2,3);add(d,0,3)}
 }
 // Solid beams may have a grade. The end caps stay normal to the horizontal track.
 beam(a,b,w,h,c){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,u=-dy*w/(len*2),v=dx*w/(len*2);
  const q=(p,j,k)=>pt(p[0]+j*u,p[1]+j*v,p[2]+k*h);
  const A=q(a,-1,0),B=q(b,-1,0),C=q(b,1,0),D=q(a,1,0);
  const E=q(a,-1,1),F=q(b,-1,1),G=q(b,1,1),H=q(a,1,1);
  this.face(E,F,G,H,c);
  if(h>0){
   this.face(D,C,G,H,c,.76);this.face(A,B,F,E,c,.65);
   this.face(A,D,H,E,c,.85);this.face(B,C,G,F,c,.6);
  }
 }
 box(x,y,z,w,d,h,c,a=0){
  const dx=Math.cos(a)*w/2,dy=Math.sin(a)*w/2;
  this.beam([x-dx,y-dy,z],[x+dx,y+dy,z],d,h,c);
 }
 round(x,y,z,r,h,c,n=10,top=r){
  let a=[x+r,y,z],b=[x+top,y,z+h];
  for(let i=1;i<=n;i++){
   const ang=i*2*Math.PI/n,dx=Math.cos(ang),dy=Math.sin(ang);
   const p=[x+r*dx,y+r*dy,z],q=[x+top*dx,y+top*dy,z+h];
   this.face(a,p,q,top?b:null,c,.75-.17*dx-.07*dy);
   if(top)this.face([x,y,z+h],b,q,null,c);
   a=p;b=q;
  }
 }
 // A raked enamel face, including a top bevel and solid edges.
 plane(x,y,z,w,h,c,lift=0,uv=null){
  const point=(a,b)=>[x+w*a/2,y+SN*h*b/2+lift*CS,z-CS*h*b/2+lift*SN];
  this.face(point(-1,-1),point(1,-1),point(1,1),point(-1,1),c,1,uv);
 }
 plate(x,y,z,w,h,c,edge='#192f36'){
  // A recessed case with a lower lip and two mounting faces.
  this.plane(x,y+2,z-5,w+9,h+8,'#102834',-2);
  this.plane(x,y,z,w+5,h+5,edge);
  this.plane(x,y,z,w,h,c,1.1);
 }
}
export class View {
 constructor(canvas){
  const g=this.gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  if(!g)throw Error('Switchyard requires a WebGL-capable browser');
  const program=this.program=g.createProgram();
  for(const [kind,src] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,frag]]){
   const shader=g.createShader(kind);g.shaderSource(shader,src);g.compileShader(shader);
   if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader));
   g.attachShader(program,shader);g.deleteShader(shader);
  }
  g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
  g.useProgram(program);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
  this.lens=g.getUniformLocation(program,'lens');
  this.attrs=['position','tint','uv'].map(k=>g.getAttribLocation(program,k));
  this.buffers=[g.createBuffer(),g.createBuffer()];this.sizes=[0,0];
  this.texture=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.texture);
  for(const p of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,p,g.LINEAR);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,2048,2048,0,g.RGBA,g.UNSIGNED_BYTE,null);
  this.tile=document.createElement('canvas');this.tile.width=512;this.tile.height=80;
  this.ctx=this.tile.getContext('2d');this.labels=new Map();this.next=0;
 }
 // Stable slots for changing numbers, signs and route marks.
 label(mesh,id,value,x,y,z,w,h,color,weight=800){
  if(!value&&value!==0)return;
  let slot=this.labels.get(id);
  if(slot===undefined){slot={index:this.next++};this.labels.set(id,slot)}
  if(slot.index>=100)throw Error('Sign capacity exceeded');
  const a=slot.index%4*512,b=Math.floor(slot.index/4)*80,ctx=this.ctx,s=String(value);
  const stamp=s+'|'+weight;
  if(slot.stamp!==stamp){
   ctx.clearRect(0,0,512,80);ctx.font=weight+' 60px system-ui, sans-serif';ctx.fillStyle='white';ctx.textAlign='center';ctx.textBaseline='middle';
   const width=ctx.measureText(s).width;
   slot.aspect=width/74;slot.stamp=stamp;
   ctx.save();ctx.translate(256,38);ctx.scale(504/Math.max(1,width),1);ctx.fillText(s,0,0);ctx.restore();
   const g=this.gl;g.texSubImage2D(g.TEXTURE_2D,0,a,b,g.RGBA,g.UNSIGNED_BYTE,this.tile);
  }
  const width=Math.min(w,slot.aspect*h),height=Math.min(h,w/slot.aspect);
  mesh.plane(x,y,z,width,height,color,3,[(a+1)/2048,(b+1)/2048,(a+511)/2048,(b+79)/2048]);
 }
 upload(i,mesh){
  const g=this.gl;g.bindBuffer(g.ARRAY_BUFFER,this.buffers[i]);
  g.bufferData(g.ARRAY_BUFFER,Float32Array.from(mesh.data),i?g.DYNAMIC_DRAW:g.STATIC_DRAW);this.sizes[i]=mesh.data.length/8;
 }
 draw(lens){
  const g=this.gl;g.viewport(0,0,g.canvas.width,g.canvas.height);
  g.clearColor(.06,.19,.24,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniform4fv(this.lens,lens);
  for(let i=0;i<2;i++){
   g.bindBuffer(g.ARRAY_BUFFER,this.buffers[i]);
   for(let a=0;a<3;a++){
    const n=this.attrs[a];g.enableVertexAttribArray(n);g.vertexAttribPointer(n,a===2?2:3,g.FLOAT,false,32,a*12);
   }
   g.drawArrays(g.TRIANGLES,0,this.sizes[i]);
  }
 }
 dispose(){const g=this.gl;for(const b of this.buffers)g.deleteBuffer(b);g.deleteProgram(this.program);g.deleteTexture(this.texture)}
}
