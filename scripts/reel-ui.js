// Exercise both the live response and the read-only post-game viewer.
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  const base=server.resolvedUrls.local[0];
  for(const mode of ['legendary','career']){
    const page=await browser.newPage({viewport:{width:360,height:640},reducedMotion:mode==='career'?'reduce':'no-preference'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const act=id=>page.locator('[data-act="'+id+'"]').first().click({timeout:7000});
    await page.goto(base);
    await page.locator('.entryGate').waitFor();
    await page.evaluate(async mode=>{
      const {command,createGame}=await import('/src/game.js');
      const {save}=await import('/src/storage.js');
      const {assemble}=await import('/src/league.js');
      const s=createGame(mode,'DEN',14);
      if(mode==='career')s.roster=assemble(s,s.team,s.season);
      await save(command(s,'step',{count:32}));
    },mode);
    await page.goto(base+'#'+mode+'/match');
    await page.reload();
    if(mode==='legendary'){
      await act('play');
      await page.locator('.onAir.respond').waitFor({timeout:6500});
      assert.match(await page.locator('.onAir strong').innerText(),/8점/);
      await act('runCall');
      await page.locator('.call-choices').waitFor();
      assert.match(await page.locator('#dialogbody').innerText(),/8점/);
      await page.locator('.call-choices button').filter({hasText:'★'}).click();
    }
    await act('skip');
    await page.locator('.live-match').waitFor({state:'detached'});
    const snapshot=()=>page.evaluate(async mode=>{
      const {load,exportSave}=await import('/src/storage.js');
      return exportSave(await load(mode));
    },mode);
    const before=await snapshot();
    await act(mode==='legendary'?'replayGame':'finalHighlights');
    await page.locator('.film [data-toggle]').click();
    await page.locator('.film [data-rate]').click();
    assert.equal(await page.locator('[data-rate]').innerText(),'0.5×');
    await page.locator('.film [data-next]').click();
    assert.equal(await page.locator('[data-seek="1"]').getAttribute('aria-current'),'true');
    await page.locator('.film [data-prev]').click();
    await page.locator('.film [data-toggle]').click();
    if(mode==='legendary'){
      await page.locator('[data-cut="calls"]').click();
      const receipt=page.locator('.shotList [data-seek="0"] span small');
      assert.equal(await receipt.textContent(),'');
      await page.locator('[data-rate]').click();
      await page.waitForFunction(()=>document.querySelector('.shotList [data-seek="0"] span small')?.textContent,{},{timeout:7500});
      assert.notEqual(await page.locator('.shotList [data-seek="0"] b').innerText(),'▶');
      await page.locator('[data-cut="best"]').click();
      assert.equal(await page.locator('[data-cut="best"]').getAttribute('aria-pressed'),'true');
    }
    for(const [width,height] of [[320,568],[740,360],[1366,768]]){
      await page.setViewportSize({width,height});
      await page.waitForTimeout(120);
      assert(await page.locator('.filmTools').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
      assert(await page.locator('.filmCourt').evaluate(el=>el.width>100&&el.height>100));
    }
    await page.locator('.dialoghead button').click();
    assert.equal(await snapshot(),before);
    assert.deepEqual(errors,[]);
    console.log(mode,'replay controls, responsive court and save consistency passed');
    await page.close();
  }
}finally{await browser?.close();await server.close();}
