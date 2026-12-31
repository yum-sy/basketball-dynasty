import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
const server=await createServer({server:{port:0,host:'127.0.0.1'},logLevel:'error'});
await server.listen();
const browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
try{
 const page=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(3500);
 const base=server.resolvedUrls.local[0];
 await page.goto(base);
 await page.locator('.entryGate').waitFor();
 const act=key=>page.locator('[data-act="'+key+'"]').first().click();
 const shot=async key=>{
   await page.waitForTimeout(100);
   if(process.env.BD_RUN_SHOTS)await page.screenshot({path:process.env.BD_RUN_SHOTS+'/'+key+'.png'});
   assert(!await page.locator('body').evaluate(el=>el.scrollWidth>innerWidth+1));
 };
 const load=async (games,lang)=>{
   await page.evaluate(async ({games,lang})=>{
    localStorage.setItem('bd-language',lang);
    const {createGame,command}=await import('/src/game.js');
    const {save,load}=await import('/src/storage.js');
    const old=await load('legendary');
    let s=games===5?createGame('legendary','DEN',11):old;
    while(s.games<games){
      s=command(s,'skip');
      if(games!==42)s=command(s,'reward',{choice:s.reward.offers.find(k=>!k.endsWith('Draw'))});
    }
    await save(s);
   },{games,lang});
   await page.goto(base+'#legendary/home');
   await page.reload();
   await page.locator('.club-strip').waitFor();
 };
 for(const lang of ['ko','en']){
   await load(5,lang);
   assert.equal(await page.locator('.teamStrategy').first().evaluate(el=>el.open),false);
   await page.locator('.teamStrategy>summary').first().click();
   await shot(lang+'-menu');
   await act('runNotes');
   await page.locator('.runNotes').waitFor();
   await page.keyboard.press('Escape');
   await act('identityDesk');
   await shot(lang+'-draft');
   assert.equal(await page.locator('[data-act=viewStyle]').count(),3);
   const cards=page.locator('[data-act=viewStyle]');
   const fits=await cards.locator('meter').evaluateAll(ms=>ms.map(m=>m.value));
   const best=Math.max(...fits);
   assert.equal(await page.locator('[data-act=viewStyle][aria-pressed=true] meter').evaluate(m=>m.value),best);
   for(let i=0;i<fits.length;i++)assert.equal((await cards.nth(i).innerText()).includes('★'),fits[i]===best);
   const target=fits.findIndex(value=>value!==best);
   assert(target>=0);
   await cards.nth(target).click();
   assert.equal(await cards.nth(target).getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('[data-act=chooseIdentity]').getAttribute('data-id'),await cards.nth(target).getAttribute('data-id'));
   await cards.nth(1).click();
   assert.equal(await cards.nth(1).getAttribute('aria-pressed'),'true');
   await act('chooseIdentity');
   await page.locator('dialog[open]').waitFor({state:'hidden'});
   await load(41,lang);
   assert.equal(await page.locator('.teamStrategy').first().evaluate(el=>el.open),false);
   await page.locator('.teamStrategy>summary').first().click();
   await act('identityDesk');
   await shot(lang+'-evolve');
   if(lang==='en')await page.locator('[data-act=viewStyle]').last().click();
   await act('chooseIdentity');
   await page.locator('dialog[open]').waitFor({state:'hidden'});
   await shot(lang+'-home');
   await page.locator('.teamStrategy>summary').first().click();
   await act('scoutDesk');
   await act('payScout');
   await page.locator('[data-act=scoutTactics]').waitFor();
   await shot(lang+'-scout');
   await page.keyboard.press('Escape');
   await load(42,lang);
   await shot(lang+'-result');
   await act('refreshOffers');
   await shot(lang+'-reroll');
   await page.locator('[data-act=confirmReroll]').nth(1).click();
   await page.locator('dialog[open]').waitFor({state:'hidden'});
   const s=await page.evaluate(async()=> (await import('/src/storage.js')).load('legendary'));
   assert.equal(s.identity.level,lang==='ko'?2:1);
   assert.equal(s.reward.offers[0],s.reward.initialOffers[0]);
   assert.notEqual(s.reward.offers[1],s.reward.initialOffers[1]);
   console.log(lang,s.identity,s.stamps);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();await server.close()}
