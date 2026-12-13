// One scene-level pricing decision, outside the rendering loop. No host methods,
// game state, player data, network credentials or storage are exposed to Camel.
import { loadBrowserRuntime } from '../vendor/camel/browser.js';
const sha = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
  n=>n.toString(16).padStart(2,'0')).join('');

export async function rainTable(config, signal) {
  signal.throwIfAborted();
  if(config?.rule!=='scenes/rain.camel'||config.grant!=='read-rain-tariff')throw Error('Rain tariff grant denied');
  const {base,mix,coast}=config;
  if(base!==50||![mix,coast].every(n=>Number.isInteger(n)&&n>=0&&n<=8))throw Error('Invalid tariff');
  const response=await fetch(new URL('../scenes/rain.camel',import.meta.url),{signal});
  if(!response.ok)throw Error('Missing rain rule');
  const bytes=await response.arrayBuffer();
  if(bytes.byteLength>4096||await sha(bytes)!==config.sha256)throw Error('Rain rule integrity failure');
  const runtime=await loadBrowserRuntime();
  signal.throwIfAborted();
  const id=crypto.randomUUID();
  const job={id,source:new TextDecoder('utf-8',{fatal:true}).decode(bytes),filename:'rain.camel',
    resolveImports:false,entry:'Main',args:[],action:'run',hostCapabilities:[],
    steps:3000,tasks:1,callDepth:8,timeoutMs:2500};
  let consumed=false, denied=false;
  const cancel=()=>runtime.cancel(id);
  signal.addEventListener('abort',cancel,{once:true});
  try{
    const receipt=JSON.parse(await runtime.execute(JSON.stringify(job),(_,message)=>{
      const packet=JSON.parse(message);
      if(packet.kind==='log')return;
      if(packet.kind==='input'&&!consumed&&!signal.aborted){
        consumed=true;
        runtime.reply(packet.id,JSON.stringify({ok:true,value:{base,mix,coast}}));
      }else{
        denied=true;
        runtime.reply(packet.id,JSON.stringify({ok:false,error:'No additional grants'}));
      }
    }));
    signal.throwIfAborted();
    const table=receipt.value;
    if(denied||!consumed||receipt.status!=='PASS'||!Array.isArray(table)||table.length!==8||
       table[0]!==base||!table.every(n=>Number.isInteger(n)&&n>=18&&n<=base))
      throw Error('Invalid rain tariff result');
    return Object.freeze(table);
  }finally{signal.removeEventListener('abort',cancel)}
}
