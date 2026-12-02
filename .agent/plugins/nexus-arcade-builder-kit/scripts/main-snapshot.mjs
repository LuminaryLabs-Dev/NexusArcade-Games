// Read-only adapter for GitHub hosts without a recursive tree listing tool.
import { execFileSync } from 'node:child_process';
const repo = 'LuminaryLabs-Dev/NexusArcade-Games';
function read(resource) {
  return JSON.parse(execFileSync('gh',['api','--method','GET','repos/'+repo+'/'+resource],
    {encoding:'utf8', maxBuffer:64*1024*1024}));
}
try {
  const commit = read('commits/main');
  const listing = read('git/trees/'+commit.commit.tree.sha+'?recursive=1');
  if (listing.truncated !== false || listing.sha !== commit.commit.tree.sha)
    throw Error('Incomplete base tree');
  const metadataBySlug = Object.create(null);
  for (const entry of listing.tree) {
    const match = /^games\/([a-z0-9][a-z0-9-]*)\/install\/game\.json$/.exec(entry.path);
    if (!match) continue;
    const blob = read('git/blobs/'+entry.sha);
    if (blob.encoding !== 'base64' || blob.sha !== entry.sha) throw Error('Unexpected GitHub blob');
    metadataBySlug[match[1]] = Buffer.from(blob.content,'base64').toString('utf8');
  }
  console.log(JSON.stringify({base:commit.sha,listing,metadataBySlug}));
} catch(error) { console.error(error.message); process.exitCode=1; }
