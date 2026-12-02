import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {chromium} from '@playwright/test';

const mount='/basketball-dynasty/',root=resolve('dist');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json','.json':'application/json'};
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  const file=resolve(root,path.slice(mount.length)||'index.html');
  if(!path.startsWith(mount)||!file.startsWith(root+sep)){res.writeHead(404).end();return;}
  try {const data=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream'}).end(data);}
  catch {res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  const context=await browser.newContext({viewport:{width:1180,height:820},locale:'ko-KR'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}${mount}`);
  await page.waitForFunction(()=>document.documentElement.dataset.offline==='ready');
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const bundle=await page.evaluate(async()=>{const cache=await caches.open((await caches.keys())[0]);return (await cache.keys()).map(r=>r.url);});
  assert(bundle.some(url=>url.endsWith('index.html')));
  await context.setOffline(true);
  await page.reload({waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.querySelector('main')?.innerText.trim().length>40);
  const content=await page.locator('main').innerText();
  assert(content.length>40);
  for(const width of [360,768,1180]){
    await page.setViewportSize({width,height:820});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'layout overflow '+width);
  }
  assert.deepEqual(errors,[]);
  console.log('Offline project-path reload and responsive layout passed. Cached resources:',bundle.length);
} finally {await browser?.close();server.close();}
