// Run only after review, on the trusted release machine. No package code is executed.
import {createHash,createPrivateKey,sign} from 'node:crypto';
import {readFileSync,writeFileSync,lstatSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import assert from 'node:assert/strict';
import {releaseBytes,verifyRelease} from '../.agent/plugins/nexus-arcade-kit/scripts/package-player.mjs';
const [mode,root]=process.argv.slice(2);
assert(['sign','verify'].includes(mode)&&root,'sign-interface.mjs sign|verify games/<slug>');
function read(name){
 const parts=name.split('/');let p=root;
 for(const part of parts){
  assert(/^[\w-][\w.-]*$/.test(part));p=join(p,part);
  assert(!lstatSync(p).isSymbolicLink(),'Link in release');
 }
 return readFileSync(p);
}
const m=JSON.parse(read('install/game.json')),d=JSON.parse(read('build/game.nexus'));
assert.equal(m.entry,'game.nexus');
assert.equal(d.id,m.id);assert.equal(d.version,m.version);
assert.deepEqual(d.requiredCapabilities,['arcade-interface-v1']);
assert.equal(d.startScene,'main.scene.json');
const scene=JSON.parse(read('build/main.scene.json'));
assert.equal(scene.id,m.id);assert.equal(scene.version,m.version);
if(scene.slug!==undefined)assert.equal(scene.slug,m.slug);
const paths=['game.nexus',...d.scenes,...d.assets];
assert.equal(new Set(paths).size,paths.length);
function walk(dir){
 return readdirSync(join(root,dir),{withFileTypes:true}).flatMap(f=>{
  assert(!f.isSymbolicLink());return f.isDirectory()?walk(dir+'/'+f.name).map(x=>f.name+'/'+x):[f.name];
 });
}
const files=paths.map(path=>{
 const b=read('build/'+path);assert(b.equals(read('source/'+path)),path+' source differs');
 return {path,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};
});
const retired=new Set(['bridge.mjs','index.html','browser.json','cover.jpg']);
assert.deepEqual(walk('build').filter(p=>!retired.has(p)||paths.includes(p)).sort(),paths.sort(),'Undeclared build files');
if(mode==='sign'){
 const key=createPrivateKey(readFileSync(process.env.NEXUS_RELEASE_KEY||join(homedir(),'.config/nexus-arcade/release-p256.pem')));
 d.releaseSignature=sign('sha256',releaseBytes(m.slug,d,files),{key,dsaEncoding:'ieee-p1363'}).toString('hex');
}
assert(await verifyRelease(m.slug,d,files),'Untrusted release');
if(mode==='sign')for(const folder of ['source','build'])writeFileSync(join(root,folder,'game.nexus'),JSON.stringify(d,null,2)+'\n');
console.log(m.id,m.version,'signature verified');
