import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  const page=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const base=server.resolvedUrls.local[0];
  await page.goto(base);
  await page.locator('.entryGate').waitFor();
  await page.evaluate(async()=>{
    const {createGame}=await import('/src/game.js'),{load,save}=await import('/src/storage.js');
    for(const mode of ['legendary','career']){
      await load(mode);
      await save(createGame(mode,'DEN',11));
    }
  });
  await page.goto(base+'#modes');
  await page.reload();
  await page.locator('#settings').click();
  for(const [width,height] of [[320,568],[640,360],[390,844],[1140,820]]){
    await page.setViewportSize({width,height});
    for(const lang of ['ko','en']){
      await page.locator('[name=language][value='+lang+']').check();
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.locator('html').getAttribute('lang'),lang);
      assert.equal(await page.locator('[data-act=export]').count(),2);
      assert(await page.locator('#modal').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1),lang+' '+width);
    }
  }
  for(const [kind,key,level] of [['music','End','100%'],['effects','Home','0%']]){
    await page.locator('#'+kind).press(key);
    assert.equal(await page.locator('#'+kind+'Level').innerText(),level);
  }
  await page.locator('#reduced').check();
  await page.reload();
  await page.locator('#settings').click();
  assert(await page.locator('#reduced').isChecked());
  assert.equal(await page.locator('#effects').inputValue(),'0');
  assert.equal(await page.locator('#music').inputValue(),'1');
  assert(await page.locator('[value=en]').first().isChecked());
  for(const mode of ['career','legendary']){
    const download=page.waitForEvent('download');
    await page.locator('[data-act=export][data-mode='+mode+']').click();
    const file=await download;
    assert.equal(file.suggestedFilename(),'basketball-dynasty-'+mode+'.json');
    await page.locator('#importFile').setInputFiles(await file.path());
    await page.locator('[data-act=import]').click();
    await page.waitForURL('**/#'+mode+'/home');
    await page.locator('.club-strip #settings').click();
  }
  await page.locator('#importFile').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await page.locator('#dialogStatus:not(:empty)').waitFor();
  assert.equal(await page.locator('[data-act=import]').count(),0);
  assert.equal(await page.locator('[data-act=export]').count(),2);
  const tab=name=>page.locator('[data-tab="'+name+'"]:not([data-mode])').click();
  const choice=(key,n)=>page.locator('[data-pref="'+key+'"][value="'+n+'"]').check();
  const selected=key=>page.locator('[data-pref="'+key+'"]:checked').inputValue();
  await page.setViewportSize({width:320,height:568});
  await tab('match');
  await page.locator('[data-tab=match][data-mode=career]').click();
  await choice('watch',1);await choice('speed',2);await choice('stop',1);
  await choice('camera',2);
  assert(await page.locator('.prefWide').isVisible());
  assert.match(await page.locator('.prefNote').innerText(),/8/);
  await page.locator('[data-tab=match][data-mode=legendary]').click();
  await choice('watch',2);await choice('speed',3);await choice('stop',0);
  await tab('sound');await page.locator('#machine').press('Home');
  await tab('game');await choice('intro',2);await choice('reveal',1);
  await page.reload();await page.locator('#settings').click();await tab('match');
  for(const [mode,values] of [['career',['1','2','1','2']],['legendary',['2','3','0','0']]]){
    await page.locator('[data-tab=match][data-mode='+mode+']').click();
    assert.deepEqual(await Promise.all(['watch','speed','stop','camera'].map(selected)),values);
    assert(await page.locator('#modal').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1));
  }
  await tab('sound');assert.equal(await page.locator('#machine').inputValue(),'0');
  await tab('game');assert.equal(await selected('intro'),'2');assert.equal(await selected('reveal'),'1');
  await page.locator('[data-act=resetOptions]').click();
  await page.locator('[data-act=confirmReset]').click();
  assert.equal(await page.locator('[data-act=export]').count(),2);
  assert(await page.locator('[name=language][value=en]').isChecked());
  await tab('match');assert.equal(await selected('watch'),'0');assert.equal(await selected('speed'),'0');
  await tab('sound');assert.equal(await page.locator('#machine').inputValue(),'1');
  assert.deepEqual(errors,[]);
  console.log('Settings fit both languages at four sizes. Sliders, motion, language, export/import for both modes and invalid save handling passed.');
}finally{await browser?.close();await server.close()}
