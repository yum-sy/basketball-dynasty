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
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:width===390?"no-preference":"reduce"});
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
      const rate=value=>page.waitForFunction(v=>document.querySelector(".storyFrame").getAnimations()[0].playbackRate===v,value);
      await speed.tap();
      assert.equal(await speed.getAttribute("aria-pressed"),"false");
      assert.equal(await frame.evaluate(e=>getComputedStyle(e).animationPlayState),"paused");
      await playback.click();
      await speed.hover();await page.mouse.down();await rate(3);
      await page.mouse.move(5,5);await page.mouse.up();await rate(1);
      // Check the edges of projected text, not just the untransformed column.
      await playback.click();
      for(const [w,h] of [[600,900],[844,390],[390,844]]){
        await page.setViewportSize({width:w,height:h});
        const fits=await frame.evaluate(el=>{
          const animation=el.getAnimations()[0], viewport=el.parentElement.getBoundingClientRect();
          const range=document.createRange();
          for(let percent=0;percent<100;percent+=4){
            animation.currentTime=animation.effect.getTiming().duration*percent/100;
            for(const paragraph of el.children){
              range.selectNodeContents(paragraph);
              for(const line of range.getClientRects()){
                if(line.top>viewport.top+viewport.height*.12 && line.bottom<viewport.bottom-viewport.height*.04 &&
                  (line.left<viewport.left-1 || line.right>viewport.right+1))return false;
              }
            }
          }
          animation.currentTime=0;
          return true;
        });
        assert(fits,"Crawl text clipped at "+w+"×"+h);
      }
      await playback.click();
      await speed.focus();await page.keyboard.down("Space");await rate(3);
      await page.keyboard.up("Space");await rate(1);
      const touch=await page.context().newCDPSession(page),box=await speed.boundingBox();
      await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
      await rate(3);
      await touch.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});await rate(1);
      const bodyPoint=[{x:viewport.x+viewport.width/2,y:viewport.y+viewport.height/2}];
      await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:bodyPoint});
      await rate(3);
      assert.equal(await speed.getAttribute("aria-pressed"),"true");
      await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await rate(1);
      await touch.detach();
      await frame.evaluate(e=>e.getAnimations()[0].finish());
      await page.locator(".modeSelection").waitFor();
      await page.goBack();
      await page.locator(".entryGate").click();
      await page.locator(".modeSelection").waitFor();
      await page.goBack();
      await page.evaluate(async()=> (await import('/src/preferences.js')).setPref('intro','always'));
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
