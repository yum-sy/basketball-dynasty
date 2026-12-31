// Exercise responsive tab layout, keyboard-only navigation and scrolling
// using a real saved game. CHROME_BIN may select a system Chromium.
import assert from "node:assert/strict";
import {chromium} from "@playwright/test";
import {createServer} from "vite";

const server=await createServer({logLevel:"error",server:{host:"127.0.0.1",port:0}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  const base=server.resolvedUrls.local[0],page=await browser.newPage({reducedMotion:"reduce",viewport:{width:360,height:640}});
  await page.goto(base);
  await page.evaluate(async()=>{
    const {createGame,command}=await import("/src/game.js"),{save}=await import("/src/storage.js");
    const career=command((await import("/tests/fixtures/match-roster.js")).signStartingFive(createGame("career","OKC",3)),"startMatch");
    await save(career);
  });
  await page.goto(base+"#career/match");
  await page.reload();
  await page.locator(".live-match").waitFor();
  const match=async()=>page.evaluate(async()=>(await (await import("/src/storage.js")).load("career")).match);
  const play=page.locator('[data-act="play"]');
  await play.focus();await page.keyboard.press("Space");
  assert(await play.evaluate(el=>el===document.activeElement));
  await page.keyboard.press("Space");
  assert(await play.evaluate(el=>el===document.activeElement));
  assert.match(await play.innerText(),/관전/);
  const checkpoint=await match();
  await page.locator(".skip").focus();
  await page.keyboard.press("Enter");
  assert.equal(new URL(page.url()).hash,"#career/match");
  assert.equal(await page.evaluate(()=>document.activeElement.id),"gameContent");

  const more=page.locator(".more-tab");
  await more.focus();await page.keyboard.press("Enter");
  assert.match(await page.evaluate(()=>document.activeElement.id),/^nav-/);
  await page.keyboard.press("Escape");
  assert(await more.evaluate(el=>el===document.activeElement&&el.getAttribute("aria-expanded")==="false"));
  await page.keyboard.press("Enter");
  for(let i=0;i<5 && await page.evaluate(()=>document.activeElement.id)!=="nav-records";i++){
    assert(await page.evaluate(()=>document.activeElement.matches(".secondary-tab")));
    await page.keyboard.press("Tab");
  }
  assert.equal(await page.evaluate(()=>document.activeElement.id),"nav-records");
  await page.keyboard.press("Enter");
  await page.locator('main[data-screen="records"]').waitFor();
  assert.equal(await page.evaluate(()=>document.activeElement.id),"gameContent");
  assert.match(await page.title(),/기록/);
  await page.keyboard.press("PageDown");
  await page.waitForFunction(()=>document.querySelector(".game-page").scrollTop>0);
  await page.goBack();await page.locator(".live-match").waitFor();
  await page.reload();
  assert.deepEqual(await match(),checkpoint);

  for(const lang of ["ko","en"]){
    await page.evaluate(l=>localStorage.setItem("bd-language",l),lang);
    await page.reload();
    for(const [width,height] of [[320,568],[360,640],[640,360],[768,1024],[1024,768],[1440,900]]){
      await page.setViewportSize({width,height});
      for(const screen of ["achievements","match"]){
        await page.goto(base+"#career/"+screen);
        await page.locator('main[data-screen="'+screen+'"]').waitFor();
        assert(await page.evaluate(()=>{
          const nav=document.querySelector(".tabs"),content=document.querySelector(".game-page");
          return document.documentElement.scrollWidth<=innerWidth+1&&nav.scrollWidth<=nav.clientWidth+1&&content.scrollWidth<=content.clientWidth+1;
        }),[lang,width,height,screen].join(" "));
      }
      if(await page.locator(".live-match.focused").count())await page.click("[data-act=focusCourt]");
      for(const selector of ["#quickOffense","#quickDefense",'[data-act="matchStats"]']){
        const rect=await page.locator(selector).boundingBox();
        assert(rect&&rect.y>=0&&rect.y+rect.height<=height,[lang,width,height,selector].join(" "));
      }
    }
  }
  console.log("Both languages passed keyboard navigation and six viewport sizes. Skipping, history and reload preserve the live match.");
}finally{
  await browser?.close();
  await server.close();
}
