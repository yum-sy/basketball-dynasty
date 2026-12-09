// Verify the automatic broadcast, skip control, and direct resume routes.
import assert from "node:assert/strict";
import {chromium} from "@playwright/test";
import {createServer} from "vite";
const server=await createServer({logLevel:"error",server:{host:"127.0.0.1",port:0}});
let browser;
try{
  await server.listen();
  browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{});
  for(const [lang,width,height] of [["ko",360,640],["en",640,360],["ko",390,844],["en",390,844]]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:width===390?"no-preference":"reduce"});
    await page.addInitScript(lang=>localStorage.setItem("bd-language",lang),lang);
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator(".entryGate").click();
    const frame=page.locator(".storyFrame:visible");
    await frame.waitFor();
    const skip=page.locator('[data-act="finishStory"]');
    assert.equal(await frame.count(),1);
    assert.equal(/[가-힣]/.test(await frame.innerText()),lang==="ko");
    const viewport=await page.locator(".storyWindow").boundingBox(),control=await skip.boundingBox();
    assert(viewport.y+viewport.height<=control.y);
    if(width===390){
      const playback=page.locator("#storyPlayback");
      await playback.click();
      assert.equal(await frame.evaluate(e=>getComputedStyle(e).animationPlayState),"paused");
      const speed=page.locator("#storySpeed");
      await speed.click();
      assert.equal(await speed.getAttribute("aria-pressed"),"true");
      await playback.click();
      await page.waitForFunction(()=>document.querySelector(".storyFrame").getAnimations()[0].playbackRate===2);
      await speed.click();
      await page.waitForFunction(()=>document.querySelector(".storyFrame").getAnimations()[0].playbackRate===1);
      await frame.evaluate(e=>e.getAnimations()[0].finish());
      await page.locator(".modeSelection").waitFor();
      await page.goBack();
      await page.locator(".entryGate").click();
      await frame.waitFor();
    }else{
      assert(await page.locator(".storyWindow.staticStory").count());
      await frame.locator("p").last().scrollIntoViewIfNeeded();
    }
    await skip.click();
    await page.locator(".modeSelection").waitFor();
    await page.close();
  }
  console.log("Continuous crawl and static reading mode, automatic transition, skip, history and small-screen layout verified in both languages.");
}finally{await browser?.close();await server.close();}
