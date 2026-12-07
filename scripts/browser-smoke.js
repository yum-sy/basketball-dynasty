import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {chromium,webkit} from '@playwright/test';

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
  const engine=process.env.PLAY_ENGINE==='webkit'?webkit:chromium;
  browser=await engine.launch(engine===chromium&&process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  const context=await browser.newContext({viewport:{width:1180,height:820},locale:'ko-KR'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}${mount}`);
  await page.waitForFunction(()=>document.documentElement.dataset.offline==='ready');
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const bundle=await page.evaluate(async()=>{const cache=await caches.open((await caches.keys())[0]);return (await cache.keys()).map(r=>r.url);});
  assert(bundle.some(url=>url.endsWith('index.html')));
  assert(bundle.some(url=>url.endsWith('capsule-cover.webp')));
  await context.setOffline(true);
  await page.reload({waitUntil:'networkidle'});
  await page.locator(".entryGate").waitFor();
  assert(await page.locator(".entryCopy h1").innerText());
  for(const width of [360,768,1180]){
    await page.setViewportSize({width,height:820});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'layout overflow '+width);
  }
  const act=(name)=>page.locator('[data-act="'+name+'"]').first();
  await page.locator(".entryArt img").evaluate(img=>img.decode());
  assert.equal(await page.locator("button:visible").count(),1);
  await page.locator(".entryGate").click();
  await page.locator('[data-act="finishStory"]').click();
  await act("choose").click();
  await act("start").click();
  await page.locator(".office").waitFor();
  assert.equal(await page.locator("body>header").isVisible(),false);
  assert(await page.locator(".club-strip #settings").isVisible());
  await page.locator('a[href="#career/gacha"]').first().click();
  await page.locator('[data-act="draw"][data-count="10"]').click();
  await page.locator('[data-act="reveal"][data-index="3"]').click();
  const firstName=await page.locator('.scoutPlayer h3').innerText();
  const firstResult=await act('sign').getAttribute('data-index');
  await page.reload({waitUntil:'networkidle'});
  assert.equal(await act('sign').getAttribute('data-index'),firstResult);
  assert.equal(await page.locator('.scoutPlayer h3').innerText(),firstName);
  for(let i=0;i<10;i++){
    const pass=page.locator('[data-act="sign"][data-choice="pass"]').first();
    await pass.click();
    await page.waitForFunction(n=>Number(document.querySelector(".recruitDesk")?.dataset.remaining ?? 0)===n,9-i);
  }
  await act('modes').click();
  await page.locator('.modeSelection').waitFor();
  await page.locator('[data-act="choose"][data-mode="legendary"]').click();
  await act('start').click();
  await act('openmatch').click();
  await act('skip').click();
  await act('reward').waitFor();
  await page.reload({waitUntil:'networkidle'});
  await act('reward').waitFor();
  assert.deepEqual(errors,[]);
  console.log('Offline project-path reload and responsive layout passed. Cached resources:',bundle.length);
} finally {await browser?.close();server.close();}
