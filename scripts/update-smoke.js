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
  await page.locator('[data-act="choose"][data-mode="legendary"]').click();
  await page.locator('[data-act="start"]').click();
  await page.locator('[data-act="openmatch"]').click();
  await page.locator('[data-act="skip"]').waitFor();
  for(const [previous,next] of [['first','second'],['second','first']]){
    release=next;
    await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update();});
    await page.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting);
    assert.equal(await page.locator('meta[name=test-release]').getAttribute('content'),previous);
    await page.locator('[data-act="skip"]').waitFor();
    // A blank page can observe the registrations without holding the worker in use.
    const sentinel=await ctx.newPage();
    await sentinel.goto(origin.replace(mount,'/'));
    await page.close();
    await sentinel.waitForFunction(async()=>{const regs=await navigator.serviceWorker.getRegistrations();return regs.length===1&&!regs[0].waiting&&regs[0].active?.state==='activated';});
    await ctx.setOffline(true);
    page=await ctx.newPage();await page.goto(origin+'#legendary/match');
    assert.equal(await page.locator('meta[name=test-release]').getAttribute('content'),next);
    await page.locator('[data-act="skip"]').waitFor();
    await ctx.setOffline(false);await sentinel.close();
  }
  await page.locator('[data-act="skip"]').click();await page.locator('[data-act="reward"]').first().waitFor();
  console.log('Waiting update, active match continuity, offline activation and rollback passed.');
}finally{await browser?.close();server.close();}
