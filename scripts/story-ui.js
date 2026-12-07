// Verify the automatic broadcast, skip control, and direct resume routes.
import assert from "node:assert/strict";
import {chromium} from "@playwright/test";
import {createServer} from "vite";
const server=await createServer({logLevel:"error",server:{host:"127.0.0.1",port:0}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  for(const [lang,width,height] of [["ko",360,640],["en",640,360],["ko",390,844]]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:width===390?"no-preference":"reduce"});
    await page.addInitScript(lang=>localStorage.setItem("bd-language",lang),lang);
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator(".entryGate").click();
    const frame=page.locator(".storyFrame:visible");
    await frame.waitFor();
    const skip=page.locator('[data-act="finishStory"]');
    for(let i=0;i<3;i++){
      assert.equal(await frame.count(),1);
      const body=await frame.boundingBox(), control=await skip.boundingBox();
      assert(body.y>=0 && body.y+body.height<=control.y,JSON.stringify({lang,i,body,control}));
      assert.equal(/[가-힣]/.test(await frame.innerText()),lang==="ko");
      if(i===0){
        await page.clock.install();
        await page.reload();
        await frame.waitFor();
        const playback=page.locator("#storyPlayback");
        const opening=await frame.textContent();
        await playback.click();
        await page.clock.fastForward(21000);
        assert.equal(await frame.textContent(),opening);
        await playback.click();
      }
      await page.clock.fastForward(8500);
    }
    await page.locator(".modeSelection").waitFor();
    await page.goBack();
    await page.locator(".entryGate").click();
    await page.clock.runFor(1200);
    await skip.click();
    await page.locator(".modeSelection").waitFor();
    await page.close();
  }
  console.log("Three story frames, automatic transition, skip, history and small-screen layout verified in both languages.");
}finally{await browser?.close();await server.close();}
