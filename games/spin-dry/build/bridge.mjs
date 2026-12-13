// Transitional browser player. No external module, parent directory or script
// supplied by the descriptor can execute. Only the installed local entry runs.
const read = async name => {
  const response = await fetch('./' + name, {redirect:'error'});
  if (!response.ok) throw Error('Missing ' + name);
  return response.json();
};
try {
  const game = await read('game.nexus');
  if (game.schemaVersion !== 1 || game.startScene !== 'browser.json' ||
      !game.scenes.includes('browser.json') || !game.assets.includes('bridge.mjs') ||
      game.requiredCapabilities.join() !== 'browser-module') throw Error('Unsupported game');
  const scene = await read('browser.json');
  if (scene.format !== 'arcade-browser/1' || scene.id !== game.id ||
      scene.version !== game.version || scene.id !== document.querySelector('meta[name=arcade-id]').content ||
      !game.assets.includes(scene.module)) throw Error('Wrong game');
  switch (scene.module) {
    case 'game.mjs': await import('./game.mjs'); break;
    case 'play.mjs': await import('./play.mjs'); break;
    case 'boot.mjs': await import('./boot.mjs'); break;
    default: throw Error('Unknown entry');
  }
  if (window.frameElement?.classList.contains('arcade-game')) {
    const {connectBoard} = await import('./cabinet.mjs');
    connectBoard(document.title);
  }
  document.documentElement.dataset.installed = scene.id;
} catch (error) {
  const alert = document.createElement('p');
  alert.role = 'alert';
  alert.textContent = 'Game unavailable. Close the player and reinstall this game.';
  document.body.prepend(alert);
  throw error;
}
