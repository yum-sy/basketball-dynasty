import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  for(const [width,height] of [[320,568],[740,360]])for(const lang of ['ko','en']){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    page.setDefaultTimeout(5000);
    const base=server.resolvedUrls.local[0];
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const act=name=>page.locator('[data-act="'+name+'"]').first().click();
    const fits=el=>el.evaluate(node=>node.getBoundingClientRect().bottom<=innerHeight+1 && node.getBoundingClientRect().right<=innerWidth+1);
    await page.addInitScript(lang=>localStorage.setItem('bd-language',lang),lang);
    await page.goto(base);
    await page.locator('.entryGate').waitFor();
    await page.evaluate(async()=>{
      const {createGame,command,rewardExchangeTargets}=await import('/src/game.js');
      const {openingClass}=await import('/src/opening-class.js');
      const {save}=await import('/src/storage.js');
      const first=openingClass(command(createGame('career','ATL',39),'draw',{count:10})).next;
      await save(command(first,'draw',{count:2}));
      for(let seed=1;seed<=50;seed++){
        const s=command(command(createGame('legendary','BOS',seed),'skip'),'reward',{choice:'draw'});
        if(rewardExchangeTargets(s).length>=2&&!s.roster.some(p=>p.identityId===s.pending[0].identityId)){
          await save(s);break;
        }
      }
    });
    await page.goto(base+'#career/gacha');await page.reload();await act('reviewClass');
    const summary=await page.locator('.classImpact').innerText();
    assert.match(summary,/★/);
    assert.match(summary,/1회 1코인|1 standard · 1 coin/);
    assert(await fits(page.locator('[data-act=confirmClass]')));
    await act('confirmClass');
    assert.equal(await page.locator('[data-act=draw].primary').getAttribute('data-count'),'1');
    await page.goto(base+'#legendary/gacha');await page.reload();
    const snapshot=()=>page.evaluate(async()=>JSON.stringify(await (await import('/src/storage.js')).load('legendary')));
    const before=await snapshot();
    await page.locator('.pickImpact').first().waitFor();
    assert.equal(await page.locator('.pickImpact').count(),2);
    if(lang==='en')assert.doesNotMatch(await page.locator('.scoutDecision').innerText(),/[가-힣]/);
    for(const choice of ['exchange','sign']){
      const button=page.locator('[data-act=chooseRecruitTarget][data-choice='+choice+']');
      if(process.env.SHOTS)await page.screenshot({path:'/tmp/'+lang+width+choice+'.png'});
      assert(await fits(button));
      await button.click();
      const learner=page.locator('.recruitTarget select');
      const id=await learner.locator('option').last().getAttribute('value');
      await learner.selectOption(id);
      assert(await fits(page.locator('.recruitTarget [data-act=sign]')));
      await act('cancelRecruit');
      await button.click();
      assert.equal(await learner.inputValue(),id);
      await act('cancelRecruit');
      assert.equal(await snapshot(),before);
    }
    assert.deepEqual(errors,[]);
    console.log(width,height,lang,'opening duplicate, release, transfer, cancel and resume passed');
    await page.close();
  }
}finally{await browser?.close();await server.close();}
