import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, sep } from 'node:path';

async function walk(directory) {
  const paths = [];
  for (const entry of await readdir(directory,{withFileTypes:true})) {
    const path = join(directory,entry.name);
    if (entry.isDirectory()) paths.push(...await walk(path));
    else if (!['sw.js','version.json'].includes(entry.name)) paths.push(path);
  }
  return paths.sort();
}
const output = process.argv.includes('--private') ? '.local-data/app' : 'dist';
const paths = await walk(output);
const hash = createHash('sha256');
for (const path of paths) hash.update(path).update(await readFile(path));
const version = hash.digest('hex').slice(0,16);
const htmlPath = join(output,'index.html');
const html = await readFile(htmlPath,'utf8');
await writeFile(htmlPath,html.replace('</head>', '<meta name="game-version" content="'+version+'"></head>'));
await writeFile(join(output,'version.json'),JSON.stringify({version}));
const assets = paths.map(path => './' + path.slice(output.length+1).split(sep).join('/'));
for (const required of ['index.html','manifest.webmanifest','icon-192.png','icon-512.png','offline.js']) {
  if (!assets.includes('./'+required)) throw Error('Missing offline asset '+required);
}
await writeFile(join(output,'sw.js'), `
const prefix = 'dynasty:' + self.registration.scope + ':';
const cacheName = prefix + '${version}';
const assets = ${JSON.stringify(assets)};
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const clients = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    try {
      let loaded=0;
      await Promise.all(assets.map(async asset => {
        await cache.add(new Request(new URL(asset,self.registration.scope),{cache:'reload'}));
        loaded++;
        for(const client of clients)client.postMessage({type:'offline-progress',loaded,total:assets.length});
      }));
      await self.skipWaiting();
    } catch(error) {await caches.delete(cacheName);throw error;}
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    await self.clients.claim();
    for (const tab of await self.clients.matchAll({type:'window'})) {
      const params = new URL(tab.url).searchParams;
      if ((params.has('settings') || ['clubhouse','broadcast','clutch'].includes(params.get('play'))) && tab.url.startsWith(self.registration.scope)) void tab.navigate(tab.url).catch(() => {});
    }
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const response = await cache.match(event.request.mode === 'navigate' ? './index.html' : event.request, {ignoreVary:true});
    return response || fetch(event.request);
  })());
});
`);
console.log(`Offline package: ${assets.length} assets at ${version}`);
