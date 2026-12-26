// The .nexus document is the parameter contract. This module bakes periodic channels
// once per material; the toon fragment shader reads them in UV-free triplanar space.
const fract=x=>x-Math.floor(x), lerp=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t);
function hash(x,y,seed){let z=Math.imul(x+131,374761393)^Math.imul(y+71,668265263)^seed;z=Math.imul(z^(z>>>13),1274126177);return ((z^(z>>>16))>>>0)/4294967296;}
function field(x,y,n,seed){
 const ax=x*n,ay=y*n,ix=Math.floor(ax),iy=Math.floor(ay);
 const i=(ix%n+n)%n,j=(iy%n+n)%n,tx=smooth(fract(ax)),ty=smooth(fract(ay));
 return lerp(lerp(hash(i,j,seed),hash((i+1)%n,j,seed),tx),lerp(hash(i,(j+1)%n,seed),hash((i+1)%n,(j+1)%n,seed),tx),ty);
}
export function validateTextureRecipe(d){
 if(d?.version!==1||!Number.isInteger(d.seed)||![64,128,256].includes(d.resolution)||!d.materials||!d.slots)throw TypeError('Texture recipe malformed');
 for(const v of Object.values(d.materials)){if(![v.coarse,v.middle,v.fine,v.wear].every(x=>Number.isFinite(x)&&x>=0&&x<=.5)||v.grain?.length!==3||!v.grain.every(x=>Number.isFinite(x)&&x>.01&&x<5)||v.octaves?.length!==3||!v.octaves.every(x=>Number.isInteger(x)&&x>1&&x<=96))throw TypeError('Texture layer out of bounds');}
 for(const key of Object.values(d.slots))if(!d.materials[key])throw TypeError('Texture slot missing '+key);
 return d;
}
export function bakeTextureProfile(profile,size,seed){
 const bytes=new Uint8Array(size*size*4), byte=x=>Math.min(255,Math.max(0,Math.round(x*255)));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,i=(y*size+x)*4;
  bytes[i]=byte(field(u,v,profile.octaves[0],seed));
  bytes[i+1]=byte(field(u,v,profile.octaves[1],seed^0x71f812bd));
  bytes[i+2]=byte(field(u,v,profile.octaves[2],seed^0x21f479ab));
  bytes[i+3]=byte(Math.max(0,(field(u,v,12,seed^0x1052f32a)-.65)*2.7));
 }
 return bytes;
}
export function makeTextureFactory(T,data){
 const d=validateTextureRecipe(data),cache=new Map();
 return {keys:Object.keys(d.materials),slots:d.slots,profile(key){
  const p=d.materials[key]??d.materials.paint;
  if(!cache.has(p)){
   const seed=[...key].reduce((a,b)=>Math.imul(a,31)^b.charCodeAt(0),d.seed);
   const t=new T.DataTexture(bakeTextureProfile(p,d.resolution,seed),d.resolution,d.resolution,T.RGBAFormat);
   t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
   t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;cache.set(p,t);
  }
  return {p,map:cache.get(p)};
 }};
}
