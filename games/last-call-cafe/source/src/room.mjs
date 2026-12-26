import * as T from './scene-vendor.mjs';
import {makeTextureFactory} from './texture-factory.mjs';
const C={wood:0x44261e,lightwood:0x754630,cutwood:0x85563b,green:0x244340,tile:0x294643,rim:0x987650,brass:0xbd8e48,black:0x152524,tan:0x895945,plaster:0x323f3a,chrome:0x8e9b98};
// Quantize total diffuse irradiance once: every surface shares six exposure bands.
const toonBands=[.15,.23,.34,.50,.74,1.03];
const bandLimits=[.12,.21,.34,.53,.78];
const lightingChunk=T.ShaderChunk.lights_toon_pars_fragment
 .replace('getGradientIrradiance( geometryNormal, directLight.direction )','max( dot( geometryNormal, directLight.direction ), 0.0 )')
 .replaceAll('BRDF_Lambert( material.diffuseColor )','BRDF_Lambert( vec3( 1.0 ) )');
const glslFloat=n=>n.toFixed(3);
let textureFactory;
function material(color,source={},surface='paint'){
 const {p,map}=textureFactory.profile(surface);const local=source.local===true,cut=source.cut??new T.Vector4(0,0,1,1);
 const sash=source.aperture===true;
 const m=new T.MeshToonMaterial({color,map:source.map??null,vertexColors:source.vertexColors??false,
  emissive:source.emissive??0x000000,emissiveMap:source.emissiveMap??null,emissiveIntensity:source.emissiveIntensity??1,normalMap:source.normalMap??null,normalScale:source.normalScale??new T.Vector2(1,1),side:source.side??T.FrontSide});
 m.onBeforeCompile=shader=>{
  shader.uniforms.cafMap={value:map};
  shader.uniforms.cafGain={value:new T.Vector4(p.coarse,p.middle,p.fine,p.wear)};
  shader.uniforms.cafAniso={value:new T.Vector3(...p.grain)};
  shader.uniforms.cafCut={value:cut};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 cafCoord;\nvarying vec3 cafObject;')
   .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
    vec4 cafPoint=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     cafPoint=instanceMatrix*cafPoint;
    #endif
    cafCoord=${local?'transformed':'(modelMatrix*cafPoint).xyz'};
    cafObject=transformed;`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 cafCoord;
    varying vec3 cafObject;
    uniform sampler2D cafMap;
    uniform vec4 cafGain;
    uniform vec3 cafAniso;
    uniform vec4 cafCut;
  `).replace('#include <lights_toon_pars_fragment>',lightingChunk)
   .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',`
    vec3 lightSum = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    float luma = dot(lightSum, vec3(.2126, .7152, .0722));
    float band = ${glslFloat(toonBands[0])};
    ${bandLimits.map((limit,i)=>`band = mix(band, ${glslFloat(toonBands[i+1])}, smoothstep(${glslFloat(limit-.012)}, ${glslFloat(limit+.012)}, luma));`).join('\n')}
    vec3 tint = clamp(lightSum / max(luma, .028), vec3(.45), vec3(1.75));
    ${sash?`vec2 uv=(cafObject.xy-cafCut.xy)/max(vec2(.0001),cafCut.zw);
    if(uv.x>.14&&uv.x<.86&&uv.y>.15&&uv.y<.86&&abs(uv.x-.5)>.046&&abs(uv.y-.5)>.045)discard;`:''}
    vec3 uvw=cafCoord*cafAniso;
    vec3 blend=abs(${local?'normalize(cross(dFdx(cafCoord),dFdy(cafCoord)))':'inverseTransformDirection(normal,viewMatrix)'});
    blend=blend*blend;blend/=max(.001,blend.x+blend.y+blend.z);
    vec4 n=texture2D(cafMap,uvw.yz+vec2(.11,.39))*blend.x+texture2D(cafMap,uvw.xz+vec2(.31,.83))*blend.y+texture2D(cafMap,uvw.xy)*blend.z;
    float undertone=dot(n.rgb-vec3(.5),cafGain.rgb);
    float worn=n.a*cafGain.a;
    vec3 coat=mix(diffuseColor.rgb*(1.+undertone*1.7),diffuseColor.rgb*1.28+vec3(.012,.006,0.),worn);
    vec3 outgoingLight = coat * band * mix(vec3(1.0), tint, .46) + totalEmissiveRadiance;
   `);
 };
 m.customProgramCacheKey=()=> 'last-call-six-textured:'+local+':'+sash;
 return m;
}
export function makeRoom(canvas,textureRecipe){
 textureFactory=makeTextureFactory(T,textureRecipe);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.30));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const scene=new T.Scene();scene.background=new T.Color(0x131f24);scene.fog=new T.Fog(0x131f24,10,29);
 const pass=location.hostname.match(/^(localhost|127\.0\.0\.1)$/)&&new URLSearchParams(location.search).has('qa')?Math.max(1,Math.min(5,Number(new URLSearchParams(location.search).get('pass')||5))):5;
 const camera=new T.PerspectiveCamera(65,1,.04,48);
 const rect=new T.BoxGeometry(1,1,1), cyl=new T.CylinderGeometry(1,1,1,24), sphere=new T.SphereGeometry(1,18,12);
 const treatments={wood:'wood',lightwood:'wood',cutwood:'wood',rim:'wood',green:'paint',tile:'ceramic',plaster:'plaster',brass:'brass',chrome:'brass',black:'paint'};
 const mats=new Map(); const mat=k=>{if(!mats.has(k))mats.set(k,material(C[k]??k,{},treatments[k]??(typeof k==='number'?'stone':'paint')));return mats.get(k);};
 function mesh(g,m,x,y,z,w,h,d,group=scene){const o=new T.Mesh(g,typeof m==='object'?m:mat(m));o.position.set(x,y,z);o.scale.set(w,h,d);o.receiveShadow=o.material.isMeshToonMaterial;o.castShadow=o.receiveShadow;group.add(o);return o;}
 const box=(x,y,z,w,h,d,m,g)=>mesh(rect,m,x,y,z,w,h,d,g), column=(x,y,z,r,h,m,g)=>mesh(cyl,m,x,y,z,r,h,r,g), orb=(x,y,z,a,b,c,m,g)=>mesh(sphere,m,x,y,z,a,b,c,g);
 const hits=[], actions=new Map(), texts=[];
 function surface(id,x,y,z,w,h,look={},action=null){
  const surface=new T.Group();surface.position.set(x,y,z); if(look.angle)surface.rotation.x=look.angle;
  if(look.yaw)surface.rotation.y=look.yaw;scene.add(surface);
  if(look.frame!==false)box(0,0,-.02,w+.032,h+.032,.028,look.trim||'rim',surface);
  const textureCanvas=document.createElement('canvas');textureCanvas.width=1024;textureCanvas.height=Math.max(192,Math.floor(1024*h/w));
  const ctx=textureCanvas.getContext('2d');const map=new T.CanvasTexture(textureCanvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const basic=new T.MeshBasicMaterial({map,side:T.FrontSide,toneMapped:false});const o=new T.Mesh(new T.PlaneGeometry(w,h),basic);surface.add(o);
  if(action){o.userData.action=action;o.userData.hit=id;hits.push(o);actions.set(id,o);}
  let last;
  const format=(spec)=>{
   const k=JSON.stringify(spec);if(k===last)return;last=k;
   const W=textureCanvas.width,H=textureCanvas.height, paper=spec.theme==='paper', good=spec.theme==='active', disabled=spec.theme==='disabled', warn=spec.theme==='warn';
   ctx.fillStyle=paper?'#f0d8ac':good?'#e9b866':warn?'#683d2e':disabled?'#243536':'#172b2a';ctx.fillRect(0,0,W,H);
   ctx.strokeStyle=paper?'#997950':good?'#fff0b2':warn?'#d28b5c':'#987753';ctx.lineWidth=8;ctx.strokeRect(12,12,W-24,H-24);
   ctx.textAlign='center';ctx.textBaseline='middle';
   const lines=(spec.lines||[]).slice(0,5);const n=lines.length, pad=Math.max(24,H*.11), lineHeight=(H-pad*2)/Math.max(1,n);
   lines.forEach((s,i)=>{let sz=Math.min(lineHeight*(i===0?.76:.57),i===0?140:86);ctx.font=Math.max(25,Math.floor(sz))+'px '+(i===0?'CafeTitle':'CafeNotes');while(ctx.measureText(s).width>W*.90&&sz>21){sz-=3;ctx.font=sz+'px '+(i===0?'CafeTitle':'CafeNotes');}ctx.fillStyle=paper||good?'#2c251d':i===0?'#ffe9bc':disabled?'#98b3a7':'#e6cda1';ctx.fillText(s,W/2,pad+(i+.5)*lineHeight);});
   map.needsUpdate=true;
  };
  const r={format,visible:v=>{surface.visible=v;},o,surface};texts.push(r);return r;
 }
 // A cold street wash separates the silhouettes. Two amber pendants light the worktop;
 // the left pendant is the shadow key, focused on the machine and brass ticket stand.
 const hemi=new T.HemisphereLight(0xb1cde4,0x534561,.78);scene.add(hemi);
 function spot(x,y,z,target,col,power,angle,shadow=false){
  const l=new T.SpotLight(col,power,9,angle,.36,2);
  l.position.set(x,y,z);l.target.position.set(...target);scene.add(l,l.target);
  if(shadow){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.camera.near=.15;l.shadow.camera.far=7;l.shadow.bias=-.00045;l.shadow.normalBias=.018;}
  return l;
 }
 spot(-1.58,2.64,.13,[-1.18,1.03,.55],0xffc68d,37,.60,true);
 spot(1.62,2.64,.13,[1.54,1.02,.55],0xffb676,32,.62);
 spot(0,2.51,1.85,[0,1.13,.15],0xffd5aa,15,.83);
 spot(-.6,2.48,-.73,[.0,1.43,-1.9],0xa5c3df,13,.72);
 spot(-2.50,2.42,-3.86,[-1.2,1.3,-.16],0x79afe8,38,.82);
 spot(-2.1,2.90,-1.45,[-2.10,1.70,-4.08],0x78a7e5,22,.9);
 spot(1.60,2.86,-1.22,[2.30,1.72,-4.10],0xffa86a,17,.88);
 if(pass>=4){
  spot(0,2.46,4.59,[0,.03,5.63],0xffae6b,14,.72);
  spot(2.81,2.63,2.68,[3.21,.37,2.41],0xe3a573,13,.72);
  spot(-.45,2.64,9.70,[-.30,.02,7.37],0x88a4d1,14,.91);
  scene.fog.color.set(0x23313e);scene.background.set(0x1c2836);
 }
 const edge=new T.DirectionalLight(0xa8bddf,.67);edge.position.set(2,2.9,4);scene.add(edge);
 box(0,-.10,.15,8.2,.20,9.2,'wood');box(0,3.22,.13,8.2,.18,9.2,'wood');
 box(-4,1.52,.1,.18,3.05,9.0,'plaster');// Split the walls around the actual window and the walkable entry.
 box(4,.47,.1,.18,.94,9.0,'plaster');box(4,2.79,.1,.18,.64,9.0,'plaster');
 box(4,1.70,-2.16,.18,1.52,4.52,'plaster');box(4,1.70,3.88,.18,1.52,1.19,'plaster');
 box(0,1.54,-4.3,8.12,3.08,.18,'plaster');
 for(const side of [-1,1]){
  box(side*2.65,.455,4.60,2.9,.91,.16,'plaster');
  box(side*2.65,2.686,4.60,2.9,.827,.16,'plaster');
  box(side*1.42,1.59,4.60,.44,1.36,.16,'plaster');
  box(side*3.96,1.59,4.60,.28,1.36,.16,'plaster');
 }
 box(0,2.93,4.6,2.42,.34,.16,'plaster');
 box(0,.006,4.61,2.35,.04,.32,'brass');
 for(const x of [-1.20,1.20])box(x,1.38,4.59,.125,2.72,.24,'lightwood');
 box(0,2.72,4.59,2.47,.13,.24,'lightwood');
 box(0,-.09,7.65,9.6,.17,6.15,0x23353d);
 box(0,-.079,11.0,14,.16,1.1,0x181f2b);
 const benchFallback=[],windowFallback=[],lampFallback=[],lanternFallback=[];

 const grout=material(0x182421,{},'stone'),finish=['tile','plaster','green'];
 for(let k=0;k<15;k++)for(let j=0;j<4;j++){const x=-3.79+k*.54,y=.28+j*.38;box(x,y,-4.17,.52,.357,.045,finish[(k*17+j*7)%3]);}
 for(let i=0;i<36;i++){const z=-4.3+i*.243;box(0,.003,z,8.05,.006,.008,grout);}
 for(let x of [-3.45,3.45]){box(x,1.48,-2.65,.14,2.9,.12,'rim');box(x>0?3.83:x,1.48,x>0?3.56:2.5,.14,2.9,.12,'rim');}
 // The street is a lit set behind a deep window recess, never a screen overlay.
 const glass= new T.MeshBasicMaterial({color:0x183347});box(-2.53,1.93,-4.052,1.95,1.38,.035,glass);
 box(-2.53,2.64,-3.99,2.08,.065,.14,'rim');box(-2.53,1.22,-3.99,2.08,.065,.14,'rim');
 for(const x of [-3.55,-2.53,-1.51])box(x,1.93,-3.99,.058,1.40,.14,'rim');
 box(-2.53,1.97,-3.99,2.02,.052,.13,'rim');
 const outside=[0x15262c,0x20343c,0x15232d];for(let i=0;i<12;i++){const x=-3.46+i*.174,h=.16+(Math.sin(i*2.9)+1)*.24;box(x,1.28+h/2,-4.018,.16,h,.026,new T.MeshBasicMaterial({color:outside[i%3]}));for(let k=0;k<3;k++)box(x,1.35+k*.13,-3.998,.025,.031,.007,new T.MeshBasicMaterial({color:(i+k)%3?0x416066:0xe4a768}));}
 orb(-1.83,2.36,-3.964,.10,.10,.012,new T.MeshBasicMaterial({color:0xe1ca9a}));
 // Shelving, tile backsplash and the service front are room geometry, not extra generated inventory.
 for(const y of [1.28,1.85,2.43])box(2.56,y,-3.82,2.31,.070,.61,'lightwood');
 for(const x of [1.48,3.63])box(x,1.8,-3.71,.067,1.57,.54,'lightwood');
 const counterFallback=group(0,0,0);
 box(0,.47,.19,4.93,.94,1.59,'wood',counterFallback);box(0,.950,.19,5.08,.10,1.70,'lightwood',counterFallback);box(0,1.015,.19,5.12,.030,1.74,'cutwood',counterFallback);
 box(0,.84,1.01,4.94,.043,.046,'brass',counterFallback);box(0,.16,1.01,4.92,.046,.046,'rim',counterFallback);
 for(let j=0;j<10;j++)box(-2.33+j*.52,.51,1.0,.017,.66,.045,'rim',counterFallback);
 // Inset painted field and shallow fluting give the dark counter broad readable planes.
 for(let j=0;j<9;j++){
  const x=-2.07+j*.517;box(x,.49,.992,.454,.576,.037,'green',counterFallback);
  for(const dx of [-.145,-.073,0,.073,.145])box(x+dx,.49,1.017,.014,.515,.02,'tile',counterFallback);
 }
 box(0,.13,1.012,4.91,.075,.045,'black',counterFallback);
 for(const x of [-1.58,1.62]){
  const fixture=group(x,0,.13);lampFallback.push(fixture);
  column(0,3.01,0,.022,.40,'black',fixture);
  const shade=mesh(new T.ConeGeometry(.23,.18,28,1,true),mat('black'),0,2.76,0,1,1,1,fixture);shade.rotation.x=Math.PI;
  column(x,2.652,.13,.16,.024,new T.MeshBasicMaterial({color:0xffd68d}));
 }
 // Rail, paper, furniture and actual tools replace the instruction placards.
 const ink=0x161c1d,cream=0xf0d6a2,copper=0xaf6849,red=0x823d40,blue=0x37616c;
 function fixed(color){return new T.MeshBasicMaterial({color});}
 function group(x,y,z){const g=new T.Group();g.position.set(x,y,z);scene.add(g);return g;}
 function limb(x,y,z,w,h,d,m,g,angle){const o=box(x,y,z,w,h,d,m,g);o.rotation.z=angle;return o;}
 function target(id,action,x,y,z,w,h,d,build){
  const g=group(x,y,z);build(g);
  const hit=box(0,0,0,w,h,d,new T.MeshBasicMaterial({visible:false}),g);
  hit.userData.action=action;hit.userData.hit=id;hits.push(hit);actions.set(id,hit);
  return {g,visible:v=>{g.visible=v;}};
 }
 // A view into the rainy lane; layered silhouettes, sill, curtain, and a real aisle light.
 for(let i=0;i<32;i++){
  const x=-3.45+((i*37)%97)/52,y=1.4+((i*29)%89)/71;
  limb(x,y,-3.979,.006,.055+(i%4)*.020,.004,fixed(i%5?0x385363:0x52758a),scene,-.29);
 }
 box(-2.52,1.19,-3.92,2.22,.082,.30,'lightwood');
 for(let i=0;i<8;i++)box(-3.46+i*.076,2.04,-3.87,.084,1.10,.05,i%2?red:0x643239);
 for(const y of [.28,1.07])box(0,y,-4.033,7.86,.055,.10,'rim');
 for(const x of [-3.89,3.89]){box(x,3.00,.10,.17,.24,8.9,'rim');box(x,.51,-.78,.18,.72,6.56,'tile');}
 for(const z of [-2.9,-.96,1.04,3])box(0,3.064,z,8.0,.13,.14,'wood');
 // Shelved porcelain and a service pantry break up the backdrop.
 for(const [ix,y] of [1.37,1.94,2.51].entries())for(let i=0;i<7;i++){
  const x=1.57+i*.304+(ix===0?(i%3-1)*.024:0);
  if(ix===1&&(i===2||i===3))continue;
  if(ix===2){box(x,y+.12,-3.66,.17,.24,.20,[blue,'green',red][i%3]);box(x,y+.25,-3.66,.19,.035,.21,'rim');}
  else{const tall=i===5&&ix===0;column(x,y+(tall?.081:.054),-3.60,tall?.103:.082,tall?.155:.10,i%3===0?0xc7d3bd:cream);if(i===1||i===4)column(x,y+.012,-3.60,.105,.026,0xc9b082);const h=mesh(new T.TorusGeometry(.032,.009,8,16),mat(cream),x+.087,y+.058,-3.60,1,1,1);}
 }
 // Pass 2: an L-shaped seating nook, two separate bays and a window you can see through.
 if(pass>=2){
  for(const [z,len] of [[.95,1.34],[2.71,1.42]]){
   const g=group(3.65,0,z);benchFallback.push(g);
   box(0,.43,0,.47,.13,len,red,g);box(.159,.72,0,.15,.48,len,red,g);
   for(const zz of [-.47,.47])box(0,.20,zz,.39,.39,.084,'wood',g);
   box(2.67,.705,z,.72,.075,.68,'lightwood');
   column(2.67,.35,z,.076,.70,'black');column(2.67,.038,z,.19,.064,'black');
   column(2.55,.749,z-.15,.073,.032,cream);column(2.55,.796,z-.15,.037,.079,cream);
   box(2.83,.752,z+.125,.16,.025,.099,red);
  }
  for(const x of [-3.75,3.90])box(x,.56,2.1,.12,.052,3.18,'rim');
  const sash=group(3.92,1.69,1.73);windowFallback.push(sash);
  for(const y of [-.75,0,.75])box(.025,y,0,.16,.069,3.24,'lightwood',sash);
  for(const z of [-1.61,-.76,.76,1.61])box(.025,0,z,.165,1.52,.081,'lightwood',sash);
  box(-.11,-.75,0,.38,.065,3.34,'lightwood',sash);
  for(const z of [-1.21,-.49,.25,.98])for(const y of [-.43,.27]){
   const rain=box(.095,y,z,.008,.26,.010,fixed(0x4b6573),sash);rain.rotation.x=-.23;rain.userData.keepFixtureOverlay=true;
  }
  spot(3.82,2.43,1.74,[2.55,.67,1.83],0x83b8e5,17,.85);
 }
 box(3.73,.56,-2.34,.33,1.12,.92,'wood');box(3.73,1.14,-2.34,.40,.075,1.0,'lightwood');
 for(let j=0;j<5;j++)box(3.54,.25+j*.156,-2.34,.03,.031,.80,'rim');
 const plantFallback=group(-3.61,0,3.65);const pot=column(0,.22,0,.17,.39,copper,plantFallback);
 for(let i=0;i<9;i++){const a=i*2.4;const leaf=orb(Math.sin(a)*.14,.48+(i%3)*.092,Math.cos(a)*.12,.070,.235,.048,i%2?0x325954:0x497063,plantFallback);leaf.rotation.z=Math.sin(a)*.67;}
 for(let i=0;i<8;i++)for(let j=0;j<2;j++){
  const x=-3.51+i*.57,z=1.55+j*.33;box(x,.008,z,.55,.01,.31,(i+j)%2?0x293935:0x392b2a);
 }
 // Pass 3: wrap an actual lane around the envelope, framed by the front door and side sash.
 if(pass>=3){
  box(0,3.27,4.70,8.52,.28,.54,0x22272a);
  for(const x of [-4.01,4.01])box(x,1.57,4.64,.31,3.10,.32,'wood');
  for(const x of [-2.74,2.74]){
   const tint=new T.MeshBasicMaterial({color:0xd18a58,transparent:true,opacity:.145,depthWrite:false});
   box(x,1.59,4.71,2.16,1.34,.008,tint);
   for(let i=0;i<5;i++){
    const rain=box(x-.89+i*.34,1.43+(i%3)*.21,4.736,.009,.21,.008,new T.MeshBasicMaterial({color:0x938277,transparent:true,opacity:.35,depthWrite:false}));rain.rotation.z=-.28;
   }
   for(const dx of [-1.03,0,1.03])box(x+dx,1.60,4.805,.048,1.40,.067,'lightwood');
   for(const y of [.91,1.58,2.27])box(x,y,4.805,2.13,.052,.071,'lightwood');
  }
  box(0,2.84,5.07,2.82,.105,.89,red);box(0,2.765,5.58,2.85,.16,.10,red);
  for(const x of [-1.37,1.37])box(x,2.98,4.97,.058,.34,.068,'brass');
  for(let i=0;i<11;i++)for(let j=0;j<6;j++){
   const x=-4.52+i*.86+(j%2)*.21,z=4.95+j*.46;
   box(x,.005,z,.81,.01,.415,[0x34434a,0x37474c,0x2a3d42,0x27373d][(i+j*7)%4]);
  }
  for(const side of [-1,1]){
   const x=5.82*side;box(x,.006,2.01,3.55,.015,6.44,0x25323c);
   for(let i=0;i<4;i++){
    const z=-1.12+i*2.28,y=2.68+.47*(i%3);box(x+1.10*side,y/2,z,1.56,y,2.13,[0x313745,0x3b3339,0x353b3e][i%3]);
    for(const yy of [.95,1.86])for(const dz of [-.54,.36]){
     box(x+.296*side,yy,z+dz,.030,.41,.42,'black');box(x+.269*side,yy,z+dz,.018,.35,.356,fixed(i%3===0?0x4e6275:0x8f6a49));
    }
   }
   const g=group(side*2.96,.018,7.28);lanternFallback.push(g);
   column(0,.50,0,.046,1.0,'black',g);column(0,.06,0,.151,.10,'black',g);
   box(0,1.20,0,.237,.292,.237,fixed(0xd79b5b),g);column(0,1.38,0,.172,.09,'black',g);
   for(const xx of [-.126,.126])for(const zz of [-.126,.126])box(xx,1.19,zz,.038,.32,.038,'black',g);
   spot(side*2.96,1.38,7.27,[side*2.72,.03,6.5],0xffac60,14,.81);
  }
  for(let i=0;i<8;i++){const x=-3.97+i*1.13;box(x,.019,8.0,.91,.048,.16,'rim');}
  const puddle=fixed(0x314250),shine=fixed(0x67645e);
  for(const [x,z,w,h] of [[-1.8,6.67,.56,.31],[1.97,7.52,.68,.36],[.34,8.68,.88,.39],[-2.50,8.86,.57,.23]]){
   const disc=column(x,.028,z,1,.004,puddle);disc.scale.set(w,.004,h);disc.rotation.y=.26;
   for(let k=0;k<4;k++){const streak=box(x+(k-1.5)*.108,.031,z+.052*k,.05+.052*k,.003,.009,shine);streak.rotation.y=.32;}
  }
  for(const side of [-1,1]){
    const x=side*3.53;
    box(x,.44,5.05,.55,.88,.37,'green');box(x,.91,5.05,.58,.07,.42,'rim');
    for(let k=0;k<4;k++)orb(x-.17+k*.112,1.04+(k%2)*.08,5.06,.091,.22,.091,0x36534d);
  }
  for(let i=0;i<32;i++){const h=.55+((i*7)%9)*.11;box(-9.1+i*.60,h*.5,11.05,.49,h,.16,0x222a36);}
  const sign=surface('shop-mark',0,2.929,5.648,2.28,.205,{trim:'brass'});
  sign.format({theme:'dark',lines:['LAST CALL CAFÉ']});
 }
 // One small legible order slip at the rail; surrounding information is physical.
 box(.08,1.105,-.075,.92,.10,.18,'black');box(.08,1.25,-.102,.94,.052,.10,'brass');
 for(const xx of [-.34,.50])box(xx,1.19,-.075,.028,.24,.048,'brass');
 const ticketBoard=surface('ticket',.08,1.115,.205,.96,.355,{angle:-.26,frame:false});
 // Set the slip on the worktop but tilt its face back toward the player.
 ticketBoard.surface.position.y=1.27;
 column(.08,1.453,.112,.018,.020,'brass');
 const clockG=group(.04,2.62,-4.074);
 for(const [rad,depth,z,col] of [[.285,.055,0,'brass'],[.249,.030,.039,cream]]){
  const disk=column(0,0,z,rad,depth,col,clockG);disk.rotation.x=Math.PI/2;
 }
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  limb(Math.sin(a)*.210,Math.cos(a)*.210,.061,.015,i%3?.026:.043,.012,ink,clockG,-a);
 }
 const minute=group(.04,2.62,-4.042),hour=group(.04,2.62,-4.031);
 box(0,.072,0,.017,.174,.013,ink,minute);box(0,.045,0,.024,.114,.013,ink,hour);
 function setClock(time){const m=55+time/60;minute.rotation.z=-m*Math.PI/30;hour.rotation.z=-(11+m/60)*Math.PI/6;}
 // A hinged sign, a wall toggle, a handoff mat and a real rail bell.
 const open=surface('open',.92,1.238,.742,.33,.125,{angle:-.28,trim:'brass'},'open');
 const latch=target('latch','open',1.10,1.34,4.47,.29,.26,.24,g=>{
   box(.01,0,.026,.12,.24,.04,'rim',g);box(-.042,.028,.005,.16,.045,.075,'brass',g);
 });
 const shutter=group(3.67,2.44,1.72);
 const shadeRoll=box(0,-.39,0,.029,.78,2.99,0x736558,shutter);
 const shadeRail=box(0,-.77,0,.045,.04,3.02,'rim',shutter);
 function closingArt(v){const n=v?.58:.0; shadeRoll.scale.y=n;shadeRoll.visible=v;shadeRail.visible=v;shadeRail.position.y=-.78*n;}
 const tillBody=group(2.06,1.04,.10);
 box(0,.082,0,.61,.155,.42,'black',tillBody);box(0,.204,-.025,.49,.15,.30,'green',tillBody);
 box(0,.276,-.11,.36,.085,.12,'brass',tillBody);
 for(let i=0;i<8;i++)box(-.173+(i%4)*.113,.167,.101+(i>>2)*.073,.072,.030,.057,cream,tillBody);
 const till=surface('till',2.06,1.311,.058,.285,.070,{frame:false});
 const queueLights=Array.from({length:3},(_,i)=>orb(1.96+i*.102,1.324,-.064,.028,.027,.024,fixed(0xdcb577)));
 const pause=target('switch','pause',-2.28,1.39,.58,.28,.26,.19,g=>{
  box(0,0,-.048,.22,.24,.079,'black',g);box(0,0,0,.172,.192,.035,'brass',g);
  const lever=box(0,.024,.043,.053,.113,.065,cream,g);g.userData.lever=lever;
  box(0,-.119,-.054,.034,.40,.053,'rim',g);
 });
 const comfort=target('comfort','comfort',-3.08,1.34,.91,.26,.26,.14,g=>{
  box(0,0,0,.20,.18,.091,'green',g);orb(0,0,.061,.054,.056,.044,cream,g);
 });
 const radio=target('radio','mute',-2.10,1.16,.52,.40,.24,.21,g=>{
  box(0,-.005,0,.34,.18,.175,'wood',g);box(-.078,.016,.096,.119,.076,.031,'black',g);
  for(let i=0;i<5;i++)box(-.121+i*.022,.014,.114,.008,.059,.009,'brass',g);
  const dial=orb(.101,.012,.101,.037,.039,.020,'brass',g);g.userData.dial=dial;
  g.userData.lamp=orb(.104,-.047,.104,.016,.014,.018,fixed(0xe7b56c),g);
 });
 const levelDial=target('level-dial','levels',-1.908,1.164,.554,.105,.140,.14,g=>{
  box(0,0,0,.084,.105,.058,'black',g);const knob=orb(0,0,.034,.028,.035,.028,'brass',g);g.userData.knob=knob;
 });
 const serve=target('serve','serve',.62,1.074,.850,.36,.16,.28,g=>{
  box(0,-.045,0,.36,.027,.24,red,g);box(0,-.027,0,.25,.014,.167,'rim',g);
  const plate=column(0,-.008,0,.101,.020,cream,g);g.userData.plate=plate;
 });
 const railStop=target('rail','rail',1.90,1.15,.48,.30,.22,.26,g=>{
  column(0,-.060,0,.116,.035,'black',g);orb(0,0,0,.101,.068,.101,'brass',g);
  column(0,.066,0,.024,.026,copper,g);
 });
 const skip=surface('skip',1.64,1.42,.38,.35,.15,{trim:'brass'},'skip');
 skip.format({theme:'paper',lines:['Skip lull']});
 const controls=surface('controls',-2.37,1.075,.48,.43,.23,{angle:-1.02},'controls');
 const discard=target('discard','discard',-1.82,1.145,.63,.23,.15,.20,g=>{
  box(0,-.043,0,.20,.057,.17,'black',g);box(0,.008,0,.22,.027,.033,'rim',g);
 });
 const seated=target('seat-height','seat',-2.75,1.29,.72,.25,.20,.18,g=>{
  box(0,0,0,.22,.154,.08,'wood',g);box(0,.017,.054,.142,.029,.03,'brass',g);
 });
 const upgradeCards=[-.87,0,.87].map((x,i)=>surface('upgrade'+i,x,1.355,.35,.70,.34,{trim:'brass'},'upgrade'+i));
 const stations=[
  ['grind',-2.17,1.17,.81,.30,.32,.25,g=>{box(0,-.112,0,.26,.06,.24,'black',g);column(0,-.005,0,.095,.18,'green',g);column(0,.117,0,.103,.066,cream,g);for(let i=0;i<4;i++)orb(-.047+i*.031,.155,.012,.021,.012,.014,ink,g);}],
  ['brew',-1.56,1.097,.86,.31,.18,.24,g=>{column(-.040,-.037,-.031,.095,.041,'brass',g);limb(.08,-.02,.037,.195,.045,.044,'black',g,-.22);column(-.041,-.016,-.031,.075,.018,copper,g);}],
  ['steam',-1.09,1.133,.86,.27,.24,.23,g=>{column(0,-.021,0,.087,.15,'chrome',g);column(0,.061,0,.079,.016,ink,g);box(.092,.006,.027,.046,.074,.035,'rim',g);}],
  ['pour',-.65,1.121,.86,.28,.21,.21,g=>{column(0,-.018,0,.075,.13,cream,g);column(0,.053,0,.064,.028,blue,g);box(.079,.022,.044,.040,.061,.040,'brass',g);}],
  ['warm',.05,1.112,.91,.29,.17,.16,g=>{box(0,-.041,0,.254,.07,.154,'black',g);orb(0,.013,0,.105,.041,.062,copper,g);orb(0,.042,.006,.029,.019,.028,'brass',g);}],
  ['chop',1.09,1.072,.889,.28,.11,.21,g=>{box(0,-.036,0,.245,.031,.182,'lightwood',g);const k=box(-.024,.001,0,.175,.017,.047,'chrome',g);k.rotation.y=.52;box(.096,.005,.034,.067,.032,.042,ink,g);}],
  ['toast',1.43,1.111,.91,.27,.17,.18,g=>{box(0,-.021,0,.223,.112,.157,'green',g);box(0,.038,0,.172,.016,.057,ink,g);box(.013,.06,-.005,.102,.048,.042,copper,g);}],
  ['plate',2.12,1.065,.899,.29,.10,.22,g=>{for(let i=0;i<3;i++)column(0,-.039+i*.013,0,.108-.006*i,.012,cream,g);}],
 ].map(([k,x,y,z,w,h,d,build],i)=>target('station'+i,k,x,y,z,w,h,d,build));
 // A slip on a clipboard can still carry story, without an always-on instruction panel.
 const runout=surface('receipt',-2.13,1.058,.455,.48,.205,{angle:-1.02,frame:false});
 const lineRail=new T.Group();scene.add(lineRail);
 box(.59,1.052,.45,2.34,.018,.17,'black',lineRail);for(const z of [.389,.513])box(.59,1.073,z,2.34,.025,.018,'rim',lineRail);
 const bonusBox=box(1.17,1.068,.449,.20,.014,.165,'brass',lineRail);
 const infill=box(1.17,1.079,.449,.185,.010,.148,'green',lineRail);
 const flag=group(1.17,1.095,.347);const flagBlade=box(0,.054,0,.017,.113,.032,'brass',flag);
 const flagTip=box(0,.111,0,.055,.035,.035,cream,flag);
 const bumper=box(1.56,1.079,.447,.039,.070,.16,'rim',lineRail);
 const guideLip=box(1.17,1.077,.547,.188,.020,.018,'brass',lineRail);
 function deliverySignals(timed,padded){flag.rotation.z=timed?0:1.25;guideLip.scale.x=padded?.355:.188;bumper.material=mat(padded?'brass':'rim');}
 const liquid=column(-.49,1.156,.45,.036,.007,0x593722);
 const prepMarker=column(-1.58,1.094,.85,.042,.016,0x493124);
 const savedTicket=box(2.86,.754,2.76,.14,.006,.054,cream);
 const train=group(7.03,1.35,-6);
 box(0,0,0,.22,.28,2.22,fixed(0x3d5365),train);
 for(let i=0;i<5;i++)box(-.124,.026,-.83+i*.414,.011,.075,.22,fixed(0xbf9f6d),train);
 const wetMat=box(0,.033,4.28,1.36,.025,.52,0x2d3a36);
 for(let i=0;i<7;i++)box(0,.049,4.073+i*.068,1.22,.006,.011,0x40504b);
 for(let i=0;i<5;i++){const x=(i%2?-.18:.18);const mark=orb(x,.017,4.01-i*.244,.052,.002,.095,0x394341);mark.rotation.y=i%2?.30:-.24;}
 box(3.65,.68,1.75,.23,1.36,.25,'wood');for(let i=0;i<3;i++){const u=column(3.65+i*.048,.48,1.73,.023,.77+i*.04,[0x7c4544,0x456270,0x424748][i]);u.rotation.z=(i-1)*.1;}
 box(5.52,.49,2.06,.049,.83,.27,'rim');
 box(5.49,1.26,2.30,.019,.19,.30,fixed(0x76899c));
 box(0,.055,7.98,8.25,.095,.15,0x545562);
 const tablePool=spot(1.76,2.0,2.35,[1.92,1.03,.3],0xffba7a,7,.75);
 function storyArt(time,reduced){savedTicket.visible=time>=167;train.visible=time>=232&&time<=246&&!reduced;train.position.z=-6+(time-232)*1.0;}
 function prepArt(type,progress,shown){prepMarker.visible=shown&&progress>0&&(type==='latte'||type==='espresso');liquid.visible=shown&&progress>=(type==='latte'?3:2)&&(type==='latte'||type==='espresso');
  liquid.material=mat(type==='latte'?0xb88d63:0x593722);}
 const reachArm=[];

 // Stylized room inhabitants assembled in this scene; no external character assets.
 const people=[];
 const coats=[0x6e4937,0x455b6b,0x596147,0x6a4b57],faces=[0xad7259,0xd09c73,0x93624e,0xdab293];
 for(let i=0;i<4;i++){const g=new T.Group();g.position.set(-1.53+i*.94,.02,-1.94-i*.11);scene.add(g);people.push(g);
  const w=[.242,.278,.22,.299][i];orb(0,1.04,0,w,.37,.145,coats[i],g);const arm=group(0,0,0);g.add(arm);arm.position.set(-w*.82,1.13,.04);const fore=orb(0,-.11,.02,.068,.155,.067,coats[i],arm);orb(0,-.25,.038,.046,.061,.044,faces[i],arm);reachArm.push(arm);orb(0,1.48,.008,.161,.212,.144,faces[i],g);orb(0,1.59,-.015,.166,.152,.149,'black',g);
  box(0,1.586,.088,.29,.039,.216,'wood',g);for(const e of [-.050,.050])orb(e,1.497,.140,.019,.012,.010,'black',g);
  box(-.09,.43,.01,.115,.71,.134,'black',g);box(.09,.43,.01,.115,.71,.134,'black',g);
 }
 const waitingTags=people.map(g=>orb(.118,1.076,.128,.025,.026,.024,fixed(0xbb8e54),g));
 const props=new Map();
 async function prop(name,x,y,z,width){const loader=new T.GLTFLoader();const g=await loader.loadAsync(new URL('../assets/'+name+'.glb',import.meta.url).toString());const object=g.scene;const b=new T.Box3().setFromObject(object), size=b.getSize(new T.Vector3());const scale=width/Math.max(size.x,size.y,size.z);object.scale.setScalar(scale);object.position.set(x,y-b.min.y*scale,z);object.traverse(o=>{if(!o.isMesh)return;const coat=m=>material(m.color??0xffffff,{side:m.side,local:true,map:m.map,emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity},textureFactory.slots[name]);o.material=Array.isArray(o.material)?o.material.map(coat):coat(o.material);o.castShadow=true;o.receiveShadow=true;});scene.add(object);props.set(name,object);return object;}
 const slotNames=['grinder','portafilter','steaming-pitcher','cream-jug','cloche','chopping-board','toaster','saucers'];
 const slotSize=[.37,.26,.22,.20,.245,.26,.22,.23];
 const slotColor=[0x845345,0xad8053,0xb1b7b4,0xefc990,0xc37f51,0x8e654a,0x48736b,0xf1d5a5];
 function datum(x,y,z,size,color,hide=null,rot=0){return {x,y,z,size,color,hide,rot};}
 const modelSlots=Object.fromEntries(slotNames.map((k,i)=>[k,[datum(stations[i].g.position.x,1.032,stations[i].g.position.z,slotSize[i],slotColor[i],stations[i].g)]]));
 const slots={...modelSlots,
  'counter':[datum(0,0,.19,5.12,0xffffff,counterFallback)],
  'clock':[datum(.04,2.33,-4.10,.58,0xb48f58,clockG)],
  'till':[datum(2.08,1.032,.08,.45,0x416c62,tillBody,-.06)],
  'bell':[datum(1.90,1.033,.48,.242,0xc49747,railStop.g)],
  'bench':[.95,2.71].map((z,i)=>datum(3.57,.004,z,1.37,0x874b50,benchFallback[i],-Math.PI/2)),
  'sash-window':[.89,2.55].map(z=>datum(3.94,.945,z,1.53,0x8c6045,windowFallback[0],-Math.PI/2)),
  'pendant':[-1.58,1.62].map((x,i)=>datum(x,2.667,.13,.49,0x454348,lampFallback[i])),
  'plant':[datum(-3.61,.004,3.65,.76,0x597347,plantFallback)],
  'street-lantern':[-2.96,2.96].map((x,i)=>datum(x,.018,7.28,1.45,0x77634c,lanternFallback[i])),
 };
 const installed=[],viewFixtures=new Map();
 async function dress(){
  if(pass<5)return;
  const res=await fetch(new URL('../assets/flito/manifest.json',import.meta.url));
  if(!res.ok)throw Error('Fixture manifest is missing');
  const entries=await res.json(),loader=new T.GLTFLoader();
  await Promise.all(entries.filter(e=>e.mounted!==false).map(async ({id,file})=>{
   if(!slots[id]||file!==id+'.glb')throw Error('Invalid fixture slot');
   const glb=await loader.loadAsync(new URL('../assets/flito/'+file,import.meta.url).href);
   for(const v of slots[id]){
    const obj=glb.scene.clone(true);obj.rotation.y=v.rot;obj.updateMatrixWorld(true);
    const b=new T.Box3().setFromObject(obj),a=b.getSize(new T.Vector3());
    const factor=v.size/Math.max(a.x,a.y,a.z);
    if(!Number.isFinite(factor)||factor<=0)throw Error('Empty fixture '+id);
    obj.scale.setScalar(factor);
    if(id==='sash-window')obj.scale.set(1.56/a.z,1.50/a.y,.19/a.x);
    obj.updateMatrixWorld(true);
    const boxFit=new T.Box3().setFromObject(obj),center=boxFit.getCenter(new T.Vector3());
    obj.position.set(v.x-center.x,v.y-boxFit.min.y,v.z-center.z);
    obj.traverse(o=>{
     if(!o.isMesh)return;
     const apply=m=>material(m.color??0xffffff,{local:true,side:m.side,map:m.map,
        emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity},textureFactory.slots[id]??'wood');
     o.material=Array.isArray(o.material)?o.material.map(apply):apply(o.material);
     o.castShadow=!['clock','pendant','street-lantern','sash-window'].includes(id);o.receiveShadow=true;
    });
    viewFixtures.set(id, {obj,home:obj.position.clone(),angle:obj.quaternion.clone()});
    if(v.hide){for(const child of v.hide.children)if(!child.userData.action&&!child.userData.keepFixtureOverlay)child.visible=false;}
    scene.add(obj);
   }
   installed.push(id);
  }));
 }
 async function models(){await Promise.all([prop('machine',-1.26,1.035,.117,.78),prop('tray',-.50,1.07,.45,.31),prop('cup',-.49,1.10,.45,.145),dress()]);}

 // Feedback is attached to the real prop position, never drawn over the player view.
 const puffMaterial=new T.MeshBasicMaterial({color:0xe0c7a2,transparent:true,opacity:.29,depthWrite:false});
 const puffGeometry=new T.SphereGeometry(1,7,5);
 const puffs=Array.from({length:12},()=>{const o=new T.Mesh(puffGeometry,puffMaterial);o.visible=false;scene.add(o);return o;});
 const anim=new Map(),life=[];
 let pos=0,pour=0;
 const actionSlots={grind:'grinder',brew:'portafilter',steam:'steaming-pitcher',pour:'cream-jug',warm:'cloche',chop:'chopping-board',toast:'toaster',plate:'saucers',rail:'bell',serve:'tray'};
 function touchTool(action,ok=true,reduced=false){
  const id=actionSlots[action],v=viewFixtures.get(id);
  if(v&&!reduced)anim.set(id,{time:0,ok});
  if(ok&&!reduced&&['brew','steam','pour','warm','toast'].includes(action)&&v){
   for(let i=0;i<3;i++){
    const index=pos++%puffs.length;life[index]={age:-i*.08,x:v.home.x+(.015-i*.012),y:1.16+i*.016,z:v.home.z,seed:i+pos};
   }
  }
  if(ok&&action==='serve')pour=.34;
 }
 function animateTools(dt,reduced){
  for(const [id,event] of anim){
   event.time+=dt;const v=viewFixtures.get(id),u=event.time/.27;
   const w=(u<1&&!reduced)?Math.sin(u*Math.PI):0;
   v.obj.position.copy(v.home);v.obj.position.y+=event.ok?(id==='bell'?-.035:.030)*w:0;v.obj.position.x+=event.ok?0:Math.sin(u*24)*.025*w;
   v.obj.quaternion.copy(v.angle);if(id!=='bell')v.obj.rotateZ((event.ok?.085:-.043)*w);
   if(u>=1||reduced)anim.delete(id);
  }
  pour=Math.max(0,pour-dt);
  for(let i=0;i<puffs.length;i++){
   const p=puffs[i],d=life[i];
   if(!d||reduced){p.visible=false;continue;}
   d.age+=dt;if(d.age>=.57){p.visible=false;life[i]=null;continue;}
   if(d.age<0){p.visible=false;continue;}
   const t=d.age/.57;p.position.set(d.x+Math.sin(d.seed+t*3)*.047*t,d.y+.26*t,d.z-.034*t);
   p.scale.setScalar(.048*Math.sin(Math.PI*t)*(.6+t));p.visible=true;
  }
 }
 function setTray(amount,showCup=true){const x=-.50+(pour>0?(.34-pour)*2.95:Math.max(0,Math.min(1.2,amount))*1.82);const t=props.get('tray'),c=props.get('cup');if(t)t.position.x=x;liquid.position.x=x;if(c){c.position.x=x;c.visible=showCup||pour>0;}}
 function size(){const w=canvas.clientWidth,h=canvas.clientHeight||1;camera.aspect=w/h;if(camera.aspect<.75)camera.fov=76;else camera.fov=65;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
 const ray=new T.Raycaster(),point=new T.Vector2();
 const obstruction=[
  [0,.58,.19,5.00,.90,1.60],[0,1.016,.19,5.12,.029,1.742],
  [-4,1.53,.1,.18,3.05,9],[4,.47,.1,.18,.94,9],[4,2.79,.1,.18,.64,9],
  [4,1.70,-2.16,.18,1.52,4.52],[4,1.70,3.88,.18,1.52,1.19],[0,1.54,-4.3,8.12,3.08,.18],
  [-2.65,.455,4.60,2.9,.91,.16],[2.65,.455,4.60,2.9,.91,.16],
  [-2.65,2.686,4.60,2.9,.827,.16],[2.65,2.686,4.60,2.9,.827,.16],
  ...[-1,1].flatMap(d=>[[1.42*d,1.59,4.60,.44,1.36,.16],[3.96*d,1.59,4.60,.28,1.36,.16]])
 ].map(([x,y,z,w,h,d])=>new T.Box3(new T.Vector3(x-w/2,y-h/2,z-d/2),new T.Vector3(x+w/2,y+h/2,z+d/2)));
 const blockPoint=new T.Vector3();
 function isVisible(o){for(let k=o;k;k=k.parent)if(!k.visible)return false;return true;}
 function getHit(x,y){const b=canvas.getBoundingClientRect();point.set((x-b.left)/b.width*2-1,1-(y-b.top)/b.height*2);ray.setFromCamera(point,camera);const hit=ray.intersectObjects(hits,false).find(r=>r.distance<4&&isVisible(r.object));if(!hit)return null;for(const b of obstruction){if(ray.ray.intersectBox(b,blockPoint)&&ray.ray.origin.distanceTo(blockPoint)<hit.distance-.035)return null;}return hit.object.userData.action;}
 function screenPoint(id){const a=actions.get(id);if(!a||!isVisible(a))return null;a.updateWorldMatrix(true,false);const q=a.getWorldPosition(new T.Vector3()).project(camera),r=canvas.getBoundingClientRect();return {x:r.left+(q.x+1)*r.width/2,y:r.top+(1-q.y)*r.height/2,z:q.z};}
 // Batch only static architectural meshes; animated guests, props and interactive faces keep separate transforms.
 const buckets=new Map();for(const m of [...scene.children]){
  if(!m.isMesh||![rect,cyl,sphere].includes(m.geometry)||m.userData.action)continue;
  const key=m.geometry.id+':'+m.material.id;const a=buckets.get(key)||[];a.push(m);buckets.set(key,a);
 }
 for(const group of buckets.values()){
  if(group.length<3)continue;
  const batch=new T.InstancedMesh(group[0].geometry,group[0].material,group.length);
  for(const [index,o] of group.entries()){o.updateMatrix();batch.setMatrixAt(index,o.matrix);scene.remove(o);}
  batch.castShadow=false;batch.receiveShadow=group[0].receiveShadow;batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();scene.add(batch);
 }
 size();return {camera,scene,renderer,size,models,props,installed,viewFixtures,materialCount:textureFactory.keys.length, touchTool,animateTools,pass,setTray,getHit,screenPoint,ticketBoard,setClock,till,queueLights,pause,open,comfort,radio,railStop,serve,levelDial,upgradeCards,stations,latch,skip,controls,discard,seated,closingArt,deliverySignals,storyArt,prepArt,reachArm,runout,waitingTags,people,bonusBox,infill};
}

