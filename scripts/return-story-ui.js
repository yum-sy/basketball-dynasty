import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {createServer} from 'vite';

const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
await server.listen();
const browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
try{
  for(const [mode,lang] of [['career','ko'],['legendary','en']]){
    const page=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'});
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const base=server.resolvedUrls.local[0];
    const act=k=>page.locator('[data-act='+k+']').first().click();
    const score=()=>page.locator('.score').evaluate(el=>[
      el.querySelector('small').textContent,el.querySelector('strong').textContent,
      [...el.querySelectorAll('b')].slice(0,2).map(b=>b.textContent).join('–')
    ]);
    await page.goto(base);
    await page.locator('.entryGate').waitFor();
    await page.evaluate(async({mode,lang})=>{
      localStorage.setItem('bd-language',lang);
      const {createGame,command}=await import('/src/game.js');
      const {save}=await import('/src/storage.js');
      const {openingClass}=await import('/src/opening-class.js');
      let s=createGame(mode,'ATL',8400);
      if(mode==='career'){
        while(s.roster.length<12){
          const count=Math.min(10,12-s.roster.length);
          s=openingClass(command(s,'draw',{machine:'general',count})).next;
        }
        s=command(s,'train',{team:true,category:'shooting',intensity:'normal'});
        s=command(s,'skip');
        s=command(s,'tactics',{offense:'Five Out'});
        s=command(s,'skip');
      }
      s=command(s,'startMatch');
      while(!s.match.score.some(Boolean))s=command(s,'step');
      await save(s);
    },{mode,lang});
    await page.goto(base+'#'+mode+'/match');
    await page.reload();
    const start=Number(await page.locator('.live-match').getAttribute('data-watch-clock'));
    await act('play');
    await page.waitForFunction(clock=>Number(document.querySelector('.live-match')?.dataset.watchClock)<clock-3,start,{timeout:30000});
    await act('play');
    const frozen=await score();
    await act('modes');
    await page.locator('.modeSelection').waitFor();
    await page.reload();
    await page.locator('[data-act=choose][data-mode='+mode+']').click();
    const text=await page.locator('#dialogbody').innerText();
    assert(text.includes(frozen[0]+' '+frozen[1]+' · '+frozen[2]),text);
    await act('continue');
    await page.locator('.live-match[data-watch-detailed]').waitFor();
    assert.deepEqual(await score(),frozen);
    if(mode==='career'){
      await page.goto(base+'#career/records');
      const details=page.locator('details.coachCareer').first();
      await details.locator('summary').click();
      assert.match(await details.innerText(),/각 1경기/);
    }
    assert.deepEqual(errors,[]);
    console.log(mode,lang,frozen);
    await page.close();
  }
}finally{await browser.close();await server.close();}
