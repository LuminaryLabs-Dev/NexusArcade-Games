// Camera-centered sky. The distant ribbons are a world-direction shader, not routes
// or collision objects. Distance, lane spacing and lighting use virtual world units.
export const HORIZON_ID='loose-change.track-horizon/1';
export function installTrackHorizon(T,scene,camera,visible=true){
 const uniforms={anchor:{value:new T.Vector3()},region:{value:0}};
 const material=new T.ShaderMaterial({
  name:HORIZON_ID,uniforms,side:T.BackSide,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:`
    varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec3 ray;
    uniform vec3 anchor;
    uniform float region;
    float pulse(float v,float center,float width,float aa){
      return 1.-smoothstep(width-aa,width+aa,abs(v-center));
    }
    vec3 ribbon(vec3 col,vec3 r,float y,float angle,float spacing,float phase,float mist,vec3 deck,vec3 edge){
      float dy=r.y;
      float d=y/(sign(dy==0.?1.:dy)*max(abs(dy),.0001));
      vec2 world=anchor.xz+r.xz*clamp(d,0.,2600.);
      vec2 x=vec2(cos(angle),sin(angle)),z=vec2(-x.y,x.x);
      float along=dot(world,z);
      float curve=sin(along*.0048+phase)*43.+sin(along*.0091+phase*2.)*13.;
      float w=dot(world,x)-curve+spacing*.5;
      float f=fract(w/spacing)*spacing-spacing*.5;
      float af=abs(f);
      float aa=clamp(fwidth(w)*.66,.045,2.8);
      float span=6.5+1.35*sin(along*.0032+phase);
      float deckMask=1.-smoothstep(span-aa,span+aa,af);
      float lip=pulse(af,span-.68,.34,aa);
      float under=pulse(af,span+.72,.54,aa);
      float dash=smoothstep(.60,.72,fract((along+phase*31.)/21.));
      float line=pulse(f,0.,.23,aa)*dash*(1.-smoothstep(.7,2.3,aa));
      float seams=pulse(fract(along/47.),.5,.026,min(.08,fwidth(along)/47.));
      float pillars=pulse(af,span+1.1,.9,aa)*seams;
      float fog=smoothstep(103.,222.,d)*(1.-smoothstep(mist,2570.,d));
      float small=1.-smoothstep(1.35,2.8,aa)*.6;
      // Keep peripheral approaches clear; low contrast beyond the current district.
      vec3 shaded=deck+line*edge*.35+deck*seams*.09;
      col=mix(col,deck*.60,(under*.62+pillars*.28)*fog);
      col=mix(col,shaded,deckMask*fog*.87);
      col=mix(col,edge,lip*fog*small*.72);
      return col;
    }
    void main(){
      vec3 r=normalize(ray);
      float y=r.y;
      vec3 high=vec3(.008,.014,.044);
      vec3 dusk=vec3(.047,.053,.135);
      vec3 haze=vec3(.140,.103,.212);
      float lift=smoothstep(-.29,.14,y);
      vec3 col=mix(vec3(.024,.030,.069),dusk,lift);
      col=mix(col,high,smoothstep(.075,.78,y));
      float smear=pow(max(0.,dot(normalize(vec3(-.54,.052,-.84)),r)),6.);
      col=mix(col,haze,exp(-abs(y-.009)*11.)*(.35+.43*smear));
      float phase=region*.21;
      col=ribbon(col,r,85.,-.54,147.,2.20+phase,900.,vec3(.033,.047,.098),vec3(.122,.155,.33));
      col=ribbon(col,r,-124.,.57,122.,1.74+phase,1240.,vec3(.044,.054,.110),vec3(.128,.175,.33));
      col=ribbon(col,r,38.,.43,103.,.90+phase,1450.,vec3(.032,.038,.077),vec3(.225,.125,.28));
      col=ribbon(col,r,-57.,-.37,88.,3.62+phase,1310.,vec3(.030,.037,.078),vec3(.108,.167,.31));
      col=ribbon(col,r,-18.,.08,76.,.32+phase,1520.,vec3(.033,.043,.09),vec3(.173,.147,.35));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
 });
 const mesh=new T.Mesh(new T.SphereGeometry(60,32,20),material);
 mesh.name=HORIZON_ID;mesh.renderOrder=-1200;mesh.frustumCulled=false;mesh.visible=visible;
 scene.add(mesh);
 // The engine shifts its foreground origin in Z. Undo that shift for the sky
 // sampling anchor so the backdrop never pops at sector boundaries.
 return {update(origin,seed){
   mesh.position.copy(camera.position);
   uniforms.anchor.value.copy(camera.position);uniforms.anchor.value.z-=origin;
   uniforms.region.value=(Number.parseInt(seed,16)>>>0)%23;
 },dispose(){scene.remove(mesh);mesh.geometry.dispose();material.dispose();}};
}
