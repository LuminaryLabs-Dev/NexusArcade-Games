try{
 const response=await fetch('./game.mjs.gz');if(!response.ok)throw Error('Game payload unavailable');
 const bytes=new Uint8Array(await response.arrayBuffer());
 const source=bytes[0]===31&&bytes[1]===139?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).blob():new Blob([bytes]);
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
 try{await import(url);}finally{URL.revokeObjectURL(url);}
 document.querySelector('#day').disabled=false;
}catch(error){
 const note=document.querySelector('#boot-error');note.hidden=false;note.textContent='The station could not load. Reload to try again.';console.error(error);
}
