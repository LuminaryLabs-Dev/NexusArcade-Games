// Validate the data shape only. Executable approval belongs to the pinned player.
export function validateInterface(metadata,d,s){
 const fail=msg=>{throw Error(metadata.id+': '+msg)};
 if(metadata.source||metadata.entry!=='game.nexus'||d.schemaVersion!==1||d.id!==metadata.id||d.version!==metadata.version||
   d.requiredCapabilities?.length!==1||d.requiredCapabilities[0]!=='arcade-interface-v1'||
   d.startScene!=='main.scene.json'||d.scenes?.length!==1||d.scenes[0]!==d.startScene||
   !Array.isArray(d.inputActions)||!d.inputActions.length||!d.saveNamespace)fail('Malformed interface descriptor');
 if(s.id!==d.id||s.version!==d.version||s.format!=='nexus-arcade.interface/1'||s.interface?.head?.[0]!=='head'||s.interface?.body?.[0]!=='body')fail('Invalid interface scene');
 if(!Array.isArray(d.assets)||!Array.isArray(s.programs)||!s.programs.length)fail('Missing assets or programs');
 const all=['game.nexus',...d.scenes,...d.assets];
 if(new Set(all).size!==all.length)fail('Duplicate file');
 for(const p of all){
  if(typeof p!=='string'||!/^[\w./-]+$/.test(p)||p.split('/').some(k=>!k||k.startsWith('.'))||/\.html?$/i.test(p)||['bridge.mjs','browser.json'].includes(p))fail('Unsafe or legacy dependency '+p);
 }
 for(const x of s.programs){
  if(!['module','classic'].includes(x.kind)||!!x.remote===!!x.path)fail('Unknown program');
  if(x.remote){if(!/^https:\/\//.test(x.remote)||metadata.offlineReady)fail('Unexpected online requirement')}
  else if(!d.assets.includes(x.path)||!(/\.m?js$/.test(x.path)))fail('Unlisted program')
 }
 if(s.cabinet&&!d.assets.includes(s.cabinet))fail('Undeclared cabinet adapter');
 return all
}
