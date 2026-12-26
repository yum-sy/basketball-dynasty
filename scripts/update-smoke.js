// Exercise two releases and a rollback against the generated production worker.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from '@playwright/test';
const mount='/basketball-dynasty/',root=resolve('dist');
let release='first';
const contentTypes={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png'};
const server=createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost'),name=url.pathname.slice(mount.length)||'index.html';
  if(url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html'}).end('<title>worker observer</title>');return;}
  const file=resolve(root,name);
  if(!url.pathname.startsWith(mount)||!file.startsWith(root+sep)){res.writeHead(404).end();return;}
  try{
    let payload=await readFile(file);
    if(name==='version.json')payload=Buffer.from(JSON.stringify({version:release}));
    if(name==='index.html')payload=Buffer.from(payload.toString().replace(/name="game-version" content="[^"]+"/,'name="game-version" content="'+release+'"'));
    if(name==='sw.js')payload=Buffer.from(payload.toString().replace("const cacheName = prefix + '","const cacheName = prefix + '"+release+"-"));
    if(name==='index.html')payload=Buffer.from(payload.toString().replace('<head>','<head><meta name="test-release" content="'+release+'">'));
    res.writeHead(200,{'Content-Type':contentTypes[extname(file)]??'application/octet-stream','Cache-Control':'no-cache'}).end(payload);
  }catch{res.writeHead(404).end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
let browser;
try{
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  const ctx=await browser.newContext(),origin='http://127.0.0.1:'+server.address().port+mount;
  let page=await ctx.newPage();
  await page.goto(origin);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.locator(".entryGate").click();
  await page.locator('[data-act="finishStory"]').click();
  await page.locator('[data-act="choose"][data-mode="legendary"]').click();
  await page.locator('[data-act="start"]').click();
  await page.locator('[data-act="openmatch"]').click();
  await page.locator('[data-act="skip"]').waitFor();
  for(const [previous,next] of [['first','second'],['second','first']]){
    const staleTab=await ctx.newPage();
    await staleTab.goto(origin+"?settings");
    await staleTab.locator(".hero").waitFor();
    await staleTab.locator(".language-switch").waitFor();
    const title=await ctx.newPage();
    await title.goto(origin);
    for(const [width,height] of [[360,640],[640,360],[1180,820]]){
      await title.setViewportSize({width,height});
      for(const selector of [".entryGate",".entryLever"]){
        const rect=await title.locator(selector).boundingBox();
        assert(rect && rect.x>=0 && rect.y>=0 && rect.y+rect.height<=height && rect.x+rect.width<=width,selector+" at "+width+"x"+height);
      }
    }
    await title.locator(".entryGate").click();
    await title.locator('[data-act="finishStory"]').click();
    await title.locator("#checkUpdate").click();
    await title.locator("#toast").filter({hasText:/최신|up to date/i}).waitFor();
    await ctx.setOffline(true);
    await title.locator("#checkUpdate").click();
    await title.locator("#toast").filter({hasText:/연결|connection/i}).waitFor();
    assert(await title.locator('#checkUpdate').isEnabled());
    await ctx.setOffline(false);
    release=next;
    await title.locator("#checkUpdate").click();
    await title.waitForFunction(next=>document.querySelector('meta[name=test-release]')?.content===next,next);
    await title.close();
    assert.equal(await page.locator('meta[name=test-release]').getAttribute('content'),previous);
    await page.locator('[data-act="skip"]').waitFor();
    await staleTab.locator('.language-switch').waitFor();
    await staleTab.waitForFunction(next=>document.querySelector('meta[name=test-release]')?.content===next,next);
    await staleTab.locator('.language-switch').waitFor();
    await staleTab.close();
    await ctx.setOffline(true);
    await page.reload();
    assert.equal(await page.locator('meta[name=test-release]').getAttribute('content'),next);
    await page.locator('[data-act="skip"]').waitFor();
    await ctx.setOffline(false);
  }
  await page.locator('[data-act="skip"]').click();await page.locator('[data-act="reward"]').first().waitFor();
  console.log('In-place update, active match continuity, offline activation and rollback passed.');
}finally{await browser?.close();server.close();}
