// Build an allowlist of public shell assets. Never intercept API, Storage or recovery URLs.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const paths = (await readdir('dist', { recursive: true }))
  .filter((f) => /\.(js|css|woff2?|ttf|png|svg|html|webmanifest)$/.test(f) && f !== 'sw.js')
  .sort();
const hash = createHash('sha256');
for (const path of paths) hash.update(path).update(await readFile('dist/' + path));
const version = 'pabantay-shell-' + hash.digest('hex').slice(0, 16);
const urls = paths.map((f) => '/' + f.replaceAll('\\', '/'));
await writeFile(
  'dist/sw.js',
  `
const version=${JSON.stringify(version)}
const files=new Set(${JSON.stringify(urls)})
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll([...files]))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('pabantay-shell-')&&name!==version)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 if(url.origin!==location.origin||req.method!=='GET'||url.pathname==='/login'||req.headers.has('authorization'))return
 if(req.mode==='navigate'){
 event.respondWith(fetch(req).catch(()=>caches.open(version).then(cache=>cache.match('/index.html'))))
 }else if(!url.search&&files.has(decodeURI(url.pathname))){
 event.respondWith(caches.open(version).then(async cache=>(await cache.match(req))||fetch(req)))
 }
})
`,
);
