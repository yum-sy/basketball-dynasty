// Disposable browser profiles only. Simulate a damaged save after the first game.
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  for(const [width,height] of [[320,568],[360,640],[740,360],[1280,800]])for(const lang of ['ko','en']){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    const act=name=>page.locator('[data-act="'+name+'"]').first().click({timeout:6000});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(server.resolvedUrls.local[0]);
    await page.evaluate(async()=>{
      const {save}=await import('/src/storage.js');
      const {createGame}=await import('/src/game.js');
      await save(createGame('career','ATL',11));
    });
    await page.reload();
    await page.locator('.entryGate').click();
    await act('finishStory');
    if(lang==='en'){
      await page.locator('#settings').click();
      await page.locator('[name=language][value=en]').check();
      await page.locator('.dialoghead button').click();
    }
    await act('choose');await act('continue');
    await page.locator('.fixture .recruitBeforeTipoff').click();
    for(let round=1;round<=2;round++){
      const button=page.locator("[data-act=draw].primary");assert.equal(await button.getAttribute("data-count"),round===1?"10":"2");await button.click();
      const batch=page.locator('.recruitDesk [data-act=reviewClass].primary');
      await batch.waitFor();
      assert.match(await batch.innerText(),round===1?/10/:/2/);
      assert(await batch.evaluate(el=>{
        const box=el.getBoundingClientRect(),tray=el.closest('.recruitDesk');
        return box.bottom<=innerHeight && box.right<=innerWidth &&
          box.width>tray.querySelector('[data-act=revealAll]').getBoundingClientRect().width &&
          getComputedStyle(el).backgroundColor!==getComputedStyle(tray.querySelector('.scoutActions button')).backgroundColor;
      }),"The batch preview should be the distinct, visible primary action");
      await act('reviewClass');
      const rows=page.locator('.classDesk li');
      assert.equal(await rows.count(),round===1?10:2);
      if(lang==='en')assert.doesNotMatch(await page.locator('.classDesk').innerText(),/[가-힣]/);
      const plan=await rows.allTextContents();
      await act('manualClass');await page.reload();await act('reviewClass');
      assert.deepEqual(await rows.allTextContents(),plan);
      assert(await page.locator('[data-act=confirmClass]').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
      await act('confirmClass');
    }
    const gap=page.locator('.openingGap');
    await gap.waitFor({timeout:5000});
    const pos=(await gap.getAttribute('href')).split('need-')[1];
    await gap.click();
    assert(await page.locator('[data-filter="'+pos+'"]').isChecked());
    await page.locator('nav a[href$="/home"]').click();
    await act('openmatch');await act('skip');
    await page.locator('.live-match').waitFor({state:'detached'});
    await page.evaluate(async()=>{
      const {load,save}=await import('/src/storage.js');
      const state=await load('career');
      if(state.roster.length!==12 || state.games!==1)throw Error('First game missing');
      await save(state);
      await new Promise((resolve,reject)=>{
        const request=indexedDB.open('basketball-dynasty');
        request.onsuccess=()=>{
          const tx=request.result.transaction('slots','readwrite');
          const store=tx.objectStore('slots'),slot=store.get('career');
          slot.onsuccess=()=>store.put({...slot.result,current:'broken'},'career');
          tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);
        };
      });
    });
    await page.goto(server.resolvedUrls.local[0]+'#modes');await page.reload();
    await page.locator('.modeCard').first().waitFor();
    assert.match(await page.locator('.modeCard').first().innerText(),/백업|backup/i);
    await act('choose');await act('continue');
    await page.locator('.fixture').waitFor();
    assert.deepEqual(errors,[]);
    console.log(width,height,lang,'opening draft, cancel/reload, position filter, tipoff and backup passed');
    await page.close();
  }
}finally{await browser?.close();await server.close();}
