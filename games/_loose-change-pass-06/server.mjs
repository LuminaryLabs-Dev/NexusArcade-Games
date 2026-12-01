import {randomBytes, timingSafeEqual} from 'node:crypto';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {header,validHeader} from './stage/protocol.mjs';
const here=dirname(fileURLToPath(import.meta.url)), require=createRequire(here+'/dependencies/package.json');
const express=require('express'),{ExpressPeerServer}=require('peer'),{WebSocketServer}=require('ws');
const app=express(),server=createServer(app),wss=new WebSocketServer({noServer:true,maxPayload:65536});
const port=Number(process.env.PORT??4860), base='http://127.0.0.1:'+port, rooms=new Map(),workers=new Set();
const mainKey=randomBytes(24).toString('hex');
const random=(n=12)=>randomBytes(n).toString('hex');
const same=(a,b)=>typeof a==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const signalling=ExpressPeerServer(server,{path:'/',allow_discovery:false,proxied:false,createWebSocketServer({path}){
 const signalWS=new WebSocketServer({noServer:true,maxPayload:65536});
 server.on('upgrade',(req,socket,head)=>{
  if(req.url?.split('?')[0]!==path)return;
  if(req.headers.origin!==base){socket.destroy();return;}
  signalWS.handleUpgrade(req,socket,head,ws=>signalWS.emit('connection',ws,req));
 });
 return signalWS;
}});
app.disable('x-powered-by');
app.use('/signal',signalling);
if(process.env.LC_DEBUG){signalling.on('connection',()=>console.log('SIGNAL connected'));signalling.on('message',(_c,m)=>console.log('SIGNAL',m.type));signalling.on('error',e=>console.log('SIGNAL error',e.message));}
app.get('/rtc-local.json',(_req,res)=>{
 const turn=process.env.LC_TURN_PORT, credential=process.env.LC_TURN_SECRET;
 res.set('Cache-Control','no-store').json(turn&&credential?{iceTransportPolicy:'relay',iceServers:[{urls:'turn:127.0.0.1:'+turn+'?transport=tcp',username:'local-test',credential}]}:{iceServers:[]});
});
app.use(express.static(resolve(here,'stage'),{index:false,fallthrough:false,setHeaders(r){r.set('Cache-Control','no-store');r.set('Referrer-Policy','no-referrer');}}));
server.on('upgrade',(req,sock,head)=>{
 if(req.url!=='/room'){if(!req.url?.startsWith('/signal/peerjs?'))socket.destroy();return;}
 if(req.headers.origin!==base){sock.destroy();return;}
 wss.handleUpgrade(req,sock,head,ws=>wss.emit('connection',ws));
});
const send=(ws,m)=>{if(ws?.readyState===1&&ws.bufferedAmount<262144)ws.send(JSON.stringify(m));};
const publicRoom=r=>({transport:r.transport,code:r.code,phase:r.phase,h:r.h,host:r.host,start:r.start,finish:r.finish,roster:[...r.members.values()].map(p=>({id:p.id,ready:p.ready,online:p.ws?.readyState===1}))});
const update=r=>{const m={kind:'room',room:publicRoom(r)};for(const p of [...r.members.values(),...r.spectators.values()])send(p.ws,m);};
const authority=(r,m)=>send(r.worker?.ws,{...m,code:r.code});
const abandon=(r,why)=>{r.phase='abandoned';r.why=why;r.closedAt=Date.now();for(const p of [...r.members.values(),...r.spectators.values()])send(p.ws,{kind:'abandoned',why});update(r);};
function start(r){
 if(r.phase!=='open'||!r.worker||r.members.size<2||[...r.members.values()].some(p=>!p.ready||!p.connected||p.ws?.readyState!==1))return;
 r.phase='countdown';r.start=Date.now()+3500;authority(r,{kind:'start',start:r.start});update(r);
}
function assign(r){
 const worker=[...workers].find(w=>!w.room);if(!worker)return;
 worker.room=r;r.worker=worker;authority(r,{kind:'arm',h:r.h,transport:r.transport,members:[...r.members.values()].map(({id,proof})=>({id,proof}))});
}
wss.on('connection',ws=>{
 let principal=null,worker=null,r=null,count=0,windowStart=Date.now();
 const error=message=>send(ws,{kind:'error',message});
 ws.on('message',raw=>{
  let m;try{m=JSON.parse(raw);}catch{return error('Invalid message');}
  if(!m||typeof m.kind!=='string')return;
  if(process.env.LC_DEBUG && !['pulse','ping','relayFrom','relayTo'].includes(m.kind))console.log('CONTROL',m.kind,m.code??'',!!worker);
  if(Date.now()-windowStart>1000){count=0;windowStart=Date.now();}if(++count>90){ws.close(1008,'Rate limit');return;}
  if(m.kind==='ping')return send(ws,{kind:'pong',t:m.t,now:Date.now()});
  if(m.kind==='worker'){
   if(worker||principal||!same(m.secret,mainKey))return error('Not authorized');
   worker={ws,room:null,last:Date.now()};workers.add(worker);
   for(const r of rooms.values())if(!r.worker&&r.phase==='open'){assign(r);if(worker.room)break;}
   return;
  }
  if(worker){
   const rr=worker.room;
   if(m.kind==='pulse'){worker.last=Date.now();return;}
   if(!rr||m.code!==rr.code)return;
   if(m.kind==='listening'&&rr.phase==='open'&&typeof m.peer==='string'){rr.host=m.peer;update(rr);}
   if(m.kind==='relayTo'&&rr.transport==='ws-local'){
    const p=rr.members.get(m.player)??rr.spectators.get(m.player);
    if(p)send(p.ws,{kind:'relayed',data:m.data});
   }
   if(m.kind==='connected'){const p=rr.members.get(m.player);if(p){p.connected=true;start(rr);}}
   if(m.kind==='finish'&&(rr.phase==='countdown'||rr.phase==='racing')){
    rr.phase='finished';rr.finish=m.finish;rr.closedAt=Date.now();update(rr);
   }
   if(m.kind==='authority-error'&&!['finished','abandoned'].includes(rr.phase))abandon(rr,'Authority lost. This run was not counted.');
   return;
  }
  if(m.kind==='create'||m.kind==='join'){
   if(principal)return error('Already in a room');
   if(m.build!==header('test',1).build||m.protocol!==1)return error('Build does not match');
   let seat=null;
   if(m.kind==='create'){
    if(rooms.size>=8)return error('Room capacity reached');
    let code;do{code=random(3).toUpperCase();}while(rooms.has(code));
    const seed=typeof m.seed==='string'&&/^[\w-]{1,40}$/.test(m.seed)?m.seed:random(10);
    r={code,h:header(seed,1),phase:'open',transport:m.transport==='ws-local'?'ws-local':'peerjs',members:new Map(),spectators:new Map(),created:Date.now(),host:null,worker:null,start:0,finish:[]};
    rooms.set(code,r);
   }else{
    r=rooms.get(String(m.code??'').toUpperCase());
    if(!r)return error('Room not found');
    seat=[...r.members.values(),...r.spectators.values()].find(x=>same(m.resume,x.resume));
    if(!seat&&!['open','countdown','racing'].includes(r.phase))return error('Race closed');
    if(!seat&&r.phase!=='open'){
     if(r.spectators.size>=4)return error('Spectator seats are full');
     const id='S'+(r.spectators.size+1);seat={id,proof:random(18),resume:random(20),spectator:true,ws};r.spectators.set(id,seat);
    }
    if(!seat&&r.members.size>=4)return error('Room is full');
   }
   if(seat){if(seat.ws!==ws){const old=seat.ws;seat.ws=ws;old?.close(1000,'Resumed');}seat.connected=false;}
   else{
    const id='R'+(r.members.size+1);seat={id,proof:random(18),resume:random(20),ready:false,connected:false,ws};r.members.set(id,seat);
   }
   principal=seat;
   send(ws,{kind:'seat',player:seat.id,spectator:!!seat.spectator,joinProof:seat.proof,resume:seat.resume,room:publicRoom(r)});
   if(r.worker)authority(r,{kind:'member',member:{id:seat.id,proof:seat.proof,spectator:!!seat.spectator}});else assign(r);
   update(r);return;
  }
  if(m.kind==='relay'&&principal?.ws===ws&&r.transport==='ws-local'){
   authority(r,{kind:'relayFrom',player:principal.id,data:m.data});return;
  }
  if(m.kind==='ready'&&!principal?.spectator&&principal?.ws===ws&&r.phase==='open'&&m.graph===r.h.graph&&validHeader(m.h)){
   principal.ready=true;update(r);start(r);
  }
 });
 ws.on('close',()=>{
  if(worker){
   workers.delete(worker);const rr=worker.room;
   if(rr){rr.worker=null;if(rr.phase==='open'){rr.host=null;for(const p of rr.members.values())p.connected=false;assign(rr);update(rr);}
    else if(!['finished','abandoned'].includes(rr.phase))abandon(rr,'Authority connection lost. No result was saved.');}
  }
  if(principal?.ws===ws){principal.connected=false;if(r.phase==='open')principal.ready=false;update(r);}
 });
});
const ticker=setInterval(()=>{
 const now=Date.now();for(const w of workers)if(now-w.last>2200)w.ws.terminate();
 for(const [k,r] of rooms){if(r.phase==='countdown'&&now>=r.start){r.phase='racing';update(r);}
  if(now-(r.closedAt??r.created)>(r.closedAt?45000:240000)){
   if(!r.closedAt&&!['finished','abandoned'].includes(r.phase))abandon(r,'Room expired.');
   authority(r,{kind:'release'});if(r.worker)r.worker.room=null;rooms.delete(k);
   for(const o of rooms.values())if(o.phase==='open'&&!o.worker)assign(o);
  }
 }
},200);
if(process.env.LC_QA_HOST_SIGNAL==='1')process.on('SIGUSR2',()=>{
 const r=[...rooms.values()].find(x=>x.phase==='racing');r?.worker?.ws.terminate();
});
server.listen(port,'127.0.0.1',async()=>{
 console.log('READY '+base);
 const {chromium}=require(process.env.LC_PLAYWRIGHT_MODULE??'playwright-core');
 const browser=await chromium.launch({executablePath:process.env.LC_CHROMIUM,headless:true,args:['--allow-loopback-in-peer-connection','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--no-sandbox']});
 for(let i=0;i<2;i++){
  const p=await browser.newPage();p.on('pageerror',e=>console.error('AUTHORITY',e.message));
  await p.goto(base+'/authority.html');await p.evaluate(key=>import('/authority.mjs').then(x=>x.run(key)),mainKey);
 }
 console.log('NEUTRAL WORKERS READY');
 const quit=async()=>{clearInterval(ticker);await browser.close();server.close();process.exit(0);};
 process.on('SIGINT',quit);process.on('SIGTERM',quit);
}).on('error',e=>{console.error(e);process.exit(1);});
