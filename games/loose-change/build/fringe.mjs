export function installFringe(view,T,impact){
 const buffer=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
 const uniforms={sceneTex:{value:buffer.texture},px:{value:new T.Vector2(1,1)},burst:{value:0}};
 const m=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,
 vertexShader:'varying vec2 vUV; void main(){vUV=uv; gl_Position=vec4(position.xy,0.0,1.0);}',
 fragmentShader:`
 varying vec2 vUV;
 uniform sampler2D sceneTex;
 uniform vec2 px;
 uniform float burst;
 void main(){
   vec2 d=vUV-.5;
   float edge=pow(clamp(length(d)*1.55,0.,1.),1.65);
   vec2 fringe=normalize(d+vec2(.0001))*px*(.42+2.15*edge+1.65*burst);
   vec4 g=texture2D(sceneTex,vUV);
   vec3 rgb=vec3(texture2D(sceneTex,vUV+fringe).r,g.g,texture2D(sceneTex,vUV-fringe).b);
   rgb*=1.0-.22*edge;
   gl_FragColor=vec4(rgb,1.0);
   #include <colorspace_fragment>
 }`});
 const scene=new T.Scene(),cam=new T.Camera();scene.add(new T.Mesh(new T.PlaneGeometry(2,2),m));
 const size=new T.Vector2();const api={frames:0};
 view.setPresentationEffect((r,source,camera)=>{
   r.getDrawingBufferSize(size);
   if(buffer.width!==size.x||buffer.height!==size.y){buffer.setSize(size.x,size.y);uniforms.px.value.set(1/size.x,1/size.y);}
   uniforms.burst.value=impact()?1:0;
   r.setRenderTarget(buffer);r.render(source,camera);
   r.setRenderTarget(null);r.render(scene,cam);api.frames++;
 });
 return api;
}
