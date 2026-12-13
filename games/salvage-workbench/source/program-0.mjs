
    try { await import('./src/main.mjs'); }
    catch (error) { const box=document.querySelector('#error'); box.hidden=false; box.textContent=`The workbench could not start: ${error?.message ?? 'unknown loading error'}. Check WebGL support and reload.`; }
  