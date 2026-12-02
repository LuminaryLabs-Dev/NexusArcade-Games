// Builder-side v1 proposal. Keep this adapter aligned with the host's pinned decoder.
export function projectEntry(metadata, paths) {
  if (metadata.project !== undefined) return packagePath(metadata.project, '.nexus');
  return paths.has('game.nexus') ? 'game.nexus' : null;
}

function packagePath(value, suffix = '') {
  if (typeof value !== 'string' || !value.endsWith(suffix) ||
      /[\\:%?#\x00-\x1f]/.test(value) || value.split('/').some(p => !p || p.startsWith('.')))
    throw Error('Expected a package-relative file path: ' + value);
  return value;
}

function strings(items, label) {
  if (!Array.isArray(items) || items.some(item => typeof item !== 'string' || !item.trim()) ||
      new Set(items).size !== items.length) throw Error('Invalid ' + label);
  return items;
}

export function inspectPackage(metadata, paths, readProject) {
  const project = projectEntry(metadata, paths);
  if (!project) {
    if (!paths.has('index.html')) throw Error('Missing Nexus project or legacy build/index.html.');
    return {format:'legacy-html', entry:'index.html'};
  }
  if (!paths.has(project)) throw Error('Missing project entry: '+project);
  const descriptor = JSON.parse(readProject(project));
  if (descriptor.schemaVersion !== 1 || descriptor.id !== metadata.id ||
      typeof descriptor.version !== 'string' || !descriptor.version.trim() ||
      descriptor.version !== metadata.version) throw Error('Nexus project version or game identity mismatch.');
  const scenes = strings(descriptor.scenes, 'scene paths');
  if (!scenes.includes(descriptor.startScene)) throw Error('Starting scene must be listed in scenes.');
  for (const file of [...scenes,...strings(descriptor.assets,'asset paths')]) {
    if (!paths.has(packagePath(file)) || file === project) throw Error('Missing packaged scene or asset: '+file);
  }
  const inputActions = strings(descriptor.inputActions, 'input actions');
  if (!inputActions.length || typeof descriptor.saveNamespace !== 'string' || !descriptor.saveNamespace.trim())
    throw Error('Declare input actions and the existing save namespace.');
  const requiredCapabilities = strings(descriptor.requiredCapabilities, 'requested capabilities');
  if (descriptor.generation !== undefined) {
    const generation = descriptor.generation;
    if (!generation || !paths.has(packagePath(generation.recipe)) ||
        typeof generation.generatorRevision !== 'string' || !generation.generatorRevision.trim() ||
        !(Number.isSafeInteger(generation.seed) || (typeof generation.seed === 'string' && generation.seed.length)))
      throw Error('Generated worlds require a packaged recipe, generator revision and seed.');
  }
  return {format:'nexus-project',entry:project,startScene:descriptor.startScene,
    inputActions,saveNamespace:descriptor.saveNamespace,requiredCapabilities,htmlFallback:paths.has('index.html')};
}
