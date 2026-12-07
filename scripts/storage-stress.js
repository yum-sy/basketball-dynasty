// Build first, then create .local-data/career-simulation-save.json via scripts/seasons.js --save-last.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from '@playwright/test';
import {preview} from 'vite';
const file='.local-data/career-simulation-save.json';
const bytes=await readFile(file);
const expected=JSON.parse(JSON.parse(bytes).data);
const server=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0}});
const origin=new URL(server.resolvedUrls.local[0]).origin;
let browser;
try{
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  const context=await browser.newContext(),page=await context.newPage();
  await page.goto(origin);
  await page.locator(".entryGate").click();
  await page.locator('[data-act="finishStory"]').click();
  await page.locator('[data-act=choose][data-mode=career]').click();
  await page.locator('[data-act=start]').click();
  await page.locator('nav').waitFor();
  const readStored=()=>page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('basketball-dynasty');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    try{
      const slot=await new Promise((resolve,reject)=>{const r=db.transaction('slots').objectStore('slots').get('career');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
      return JSON.parse(JSON.parse(slot.current).data);
    }finally{db.close();}
  });
  const upload=async()=>{
    await page.locator('#settings').click();
    await page.locator('#importFile').setInputFiles({name:'long-career.json',mimeType:'application/json',buffer:bytes});
    await page.locator('[data-act=import]').click();
  };
  const start=performance.now();await upload();
  await page.waitForFunction(()=>!document.getElementById('modal').open);
  const state=await readStored();
  assert.deepEqual(state,expected);
  await page.waitForFunction(()=>document.documentElement.dataset.offline==="ready" && !!navigator.serviceWorker.controller);
  await context.setOffline(true);await page.reload();await page.locator('nav').waitFor();
  assert.equal((await readStored()).season,expected.season);
  console.log(JSON.stringify({bytes:bytes.length,season:expected.season,history:expected.history.length,importAndReloadMs:Math.round(performance.now()-start)}));
}finally{await browser?.close();await new Promise(resolve=>server.httpServer.close(resolve));}
